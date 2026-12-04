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
 * Apagada el 4-dic-2026. Con el registro apagado ya no nacían participantes
 * nuevos, pero quien tenía uno de antes (cohorte 'free', que admitía desde 10
 * años) seguía generando sesiones: 70 en noviembre. Esa cohorte no tiene hoy
 * cómo saber quién es menor, así que se deja de recoger para todos.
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
