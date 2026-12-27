import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  BookOpen,
  ChevronRight,
  Cloud,
  Download,
  Flame,
  Heart,
  LogIn,
  LogOut,
  Medal,
  Pencil,
  ShieldAlert,
  ShieldCheck,
  Trophy,
  UserRoundPen,
  Zap,
} from 'lucide-react'

import useGameStore, { PHASES } from '../store/useGameStore'
import { setLeaderboardOptOut } from '../services/leaderboard'
import { DONATION_ENABLED } from '../data/donation'
import { CLASIFICACION_VISIBLE, REGISTRO_ACTIVO } from '../data/funciones'
import { GAME_CONFIG } from '../data/gameConfig'
import { distritoLabel, faltanDatosDeRegistro, paisLabel, residenciaLabel } from '../data/registro'
import RegistrationFields from '../components/RegistrationFields'
import LoginScreen from './LoginScreen'
import TorogozBadge from '../components/ui/TorogozBadge'
import Medalla from '../components/ui/Medalla'
import { useSections } from '../hooks/useSections'
import { buildAchievements, resumenDeAvance } from '../lib/logros'
import { saveParticipantRegistration } from '../services/analytics'
import { signOut } from '../services/auth'
import { sincronizarConLaNube } from '../services/sincronizacion'
import { usePwaInstall } from '../hooks/usePwaInstall'
import { textoDeUltimaSesion } from '../lib/ultimaSesion'

function StatCard({ icon: Icon, value, label, tone = 'text-brand-pine' }) {
  return (
    <div className="surface-card p-3.5">
      <Icon className={`h-5 w-5 ${tone}`} />
      <p className="mt-3 text-2xl font-black leading-none text-ink tabular-nums">{value}</p>
      <p className="mt-1 text-2xs font-bold uppercase tracking-[0.12em] text-ink-muted">{label}</p>
    </div>
  )
}

export default function ProfileScreen() {
  const [loggingOut, setLoggingOut] = useState(false)
  const [confirmandoSalida, setConfirmandoSalida] = useState(false)
  const [mostrandoLogin, setMostrandoLogin] = useState(false)
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { canInstall, install } = usePwaInstall()
  const {
    xp, streak, lastPlayedDate,
    participantName, participantAge, participantResidence,
    participantDistrict, participantCountry,
    isGuestMode, sectionProgress,
  } = useGameStore()
  const sections = useSections()
  const ultimaSesion = textoDeUltimaSesion(lastPlayedDate)

  // ── Datos del registro ───────────────────────────────────────
  // El aviso del inicio entra por aquí (/profile?completar=1) y abre el
  // formulario de una, sin obligar a buscar el botón. Se lee al montar en vez
  // de sincronizarlo con un efecto: es el estado inicial, no una suscripción.
  // Con el registro apagado (ver data/funciones.js) el parámetro no abre nada.
  const [editandoDatos, setEditandoDatos] = useState(
    () => REGISTRO_ACTIVO && searchParams.get('completar') === '1',
  )
  const [guardandoDatos, setGuardandoDatos] = useState(false)
  const [errorDatos, setErrorDatos] = useState('')
  const faltanDatos = faltanDatosDeRegistro({
    participantName, participantAge, participantResidence,
    participantDistrict, participantCountry,
  })
  // Lo más específico primero: quien dice "Nahuizalco" se reconoce ahí, no en
  // "Sonsonate".
  const lugar = participantCountry
    ? paisLabel(participantCountry)
    : (distritoLabel(participantDistrict) ?? residenciaLabel(participantResidence))

  /** Cierra el formulario y limpia el parámetro para que recargar no lo reabra. */
  const cerrarEditor = () => {
    setEditandoDatos(false)
    setErrorDatos('')
    if (searchParams.has('completar')) setSearchParams({}, { replace: true })
  }

  const guardarDatos = async (datos) => {
    setErrorDatos('')
    setGuardandoDatos(true)

    // Primero lo local: aunque la red falle, la app ya lo sabe y la próxima
    // sincronización lo sube.
    useGameStore.getState().completeRegistration(datos)
    useGameStore.getState().dismissRegistrationPrompt()

    const { participantId, authUserId } = useGameStore.getState()
    // El participante ya existe, así que esto no puede ir en su fila: se envía
    // a la tabla de solo-agregar. Si aún no existiera (registro fallido sin
    // red), App.jsx lo crea con estos datos.
    const guardado = participantId
      ? await saveParticipantRegistration(participantId, datos)
      : true
    if (authUserId) await sincronizarConLaNube(authUserId)

    setGuardandoDatos(false)
    if (!guardado) {
      setErrorDatos('Se guardó en este dispositivo, pero no pudimos enviarlo. Revisa tu conexión.')
      return
    }
    cerrarEditor()
  }

  const xpPerLevel = GAME_CONFIG.xp.perLevel
  const level = Math.floor(xp / xpPerLevel) + 1
  const xpInLevel = xp % xpPerLevel
  const levelPct = Math.round((xpInLevel / xpPerLevel) * 100)

  // Vitrina: los mismos trofeos de Logros, primero los ganados.
  const avance = resumenDeAvance(sections, sectionProgress, xp)
  const leccionesDelCurso = sections.reduce((n, sec) => n + sec.lessons.length, 0)
  const trofeos = buildAchievements({ xp, streak, ...avance })
  const ganados = trofeos.filter((t) => t.unlocked).length
  const vitrina = [...trofeos].sort((a, b) => Number(b.unlocked) - Number(a.unlocked)).slice(0, 4)

  /**
   * Cierra sesión de verdad: sube lo que falte, cierra en Supabase y deja el
   * dispositivo limpio. El progreso no se pierde — queda en la cuenta y vuelve
   * al iniciar sesión otra vez.
   */
  const handleLogout = async () => {
    setLoggingOut(true)
    // Primero sincronizar: si algo no había subido, este es el último momento
    // en que existe localmente. Se lee y mezcla antes de subir, para no pisar
    // lo que se hizo en otro dispositivo con una copia vieja de este.
    const cuenta = useGameStore.getState().authUserId
    if (cuenta) await sincronizarConLaNube(cuenta)
    await signOut()
    // El estado local de esta pantalla se cierra ANTES de limpiar el store:
    // `signOutLocal` deja el dispositivo en blanco y la app salta al registro,
    // así que a partir de esa línea este componente ya no está montado.
    setLoggingOut(false)
    setConfirmandoSalida(false)
    useGameStore.getState().signOutLocal()
  }

  // El login se monta ENCIMA de todo, no dentro del perfil: si no, la barra de
  // navegación queda flotando sobre el formulario e invita a irse a medias.
  if (mostrandoLogin) {
    return (
      <div className="fixed inset-0 z-[300] overflow-y-auto bg-background">
        <div className="mx-auto w-full max-w-[480px]">
          <LoginScreen
            onBack={() => setMostrandoLogin(false)}
            onSuccess={() => setMostrandoLogin(false)}
            hint="¿No tienes cuenta? Vuelve atrás y toca “Crear una cuenta”."
          />
        </div>
      </div>
    )
  }

  return (
    <div className="screen bg-surface-cream pb-28 lg:pb-12">
      <header className="brand-header px-5 pb-6 pt-5 lg:hidden">
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <TorogozBadge size={54} />
            <div className="min-w-0">
              <p className="text-label font-bold uppercase tracking-[0.18em] text-brand-mint">Perfil</p>
              <h1 className="mt-1 truncate text-2xl font-black leading-none tracking-normal">
                {participantName || 'Estudiante'}
              </h1>
              <p className="mt-2 text-sm font-medium text-white/65">Nivel {level}</p>
            </div>
          </div>

          <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-gold-light to-brand-gold text-brand-forest shadow-[0_8px_18px_rgba(244,162,97,0.35)]">
            <Medal className="h-7 w-7" />
          </div>
        </div>

        <div className="relative z-10 mt-5 rounded-2xl border border-white/10 bg-white/[0.08] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_18px_45px_rgba(0,0,0,0.18)]">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-extrabold text-white">Progreso de nivel</p>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-white/55">{xpInLevel}/{xpPerLevel} XP</p>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-white/14">
            <div className="h-full rounded-full bg-brand-mint transition-[width] duration-500 ease-out" style={{ width: `${levelPct}%` }} />
          </div>
        </div>

        <div className="relative z-10 mt-3 flex items-center justify-between gap-2">
          <div className={`inline-flex min-w-0 items-center gap-2 rounded-md border px-3 py-2 text-xs font-extrabold ${
            isGuestMode
              ? 'border-white/15 bg-white/8 text-white/72'
              : 'border-brand-mint/25 bg-brand-mint/12 text-brand-mint'
          }`}>
            {isGuestMode ? <ShieldCheck className="h-4 w-4 shrink-0" /> : <Cloud className="h-4 w-4 shrink-0" />}
            <span className="truncate">{isGuestMode ? 'Sin cuenta vinculada' : 'Cuenta vinculada'}</span>
          </div>
        </div>
      </header>

      <main className="space-y-5 px-5 pt-5 lg:mx-auto lg:max-w-[900px] lg:px-8 lg:pt-9">
        <div className="hidden lg:mb-1 lg:flex lg:items-center lg:justify-between">
          <div>
            <p className="text-label font-black uppercase tracking-[0.2em] text-ink-muted">Perfil</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-ink">{participantName || 'Estudiante'}</h1>
            <p className="mt-1.5 text-sm font-medium text-ink-muted">Nivel {level}</p>
          </div>
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-gold-light to-brand-gold text-brand-forest shadow-[0_10px_22px_rgba(244,162,97,0.32)]">
            <Medal className="h-8 w-8" />
          </div>
        </div>
        {/* Las cifras que antes estaban en el panel de inicio viven aquí desde
            que el inicio es el camino (dic 2026). */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard icon={Zap} value={xp} label="XP total" tone="text-brand-pine" />
          <StatCard icon={BookOpen} value={`${avance.totalLessons}/${leccionesDelCurso}`} label="Lecciones" tone="text-brand-pine" />
          <StatCard icon={Flame} value={streak} label={streak === 1 ? 'Día de racha' : 'Días de racha'} tone={streak > 0 ? 'fill-ember text-ember' : 'text-ink-faint'} />
          <StatCard icon={Trophy} value={`${ganados}/${trofeos.length}`} label="Trofeos" tone="text-brand-gold-deep" />
        </section>

        {/* Racha: el fuego crece con los días seguidos. */}
        <section className={`flex items-center gap-4 rounded-2xl border-2 p-4 ${
          streak > 0 ? 'border-gold-line bg-gold-wash shadow-[0_4px_0_var(--gold-line)]' : 'border-hairline bg-white shadow-[0_4px_0_var(--hairline)]'
        }`}>
          <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-[3px] border-white ${
            streak > 0 ? 'bg-gradient-to-b from-[#ffb36b] to-ember text-white shadow-[0_4px_0_#8a3b0a]' : 'bg-[#e6e3da] text-ink-faint shadow-[0_4px_0_#c9c5b9]'
          }`}>
            <Flame className={`h-8 w-8 ${streak > 0 ? 'torogoz-celebrate fill-white/40' : ''}`} />
          </span>
          <div className="min-w-0">
            <p className="text-base font-black leading-tight text-ink">
              {streak > 0 ? `${streak} ${streak === 1 ? 'día' : 'días'} de racha` : 'Empieza tu racha hoy'}
            </p>
            <p className="mt-0.5 text-sm font-semibold leading-snug text-ink-muted">
              {streak > 0 ? 'Haz una lección cada día para que no se apague.' : 'Una lección al día enciende el fuego.'}
            </p>
          </div>
        </section>

        {/* Vitrina de trofeos */}
        <section className="surface-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.12em] text-ink">
              <Trophy className="h-4 w-4 text-ember" /> Vitrina
            </h2>
            <button
              type="button"
              onClick={() => navigate('/logros')}
              className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-[0.08em] text-brand-pine"
            >
              Ver logros <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {vitrina.map((t) => (
              <div key={t.id} className="flex flex-col items-center text-center">
                <Medalla icon={t.icon} metal={t.metal} unlocked={t.unlocked} size={52} />
                <p className={`mt-1 text-2xs font-black leading-tight ${t.unlocked ? 'text-ink' : 'text-ink-faint'}`}>{t.title}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Datos del registro. Dos caras del mismo botón: invitación cuando
            faltan (los 463 participantes que ya existían nunca los dieron) y
            resumen editable cuando ya están. Apagado: ver data/funciones.js. */}
        {!REGISTRO_ACTIVO ? null : faltanDatos ? (
          <button
            onClick={() => setEditandoDatos(true)}
            className="flex w-full items-center gap-3 rounded-2xl border border-brand-pine/30 bg-pine-wash p-4 text-left transition active:scale-[0.99]"
            data-testid="completar-registro"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-correct to-brand-pine text-white shadow-[0_6px_16px_rgba(31,122,87,0.28)]">
              <UserRoundPen className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-black leading-tight text-ink">
                Cuéntanos quién eres
              </span>
              <span className="mt-1 block text-xs font-semibold leading-snug text-ink-muted">
                Nombre, edad y de dónde eres. Toma menos de un minuto y nos ayuda a
                mejorar la app.
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-brand-pine" />
          </button>
        ) : (
          <button
            onClick={() => setEditandoDatos(true)}
            className="flex w-full items-center gap-3 rounded-2xl border border-hairline bg-white px-4 py-3 text-left transition hover:bg-[#faf9f5] active:scale-[0.99]"
            data-testid="editar-registro"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pine-wash text-brand-pine">
              <Pencil className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-black leading-tight text-ink">
                Tus datos
              </span>
              <span className="mt-0.5 block truncate text-label font-semibold leading-snug text-ink-muted">
                {participantName} · {participantAge} años · {lugar}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint" />
          </button>
        )}

        {ultimaSesion && (
          <p className="rounded-md border border-hairline bg-white px-4 py-3 text-center text-sm font-medium text-ink-muted shadow-sm">
            Última sesión: {ultimaSesion}
          </p>
        )}

        {DONATION_ENABLED && (
          <button
            onClick={() => navigate('/donar')}
            className="flex w-full items-center gap-3 rounded-2xl border border-brand-gold/35 bg-[#fff6ec] p-4 text-left transition active:scale-[0.99]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-gold-light to-brand-gold text-brand-forest shadow-[0_6px_16px_rgba(244,162,97,0.3)]">
              <Heart className="h-5 w-5 fill-current" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-black leading-tight text-ink">Apoya el proyecto</span>
              <span className="mt-1 block text-xs font-semibold leading-snug text-ink-muted">
                Una donación mantiene la app gratis y sin anuncios.
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-ember" />
          </button>
        )}

        {/* Créditos: entrada discreta pero encontrable, deliberadamente más sobria
            que la tarjeta de donación para no competir con ella. */}
        <button
          onClick={() => navigate('/creditos')}
          className="flex w-full items-center gap-3 rounded-2xl border border-hairline bg-white px-4 py-3 text-left transition hover:bg-[#faf9f5] active:scale-[0.99]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pine-wash text-brand-pine">
            <BookOpen className="h-[18px] w-[18px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-black leading-tight text-ink">
              Fuentes y créditos
            </span>
            <span className="mt-0.5 block text-label font-semibold leading-snug text-ink-muted">
              De dónde viene el náhuat que enseña la app
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint" />
        </button>

        {/* Privacidad: la cláusula ya se mostró en el registro, pero ahí se lee
            con prisa. Acá queda para quien después se pregunta qué aceptó — y es
            desde donde se pide el borrado de los datos. */}
        <button
          onClick={() => navigate('/privacidad')}
          className="flex w-full items-center gap-3 rounded-2xl border border-hairline bg-white px-4 py-3 text-left transition hover:bg-[#faf9f5] active:scale-[0.99]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pine-wash text-brand-pine">
            <ShieldCheck className="h-[18px] w-[18px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-black leading-tight text-ink">
              Privacidad
            </span>
            <span className="mt-0.5 block text-label font-semibold leading-snug text-ink-muted">
              Qué guardamos, y cómo pedir que lo borremos
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint" />
        </button>

        {/* Salir de la tabla de clasificación.
            Nadie eligió aparecer: la tabla se pobló con los nombres que ya
            estaban guardados. Este interruptor es lo que hace reversible esa
            decisión, y por eso vive aquí y no escondido en un submenú. */}
        {CLASIFICACION_VISIBLE && <InterruptorClasificacion />}

        {/* Cuenta. Sin sesión, lo importante es que quede claro que el avance
            vive solo aquí; con sesión, cómo salir. */}
        {isGuestMode ? (
          <section className="rounded-2xl border border-gold-line bg-gold-wash p-4" data-testid="sesion-local">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold/20 text-ember">
                <ShieldAlert className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-black leading-tight text-ink">
                  Tu avance está solo en este dispositivo
                </h2>
                <p className="mt-1.5 text-xs font-medium leading-snug text-gold-ink">
                  Si cambias de teléfono, borras los datos del navegador o desinstalas la
                  app, se pierde. Con una cuenta lo llevas contigo y puedes seguir desde
                  donde quedaste en cualquier dispositivo.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <button
                className="btn-3d btn-3d-primary text-sm"
                onClick={() => setMostrandoLogin(true)}
                data-testid="iniciar-sesion"
              >
                <LogIn className="h-4 w-4" />
                Iniciar sesión
              </button>
              <button
                className="btn-3d btn-3d-soft text-sm"
                onClick={() => useGameStore.setState({ studyPhase: PHASES.ACCOUNT_PROMPT })}
              >
                <Cloud className="h-4 w-4" />
                Crear una cuenta
              </button>
            </div>
          </section>
        ) : (
          <section className="rounded-2xl border border-brand-pine/25 bg-pine-wash p-4" data-testid="sesion-en-nube">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-pine/15 text-brand-pine">
                <Cloud className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-black leading-tight text-ink">
                  Tu avance se guarda en tu cuenta
                </h2>
                <p className="mt-1.5 text-xs font-medium leading-snug text-[#4a6b5c]">
                  Puedes cerrar sesión sin perder nada: al volver a entrar, tu progreso
                  regresa contigo.
                </p>
              </div>
            </div>

            <button
              className="btn-3d btn-3d-soft mt-4 text-sm"
              onClick={() => setConfirmandoSalida(true)}
              disabled={loggingOut}
              data-testid="cerrar-sesion"
            >
              <LogOut className="h-4 w-4" />
              Cerrar sesión
            </button>
          </section>
        )}

        {canInstall && (
          <section>
            <button className="btn-3d btn-3d-primary text-sm" onClick={install}>
              <Download className="h-4 w-4" />
              Instalar app
            </button>
          </section>
        )}
      </main>

      {confirmandoSalida && (
        <ConfirmarSalida
          loading={loggingOut}
          onCancel={() => setConfirmandoSalida(false)}
          onConfirm={handleLogout}
        />
      )}

      {REGISTRO_ACTIVO && editandoDatos && (
        <EditorDeDatos
          initial={{
            nombre: participantName ?? '',
            edad: participantAge,
            residencia: participantResidence ?? '',
            distrito: participantDistrict ?? '',
            pais: participantCountry ?? '',
          }}
          loading={guardandoDatos}
          error={errorDatos}
          onSubmit={guardarDatos}
          onClose={cerrarEditor}
        />
      )}
    </div>
  )
}

/* ── Confirmación de cierre de sesión ───────────────────────────── */
// Se confirma porque el dispositivo queda limpio: el avance sigue en la cuenta,
// pero de aquí desaparece, y eso conviene decirlo antes y no después.
function ConfirmarSalida({ loading, onCancel, onConfirm }) {
  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/45 p-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Cerrar sesión"
    >
      <div className="w-full max-w-[360px] rounded-2xl border border-hairline bg-white p-6 text-center shadow-[0_24px_60px_rgba(16,47,41,0.3)]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-pine-wash text-brand-pine">
          <LogOut className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-black text-ink">¿Cerrar sesión?</h2>
        <p className="mt-2 text-sm font-medium leading-snug text-ink-muted">
          Tu progreso queda guardado en tu cuenta. Este dispositivo quedará en blanco
          hasta que vuelvas a iniciar sesión.
        </p>
        <div className="mt-5 space-y-2">
          <button
            className="btn-3d btn-3d-primary text-sm"
            onClick={onConfirm}
            disabled={loading}
            data-testid="confirmar-cerrar-sesion"
          >
            {loading ? 'Cerrando sesión…' : 'Sí, cerrar sesión'}
          </button>
          <button
            className="btn-3d btn-3d-soft text-sm"
            onClick={onCancel}
            disabled={loading}
            data-atras
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Formulario de datos, sobre la pantalla de perfil ────────────── */
function EditorDeDatos({ initial, loading, error, onSubmit, onClose }) {
  return (
    <div
      className="fixed inset-0 z-[300] overflow-y-auto bg-black/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Tus datos"
    >
      <div className="mx-auto flex min-h-svh w-full max-w-[480px] flex-col bg-background px-6 pb-8 pt-6">
        <header className="flex flex-col gap-2">
          <button
            type="button"
            className="self-start py-1 text-sm font-bold text-muted-foreground"
            onClick={onClose}
            disabled={loading}
            aria-label="Cerrar"
            data-atras
          >
            ← Volver
          </button>
          <h2 className="text-2xl font-black tracking-tight text-ink">Tus datos</h2>
          <p className="text-sm font-medium leading-snug text-muted-foreground">
            Nos ayudan a saber quién está aprendiendo náhuat. Puedes cambiarlos cuando
            quieras.
          </p>
        </header>

        <div className="mt-6 flex flex-1 flex-col">
          <RegistrationFields
            initial={initial}
            submitLabel="Guardar"
            loading={loading}
            onSubmit={onSubmit}
          >
            {error && (
              <p role="alert" className="text-xs font-semibold text-destructive">
                {error}
              </p>
            )}
            <p className="text-xs leading-snug text-muted-foreground">
              Usamos estos datos solo para entender quién usa la app y mejorarla. No los
              compartimos ni los vendemos.
            </p>
          </RegistrationFields>
        </div>
      </div>
    </div>
  )
}

/* ── Aparecer o no en la tabla de clasificación ──────────────────── */
function InterruptorClasificacion() {
  const participantId = useGameStore((s) => s.participantId)
  const leaderboardOptOut = useGameStore((s) => s.leaderboardOptOut)
  const setLocalOptOut = useGameStore((s) => s.setLeaderboardOptOut)
  const [guardando, setGuardando] = useState(false)

  // Sin participante no hay nada que apagar: esa persona no está en la tabla.
  if (!participantId) return null

  const aparece = !leaderboardOptOut

  const alternar = async () => {
    if (guardando) return
    const nuevoOptOut = aparece
    setGuardando(true)
    // Optimista: el interruptor responde al instante y se revierte si falla.
    setLocalOptOut(nuevoOptOut)
    const ok = await setLeaderboardOptOut(participantId, nuevoOptOut)
    if (!ok) setLocalOptOut(!nuevoOptOut)
    setGuardando(false)
  }

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-hairline bg-white px-4 py-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fff6dd] text-ember">
        <Trophy className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-black leading-tight text-ink">
          Aparecer en la tabla de clasificación
        </span>
        <span className="mt-0.5 block text-label font-semibold leading-snug text-ink-muted">
          {aparece
            ? 'Tu nombre de pila y tu XP pueden verse en Logros'
            : 'No aparecés en la tabla'}
        </span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={aparece}
        aria-label="Aparecer en la tabla de clasificación"
        onClick={alternar}
        disabled={guardando}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
          aparece ? 'bg-brand-pine' : 'bg-[#cfd6cf]'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            aparece ? 'translate-x-[22px]' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  )
}
