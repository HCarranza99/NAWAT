/**
 * auth.js
 *
 * Capa de servicio para Supabase Auth y sincronización de progreso.
 * Todas las funciones tienen try/catch: si Supabase falla, retornan
 * null/false y la app sigue funcionando en modo invitado.
 */

import { supabase } from '../lib/supabase'
import { logError } from '../lib/logger'
import { PHASES, STUDY_OPEN } from '../store/useGameStore'
import { REGISTRO_ACTIVO, TELEMETRIA_ACTIVA } from '../data/funciones'

// ── Autenticación ─────────────────────────────────────────────────

/**
 * Inicia sesión con email y contraseña.
 * @returns {{ user, error }}
 */
export async function signInWithEmail(email, password) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { user: null, error: error.message }
    return { user: data.user, error: null }
  } catch (e) {
    logError('signInWithEmail', e)
    return { user: null, error: 'Error de conexión. Verifica tu internet.' }
  }
}

/**
 * Inicia sesión con Google (OAuth popup).
 * Requiere que Google esté configurado en el dashboard de Supabase.
 * @returns {{ error }}
 */
export async function signInWithGoogle() {
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    })
    if (error) {
      // validation_failed = Google no está activado en Supabase
      if (error.message?.includes('validation_failed') || error.status === 400) {
        return { error: 'El inicio de sesión con Google no está disponible aún. Usa correo y contraseña.' }
      }
      return { error: error.message }
    }
    return { error: null }
  } catch (e) {
    logError('signInWithGoogle', e)
    return { error: 'No se pudo iniciar sesión con Google. Intenta con correo y contraseña.' }
  }
}

/**
 * Registra un nuevo usuario con email y contraseña.
 *
 * `session` es null cuando el proyecto exige confirmar el correo: la cuenta
 * existe pero todavía no hay sesión, así que el progreso NO se puede subir
 * hasta que el usuario abra el enlace. Quien llama debe decírselo en vez de
 * dar por hecho que ya quedó guardado.
 *
 * @returns {{ user, session, error }}
 */
export async function signUpWithEmail(email, password) {
  try {
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) return { user: null, session: null, error: error.message }
    return { user: data.user, session: data.session ?? null, error: null }
  } catch (e) {
    logError('signUpWithEmail', e)
    return { user: null, session: null, error: 'Error de conexión. Verifica tu internet.' }
  }
}

/**
 * Cierra la sesión del usuario actual.
 * @returns {{ error }}
 */
export async function signOut() {
  try {
    const { error } = await supabase.auth.signOut()
    if (error) return { error: error.message }
    return { error: null }
  } catch (e) {
    logError('signOut', e)
    return { error: 'No se pudo cerrar sesión.' }
  }
}

/**
 * Retorna el usuario autenticado actualmente (o null si no hay sesión).
 */
export async function getCurrentUser() {
  try {
    const { data } = await supabase.auth.getUser()
    return data?.user ?? null
  } catch (e) {
    logError('getCurrentUser', e)
    return null
  }
}

/**
 * Suscribe un callback a los cambios de sesión (login/logout).
 * Retorna la función para cancelar la suscripción.
 * @param {(user: object|null) => void} callback
 */
export function onAuthStateChange(callback) {
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'INITIAL_SESSION') {
      callback(session?.user ?? null)
    }
  })
  return () => subscription.unsubscribe()
}

// ── Sincronización de progreso ────────────────────────────────────

/** Nombre, edad y lugar para user_profiles; todo null con el registro apagado. */
function datosDeRegistro(state) {
  if (!REGISTRO_ACTIVO) {
    return { first_name: null, age: null, residence: null, district: null, country: null }
  }
  return {
    first_name: state.participantName ?? null,
    age: state.participantAge ?? null,
    residence: state.participantResidence ?? null,
    district: state.participantDistrict ?? null,
    country: state.participantCountry ?? null,
  }
}

/**
 * Mapea el estado de useGameStore al esquema de user_profiles en Supabase.
 */
function gameStateToProfile(userId, state) {
  return {
    id: userId,
    // Con la telemetría apagada el campo ni se manda: el upsert no crea un
    // enlace nuevo entre la cuenta y un participante, y tampoco borra el que
    // ya exista (eso es una decisión sobre datos, no de la app).
    ...(TELEMETRIA_ACTIVA ? { participant_id: state.participantId ?? null } : {}),
    // Identidad del registro de entrada. Se guarda con la cuenta porque
    // `participants` no es legible desde el cliente (solo INSERT para anon),
    // así que esta es la única forma de reconstruirla al iniciar sesión en
    // otro dispositivo. Ver 20260815_user_profile_registration.sql.
    //
    // Con el registro apagado se mandan null a propósito: el upsert limpia lo
    // que hubiera quedado en la nube en vez de volver a subirlo.
    ...datosDeRegistro(state),
    registration_completed_at: state.registrationCompletedAt ?? null,
    xp: state.xp,
    lives: state.lives,
    lives_last_lost_at: state.livesLastLostAt ?? null,
    streak: state.streak,
    last_played_date: state.lastPlayedDate ?? null,
    section_progress: state.sectionProgress ?? {},
    lesson_progress: state.lessonProgress ?? {},
    srs: state.srs ?? {},
    // Cacao y retos. Si la columna todavía no existe, saveProgressToCloud
    // reintenta sin ella (ver 20261230_recompensas.sql).
    recompensas: state.recompensas ?? null,
    study_phase: state.studyPhase,
    consent_accepted_at: state.consentAcceptedAt ?? null,
    pretest_completed_at: state.pretestCompletedAt ?? null,
    posttest_completed_at: state.posttestCompletedAt ?? null,
  }
}

/**
 * Mapea una fila de user_profiles al formato que espera mergeCloudProgress.
 */
function profileToGameState(row) {
  if (!row) return null
  return {
    // Identidad: la adopta `adoptCloudIdentity` fuera del merge por XP, porque
    // saber QUIÉN es no depende de quién tiene más progreso.
    participantId: row.participant_id ?? null,
    participantName: REGISTRO_ACTIVO ? (row.first_name ?? null) : null,
    participantAge: REGISTRO_ACTIVO ? (row.age ?? null) : null,
    participantResidence: REGISTRO_ACTIVO ? (row.residence ?? null) : null,
    participantDistrict: REGISTRO_ACTIVO ? (row.district ?? null) : null,
    participantCountry: REGISTRO_ACTIVO ? (row.country ?? null) : null,
    registrationCompletedAt: row.registration_completed_at ?? null,
    xp: row.xp ?? 0,
    lives: row.lives ?? 3,
    livesLastLostAt: row.lives_last_lost_at ?? null,
    streak: row.streak ?? 0,
    lastPlayedDate: row.last_played_date ?? null,
    sectionProgress: row.section_progress ?? {},
    lessonProgress: row.lesson_progress ?? {},
    srs: row.srs ?? {},
    // undefined (no null) cuando la columna no existe: así la sincronización
    // sabe que la nube no guarda cacao y no lo cuenta como diferencia.
    recompensas: 'recompensas' in row ? row.recompensas : undefined,
    // Estudio cerrado: la nube nunca re-atasca a un usuario en una fase de
    // protocolo (ver STUDY_OPEN). Con el estudio abierto se respeta la fase guardada.
    studyPhase: STUDY_OPEN ? (row.study_phase ?? PHASES.CONSENT) : PHASES.FREE,
    pretestCompletedAt: row.pretest_completed_at ?? null,
    posttestCompletedAt: row.posttest_completed_at ?? null,
  }
}

/**
 * Guarda (upsert) el progreso completo del juego en Supabase.
 * Silencioso: si falla, el progreso local sigue intacto.
 * @param {object} gameState - snapshot del useGameStore
 */
function sinCampo(objeto, campo) {
  const copia = { ...objeto }
  delete copia[campo]
  return copia
}

// Se aprende en el primer guardado: si la columna no existe, no se vuelve a mandar.
let sinColumnaRecompensas = false

export async function saveProgressToCloud(gameState) {
  try {
    const { data: { user }, error: userErr } = await supabase.auth.getUser()
    if (userErr || !user) return false
    const completo = gameStateToProfile(user.id, gameState)
    let profile = sinColumnaRecompensas ? sinCampo(completo, 'recompensas') : completo
    let result = await supabase
      .from('user_profiles')
      .upsert(profile, { onConflict: 'id' })

    // Si el participant_id persistido no existe en `participants` (FK, 23503) —
    // p. ej. estado local heredado de un build anterior — reintenta sin el
    // enlace: lo importante es no perder el progreso del usuario (xp, secciones, srs).
    if (TELEMETRIA_ACTIVA && result.error?.code === '23503') {
      result = await supabase
        .from('user_profiles')
        .upsert({ ...profile, participant_id: null }, { onConflict: 'id' })
    }

    // Sin la columna `recompensas` (migración aún no aplicada), PostgREST
    // responde PGRST204: se guarda el resto y el cacao sigue en el dispositivo.
    if (result.error?.code === 'PGRST204' && /recompensas/.test(result.error.message || '')) {
      sinColumnaRecompensas = true
      profile = sinCampo(profile, 'recompensas')
      result = await supabase
        .from('user_profiles')
        .upsert(profile, { onConflict: 'id' })
    }

    if (result.error) throw result.error
    return true
  } catch (e) {
    logError('saveProgressToCloud', e)
    // silencioso — el usuario sigue jugando offline
    return false
  }
}

/**
 * Lee el progreso de la cuenta y distingue "no hay perfil" de "no se pudo leer".
 *
 * Antes cualquier error (sin red, timeout) se trataba como "no hay perfil" y el
 * dispositivo subía su avance local encima del de la cuenta. Ahora, si la
 * lectura falla, quien llama no debe subir nada.
 *
 * @returns {{ ok: boolean, progreso: object|null }}
 */
export async function leerProgresoDeLaNube(userId) {
  if (!userId) return { ok: false, progreso: null }
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    if (error) {
      logError('leerProgresoDeLaNube', error)
      return { ok: false, progreso: null }
    }
    return { ok: true, progreso: profileToGameState(data) }
  } catch (e) {
    logError('leerProgresoDeLaNube', e)
    return { ok: false, progreso: null }
  }
}

/**
 * Carga el progreso guardado en Supabase para un usuario.
 * @param {string} userId - auth.users.id
 * @returns {object|null} — objeto en formato de useGameStore, o null si no existe
 */
export async function loadProgressFromCloud(userId) {
  if (!userId) return null
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error || !data) return null
    return profileToGameState(data)
  } catch (e) {
    logError('loadProgressFromCloud', e)
    return null
  }
}
