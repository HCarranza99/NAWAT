-- ════════════════════════════════════════════════════════════════════════════
--  Cierra las escrituras anónimas que ya no usa la app (2026-12-14)
--
--  ⚠️ SI ALGÚN DÍA SE REACTIVA ALGO, HAY QUE VOLVER A ABRIR ESTO PRIMERO
--  (antes de desplegar el frontend; al revés, las escrituras fallan con 42501
--  y quedan solo en error_log — el mismo silencio de junio de 2026):
--
--    • TELEMETRIA_ACTIVA (src/data/funciones.js):
--        - políticas INSERT en participants, sessions, lesson_attempts,
--          exercise_responses y consent_records, y su GRANT INSERT a anon y
--          authenticated (pensar antes si conviene un WITH CHECK más estricto
--          que `true`);
--        - GRANT EXECUTE a anon y authenticated en end_session,
--          complete_lesson_attempt, save_questionnaire_response y
--          mark_intervention_milestone.
--      (Y, según funciones.js, reescribir antes el aviso de privacidad.)
--    • REGISTRO_ACTIVO:
--        - política INSERT y GRANT INSERT en participant_registration_updates
--          (el registro también usa participants, ver arriba).
--    • CLASIFICACION_VISIBLE:
--        - GRANT EXECUTE a anon y authenticated en leaderboard_top10,
--          leaderboard_mi_posicion y set_leaderboard_opt_out.
--    • Cualquier tabla o función NUEVA en public: desde esta migración no
--      nace con permisos para anon ni authenticated. Hay que darlos a mano
--      (GRANT ...) y, en funciones, revocar además EXECUTE a PUBLIC (ver §6).
--
--  QUÉ ARREGLA
--  La app apagó la telemetría, el registro, el estudio y la clasificación con
--  interruptores en src/data/funciones.js, pero la base seguía aceptando todo
--  eso desde la clave anónima, que viaja en el bundle público. Cualquiera
--  podía seguir creando participantes, sesiones, intentos, respuestas y
--  consentimientos falsos, o llamar a las RPC de telemetría y clasificación.
--
--  QUÉ SIGUE FUNCIONANDO (caminos activos con los interruptores en false)
--    • error_log: la app lo sigue escribiendo (src/lib/logger.js). Se deja
--      su política INSERT y se le pone tope de largo a los textos (§3).
--    • user_profiles: el avance de las cuentas (services/auth.js hace upsert
--      y select de la fila propia). Se recrean sus políticas, no se cierran.
--    • Lectura de questionnaire_items (política anon_read_items): no se toca.
--    • service_role (dashboard, scripts de servidor) conserva todos sus
--      permisos; nada de esto lo afecta.
--
--  QUÉ NO HACE (a propósito)
--    • No borra datos.
--    • No toca los GRANT de UPDATE/DELETE/TRUNCATE/SELECT de esas tablas: sin
--      política, RLS ya bloquea UPDATE/DELETE/SELECT, y PostgREST no expone
--      TRUNCATE. Queda como limpieza posterior.
--    • No cambia los privilegios por defecto de supabase_admin: el rol
--      postgres no puede hacerlo.
--
--  VERIFICACIÓN al final del archivo.
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

-- ── 1. Políticas INSERT abiertas de la telemetría y el registro ──────────────
-- Todas eran `FOR INSERT TO anon, authenticated WITH CHECK (true)`.
-- Sin política, RLS rechaza el INSERT; además se revoca el GRANT para que la
-- puerta quede cerrada aunque alguien vuelva a crear una política por error.

DROP POLICY IF EXISTS "anon insert participants"     ON public.participants;
DROP POLICY IF EXISTS "anon insert sessions"         ON public.sessions;
DROP POLICY IF EXISTS "anon insert attempts"         ON public.lesson_attempts;
DROP POLICY IF EXISTS "anon insert responses"        ON public.exercise_responses;
DROP POLICY IF EXISTS "anon_insert_consent"          ON public.consent_records;
DROP POLICY IF EXISTS "insert_registration_updates"  ON public.participant_registration_updates;

REVOKE INSERT ON TABLE
  public.participants,
  public.sessions,
  public.lesson_attempts,
  public.exercise_responses,
  public.consent_records,
  public.participant_registration_updates
FROM anon, authenticated;

-- error_log NO se toca acá: su política "app_insert_errors" se queda, porque
-- src/lib/logger.js sigue escribiendo en ella con la telemetría apagada.

-- ── 2. Funciones SECURITY DEFINER de telemetría, estudio y clasificación ─────
-- Corren como su dueño y saltan RLS, así que cerrar las políticas no basta:
-- hay que quitar el EXECUTE. Firmas tomadas de la base (pg_proc) el 14-dic.
-- Se revoca también a PUBLIC por si algún día alguien lo concede.

REVOKE EXECUTE ON FUNCTION public.save_questionnaire_response(
  uuid, uuid, text, text, integer, text, text, integer
) FROM anon, authenticated, PUBLIC;

REVOKE EXECUTE ON FUNCTION public.mark_intervention_milestone(uuid, text)
  FROM anon, authenticated, PUBLIC;

REVOKE EXECUTE ON FUNCTION public.end_session(uuid, integer)
  FROM anon, authenticated, PUBLIC;

REVOKE EXECUTE ON FUNCTION public.complete_lesson_attempt(
  uuid, integer, numeric, integer, integer, boolean
) FROM anon, authenticated, PUBLIC;

REVOKE EXECUTE ON FUNCTION public.set_leaderboard_opt_out(uuid, boolean)
  FROM anon, authenticated, PUBLIC;

REVOKE EXECUTE ON FUNCTION public.leaderboard_top10()
  FROM anon, authenticated, PUBLIC;

REVOKE EXECUTE ON FUNCTION public.leaderboard_mi_posicion(uuid)
  FROM anon, authenticated, PUBLIC;

-- ── 3. error_log: tope de largo en los textos ────────────────────────────────
-- La política INSERT sigue siendo WITH CHECK (true) porque el log tiene que
-- poder escribirse siempre (ver 20260817_error_log.sql), pero sin tope
-- cualquiera podía meter megas de texto por fila. 500 caracteres alcanzan:
-- logger.js ya recorta message/details a 500, code a 50, user_agent a 300 y
-- url a 200.
--
-- Al 14-dic ninguna de las filas existentes pasa de 500 en ninguna columna
-- (el máximo era 323), así que el CHECK se crea validado, sin NOT VALID.
-- DROP + ADD para que se pueda volver a correr.

ALTER TABLE public.error_log
  DROP CONSTRAINT IF EXISTS error_log_textos_largo_check;

ALTER TABLE public.error_log
  ADD CONSTRAINT error_log_textos_largo_check CHECK (
        char_length(scope) <= 500
    AND (code        IS NULL OR char_length(code)        <= 500)
    AND (message     IS NULL OR char_length(message)     <= 500)
    AND (details     IS NULL OR char_length(details)     <= 500)
    AND (app_version IS NULL OR char_length(app_version) <= 500)
    AND (user_agent  IS NULL OR char_length(user_agent)  <= 500)
    AND (url         IS NULL OR char_length(url)         <= 500)
  );

-- ── 4. user_profiles: políticas solo para cuentas y con auth.uid() cacheado ──
-- Antes: TO public (incluía anon) y `auth.uid() = id`, que Postgres evalúa
-- fila por fila. `(select auth.uid())` se evalúa una vez por consulta.
-- Siguen las tres que necesita el upsert de services/auth.js: INSERT, UPDATE
-- y SELECT (ON CONFLICT DO UPDATE exige ver la fila en conflicto).
-- Se conservan los nombres para no romper nada que los mencione.

DROP POLICY IF EXISTS "Users can view own profile"   ON public.user_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;

CREATE POLICY "Users can view own profile" ON public.user_profiles
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = id);

CREATE POLICY "Users can insert own profile" ON public.user_profiles
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY "Users can update own profile" ON public.user_profiles
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

-- ── 5. Tablas que solo se tocan por RPC ──────────────────────────────────────
-- intervention_timeline y questionnaire_responses se escriben únicamente desde
-- funciones SECURITY DEFINER (que corren como postgres) y se leen desde el
-- dashboard. anon y authenticated no necesitan ningún permiso de tabla.

REVOKE ALL ON TABLE public.intervention_timeline   FROM anon, authenticated;
REVOKE ALL ON TABLE public.questionnaire_responses FROM anon, authenticated;

-- ── 6. Privilegios por defecto del esquema public ────────────────────────────
-- Hasta hoy, toda tabla, secuencia o función que postgres creara en public
-- nacía con TODO para anon y authenticated. Desde acá nace cerrada y hay que
-- abrirla a propósito.
--
-- OJO con PUBLIC en funciones: Postgres da EXECUTE a PUBLIC por defecto a nivel
-- global, y un REVOKE ... IN SCHEMA no puede quitar lo que da el nivel global
-- (ver la documentación de ALTER DEFAULT PRIVILEGES). La línea de abajo queda
-- por si eso cambia, pero en la práctica cada función nueva en public sigue
-- necesitando su propio `REVOKE EXECUTE ... FROM PUBLIC`. No se hace el REVOKE
-- global (sin IN SCHEMA) porque afectaría a las funciones que postgres cree en
-- cualquier esquema, incluidas las de extensiones.

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, PUBLIC;

COMMIT;

-- ════════════════════════════════════════════════════════════════════════════
--  VERIFICACIÓN (solo lectura; correr después de aplicar)
--
--  1. Solo deben quedar la INSERT de error_log, la SELECT de questionnaire_items
--     y las tres de user_profiles (TO authenticated):
--
--    SELECT tablename, policyname, cmd, roles
--      FROM pg_policies WHERE schemaname = 'public'
--     ORDER BY tablename, policyname;
--
--  2. Ninguna de las siete funciones debe tener anon, authenticated ni PUBLIC
--     (un "=X" al inicio) en proacl:
--
--    SELECT proname, proacl FROM pg_proc
--     WHERE pronamespace = 'public'::regnamespace AND prosecdef
--     ORDER BY proname;
--
--  3. anon y authenticated sin INSERT en las seis tablas y sin nada en
--     intervention_timeline ni questionnaire_responses:
--
--    SELECT table_name, grantee, string_agg(privilege_type, ',')
--      FROM information_schema.role_table_grants
--     WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated')
--     GROUP BY 1, 2 ORDER BY 1, 2;
--
--  4. Los privilegios por defecto de postgres en public ya no nombran a anon
--     ni a authenticated:
--
--    SELECT defaclobjtype, defaclacl FROM pg_default_acl
--     WHERE defaclrole = 'postgres'::regrole
--       AND defaclnamespace = 'public'::regnamespace;
--
--  5. En la app: un error atrapado sigue apareciendo en error_log, y una
--     cuenta puede guardar y cargar su avance (user_profiles).
-- ════════════════════════════════════════════════════════════════════════════
