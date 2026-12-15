/**
 * funciones.js
 *
 * Interruptores de funciones que se apagaron sin borrar su código.
 *
 * Minimización de datos (nov-2026): la tesis que motivó el registro terminó,
 * así que la app dejó de pedir nombre, edad y lugar, y esos datos se borraron
 * de Supabase. Con el registro apagado:
 *   - no se muestra el formulario de entrada ni el de Perfil;
 *   - lo que quedaba guardado en el dispositivo se borra al abrir la app
 *     (ver onRehydrateStorage en useGameStore) para que no vuelva a subirse;
 *   - ni `participants` ni `user_profiles` reciben esos campos.
 *
 * La tabla de clasificación mostraba el nombre de pila. Sin nombres queda
 * vacía, así que se oculta hasta que tenga alias (ver Leaderboard.jsx).
 */

/** Formulario de registro (nombre, edad, departamento/distrito/país). */
export const REGISTRO_ACTIVO = false

/** Tabla de clasificación en Logros y su interruptor en Perfil. */
export const CLASIFICACION_VISIBLE = false

/**
 * Telemetría por persona: sesiones, intentos de lección, respuestas a
 * ejercicios, cuestionarios, consentimiento e hitos del estudio.
 *
 * Apagada en el código el 4-dic-2026, pero producción siguió con el build del
 * 1-nov hasta el 14-dic-2026: hubo registros de uso hasta el 11-dic-2026. Dejó
 * de registrar de verdad el 14-dic-2026, y lo registrado va hasta esa fecha.
 *
 * Con el registro apagado ya no nacían participantes nuevos, pero quien tenía
 * uno de antes (cohorte 'free', que admitía desde 10 años) seguía generando
 * sesiones: 70 en noviembre. Esa cohorte no tiene hoy cómo saber quién es
 * menor, así que se deja de recoger para todos.
 *
 * Con esto apagado:
 *   - services/analytics.js no escribe nada en Supabase;
 *   - la encuesta de entrada no se ofrece (ver ResultScreen);
 *   - user_profiles no recibe participant_id: no se crean enlaces nuevos entre
 *     una cuenta y un participante, y los que existen no se tocan desde acá;
 *   - error_log ya no lleva el participante.
 *
 * El uso se mide ahora en agregado y sin identificadores (Vercel Web Analytics,
 * ver main.jsx). Volver a encender esto exige reescribir antes el aviso de
 * privacidad (src/data/privacidad.js).
 */
export const TELEMETRIA_ACTIVA = false

/**
 * Tutor de IA dentro de la lección (TutorChat → edge function nawat-tutor →
 * Anthropic, en EE. UU.).
 *
 * Apagado el 14-dic-2026 hasta que existan la confirmación de edad y un
 * limitador de uso. Se usa sin cuenta, por búsqueda llegan menores, y lo que
 * escriben sale del país; además casi no se usaba. Con esto apagado ninguna
 * pantalla muestra el tutor y services/tutor.js no llama a la función. El
 * código se queda para poder volver a encenderlo.
 *
 * Volver a encenderlo exige, antes: publicar la edge function del repo (la de
 * producción se quita al apagarlo), y devolver al aviso de privacidad
 * (src/data/privacidad.js) el envío a Anthropic.
 */
export const TUTOR_ACTIVO = false
