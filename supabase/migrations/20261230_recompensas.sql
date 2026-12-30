-- ============================================================
-- MIGRACIÓN: Cacao y retos en la cuenta
-- Aplicar en el SQL Editor de Supabase (o con la herramienta de migraciones)
-- cuando Hugo dé el sí. El código ya funciona sin la columna: mientras no
-- exista, el cacao y los retos se quedan solo en el dispositivo.
-- ============================================================

-- { cacao, diarios: { dia, ids, progreso, cobrados, bono },
--   semanales: { semana, progreso, cobrados, dias }, bolsaXp: { dia, xp } }
-- Ver src/lib/recompensas.js. Las políticas de user_profiles ya cubren la
-- fila propia, y los permisos de la tabla alcanzan a la columna nueva.
alter table public.user_profiles
  add column if not exists recompensas jsonb;
