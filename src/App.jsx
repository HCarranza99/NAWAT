import { useEffect, useLayoutEffect, useRef } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import useGameStore, { PHASES, DEMO_MODE } from './store/useGameStore'
import ErrorBoundary from './components/ErrorBoundary'
import ConsentScreen from './screens/ConsentScreen'
import RegistrationScreen from './screens/RegistrationScreen'
import AboutScreen from './screens/AboutScreen'
import PracticeScreen from './screens/PracticeScreen'
import PretestScreen from './screens/PretestScreen'
import PosttestScreen from './screens/PosttestScreen'
import AccountPromptScreen from './screens/AccountPromptScreen'
import HomeScreen from './screens/HomeScreen'
import ResultScreen from './screens/ResultScreen'
import EntrySurveyScreen from './screens/EntrySurveyScreen'
import CurriculumLessonScreen from './screens/CurriculumLessonScreen'
import ReviewScreen from './screens/ReviewScreen'
import ProfileScreen from './screens/ProfileScreen'
import LogrosScreen from './screens/LogrosScreen'
import DonateScreen from './screens/DonateScreen'
import ThanksScreen from './screens/ThanksScreen'
import CreditsScreen from './screens/CreditsScreen'
import PrivacyScreen from './screens/PrivacyScreen'
import InstallPromptScreen from './screens/InstallPromptScreen'
import AccountOfferRoute from './screens/AccountOfferRoute'
import BottomNav from './components/ui/BottomNav'
import DesktopSidebar from './components/ui/DesktopSidebar'
import { useIsDesktop } from './hooks/useMediaQuery'
import { esModoEnfocado } from './lib/modoEnfocado'
import { startSession, endSession, createParticipant } from './services/analytics'
import { sincronizarConLaNube } from './services/sincronizacion'
import { useAuth } from './hooks/useAuth'
import { usePwaInstall } from './hooks/usePwaInstall'
import { esIOS, puedeInvitarAInstalar } from './lib/instalacion'
import { ES_ANDROID } from './lib/plataforma'
import { INTERVENTION_MS } from './data/questionnaires'
import { REGISTRO_ACTIVO } from './data/funciones'

export default function App() {
  const studyPhase = useGameStore((s) => s.studyPhase)
  const participantId = useGameStore((s) => s.participantId)
  const currentSessionId = useGameStore((s) => s.currentSessionId)
  const setSessionId = useGameStore((s) => s.setSessionId)
  const pretestCompletedAt = useGameStore((s) => s.pretestCompletedAt)
  const triggerPosttest = useGameStore((s) => s.triggerPosttest)
  const authUserId = useGameStore((s) => s.authUserId)
  const enrolledInStudy = useGameStore((s) => s.enrolledInStudy)
  const setParticipant = useGameStore((s) => s.setParticipant)
  const studyThanks = useGameStore((s) => s.studyThanks)
  const dismissStudyThanks = useGameStore((s) => s.dismissStudyThanks)
  const participantName = useGameStore((s) => s.participantName)
  const participantAge = useGameStore((s) => s.participantAge)
  const participantResidence = useGameStore((s) => s.participantResidence)
  const participantDistrict = useGameStore((s) => s.participantDistrict)
  const participantCountry = useGameStore((s) => s.participantCountry)
  const registrationCompletedAt = useGameStore((s) => s.registrationCompletedAt)
  const finishInstallPrompt = useGameStore((s) => s.finishInstallPrompt)

  // Modo libre: crea el participante (cohorte 'free') que ancla la telemetría de
  // la población general, con los datos del registro de entrada. Los del estudio
  // obtienen el suyo en el consentimiento (cohorte 'study'), así que se omiten.
  //
  // Espera a `registrationCompletedAt` a propósito: es lo que permite que el
  // insert lleve nombre/edad/residencia (participants solo acepta INSERT, no
  // UPDATE, desde la clave anónima). Si el insert falla, participantId sigue
  // null y este efecto lo reintenta en la siguiente carga con los mismos datos,
  // que quedaron persistidos.
  //
  // Con el registro apagado (ver data/funciones.js) no se crean participantes
  // nuevos: quien llega por primera vez aprende sin generar telemetría.
  useEffect(() => {
    if (DEMO_MODE || participantId || enrolledInStudy) return
    if (!REGISTRO_ACTIVO || !registrationCompletedAt) return
    let cancelled = false
    createParticipant(participantName, null, 'free', {
      age: participantAge,
      residence: participantResidence,
      district: participantDistrict,
      country: participantCountry,
    }).then((id) => {
      if (!cancelled && id) setParticipant(id, participantName)
    })
    return () => { cancelled = true }
  }, [
    participantId, enrolledInStudy, setParticipant, registrationCompletedAt,
    participantName, participantAge, participantResidence,
    participantDistrict, participantCountry,
  ])

  // Inicializar observador de sesión de Supabase Auth (skip in demo mode)
  const { isLoading: authLoading } = useAuth()

  // La invitación a instalar solo se muestra donde instalar es posible: Chrome
  // la ofrece por `beforeinstallprompt`, y en iOS se explica el gesto a mano.
  // En escritorio, en Firefox móvil o si la app YA está instalada no hay nada
  // que pedir, así que la fase se salta sin que la persona vea una pantalla
  // muerta. Pedir algo que no se puede hacer es peor que no pedir nada.
  const { canInstall, isInstalled } = usePwaInstall()
  useEffect(() => {
    if (studyPhase !== PHASES.INSTALL_PROMPT) return
    if (puedeInvitarAInstalar({ canInstall, isInstalled, ios: esIOS() })) return
    finishInstallPrompt()
  }, [studyPhase, canInstall, isInstalled, finishInstallPrompt])

  // Guardamos el ms de inicio para calcular duración al cerrar
  const sessionStartRef = useRef(null)
  // Ref para acceder al sessionId actualizado en el listener de beforeunload
  const sessionIdRef = useRef(currentSessionId)

  useEffect(() => {
    sessionIdRef.current = currentSessionId
  }, [currentSessionId])

  // Acá se precargaba el chunk del vocabulario generado. Ya no existe: el
  // currículo entero son 22 lecciones de datos y viaja en el bundle principal.

  // Inicia sesión cuando el participante está identificado (skip in demo)
  useEffect(() => {
    if (!participantId || DEMO_MODE) return

    let cancelled = false
    sessionStartRef.current = Date.now()

    startSession(participantId).then((sessionId) => {
      if (!cancelled && sessionId) setSessionId(sessionId)
    })

    const closeSession = () => {
      endSession(sessionIdRef.current, sessionStartRef.current)
    }

    // beforeunload: funciona en desktop
    window.addEventListener('beforeunload', closeSession)

    // visibilitychange: funciona en móvil cuando el usuario cambia de app o cierra pestaña
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') closeSession()
    }
    document.addEventListener('visibilitychange', handleVisibility)

    // pagehide: fallback para Safari iOS
    window.addEventListener('pagehide', closeSession)

    return () => {
      cancelled = true
      window.removeEventListener('beforeunload', closeSession)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('pagehide', closeSession)
      closeSession()
    }
  }, [participantId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Trigger global del postest cuando se cumplen los 10 min (wall-clock).
  // Corre aunque el usuario esté dentro de una lección.
  // No aplica en demo mode.
  useEffect(() => {
    if (DEMO_MODE) return
    if (studyPhase !== PHASES.PLAYING || !pretestCompletedAt) return

    const start = Date.parse(pretestCompletedAt)
    const check = () => {
      if (Date.now() - start >= INTERVENTION_MS) {
        triggerPosttest()
      }
    }
    check() // por si al montar ya se cumplió el tiempo (recarga de página)
    const id = setInterval(check, 1000)
    return () => clearInterval(id)
  }, [studyPhase, pretestCompletedAt, triggerPosttest])

  // Sincronizar el avance con la cuenta. Cada sincronización lee la nube,
  // mezcla y recién después sube (services/sincronizacion.js), así que puede
  // dispararse tantas veces como haga falta sin que un dispositivo pise a otro:
  //   - al cambiar de fase o de participante (hitos del protocolo);
  //   - cada 60 s mientras la app está abierta;
  //   - al volver a la app (trae lo hecho en otro dispositivo) y al salir de
  //     ella (sube lo hecho aquí antes de que el sistema la cierre);
  //   - al volver la conexión.
  // No aplica en demo mode.
  useEffect(() => {
    if (!authUserId || DEMO_MODE) return
    sincronizarConLaNube(authUserId)
  }, [authUserId, studyPhase, participantId])

  useEffect(() => {
    if (!authUserId || DEMO_MODE) return
    const sincronizar = () => sincronizarConLaNube(authUserId)
    const id = setInterval(sincronizar, 60_000)
    document.addEventListener('visibilitychange', sincronizar)
    window.addEventListener('online', sincronizar)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', sincronizar)
      window.removeEventListener('online', sincronizar)
    }
  }, [authUserId])

  // Rutas compartidas entre demo y modo de estudio
  const appRoutes = (
    <Routes>
      <Route path="/" element={<HomeScreen />} />
      <Route path="/result" element={<ResultScreen />} />
      {/* Encuesta de entrada: se interpone una vez, al salir de la primera
          lección aprobada (ver ResultScreen). */}
      <Route path="/encuesta" element={<EntrySurveyScreen />} />
      {/* La ruta de aprendizaje: los módulos del currículo v2 */}
      <Route path="/sections" element={<Navigate to="/" replace />} />
      <Route path="/curriculo/:lessonId" element={<CurriculumLessonScreen />} />
      {/* Las secciones 1–5 se jubilaron el 14-ago-2026, cuando el currículo v2
          quedó completo y validado por un hablante. Sus URLs se redirigen en vez
          de morir en un 404: pueden estar guardadas en marcadores o en la
          pantalla de inicio de un teléfono. */}
      <Route path="/section/:sectionId/lesson/:lessonId" element={<Navigate to="/" replace />} />
      <Route path="/section/:sectionId/boss" element={<Navigate to="/" replace />} />
      <Route path="/review" element={<ReviewScreen />} />
      <Route path="/profile" element={<ProfileScreen />} />
      <Route path="/logros" element={<LogrosScreen />} />
      {/* Donación: /gracias es la URL de retorno del botón alojado de PayPal */}
      <Route path="/donar" element={<DonateScreen />} />
      <Route path="/gracias" element={<ThanksScreen />} />
      {/* Atribución de las fuentes del contenido (ver src/data/credits.js) */}
      <Route path="/creditos" element={<CreditsScreen />} />
      {/* Aviso de privacidad. Quien está en el registro no llega acá: esa
          pantalla va fuera del router y muestra el mismo texto desplegable
          (ver components/PrivacyNotice.jsx). */}
      <Route path="/privacidad" element={<PrivacyScreen />} />
      {/* Oferta de cuenta al completar el primer módulo con peso real. Es ruta
          y no fase porque se interpone DENTRO de la app, igual que /encuesta. */}
      <Route path="/cuenta" element={<AccountOfferRoute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )

  // ── Routing por fase del estudio ─────────────────────────────
  const renderByPhase = () => {
    // In demo mode, skip straight to the app
    if (DEMO_MODE) {
      return (
        <BrowserRouter basename="/demo">
          <AppChrome>{appRoutes}</AppChrome>
          <DemoBanner />
          <BottomNav />
        </BrowserRouter>
      )
    }

    // Esperar a que Supabase resuelva la sesión antes de mostrar cualquier pantalla
    // (evita flash de ConsentScreen para usuarios ya autenticados)
    if (authLoading) return null

    // Registro de entrada: primera pantalla de quien abre la app por primera
    // vez en modo libre. Los del estudio no lo ven (sus datos los pide el
    // consentimiento) y quien ya tiene participante tampoco: solo se pregunta
    // una vez por dispositivo.
    const needsRegistration =
      REGISTRO_ACTIVO && !registrationCompletedAt && !participantId && !enrolledInStudy &&
      studyPhase === PHASES.FREE

    if (needsRegistration) {
      return <div className="app-shell"><RegistrationScreen /></div>
    }

    // Fases de onboarding: flujo de una sola columna (marco móvil centrado)
    const onboarding =
      studyPhase === PHASES.CONSENT ? <ConsentScreen /> :
      studyPhase === PHASES.ABOUT ? <AboutScreen /> :
      studyPhase === PHASES.PRACTICE ? <PracticeScreen /> :
      studyPhase === PHASES.PRETEST ? <PretestScreen /> :
      studyPhase === PHASES.POSTTEST ? <PosttestScreen /> :
      studyPhase === PHASES.ACCOUNT_PROMPT ? <AccountPromptScreen /> :
      studyPhase === PHASES.INSTALL_PROMPT ? <InstallPromptScreen /> :
      null

    if (onboarding) return <div className="app-shell">{onboarding}</div>

    // 'playing' o 'free' → app con router normal + chrome responsivo
    return (
      <BrowserRouter>
        {ES_ANDROID && <PuenteBotonAtras />}
        <AppChrome>{appRoutes}</AppChrome>
        <BottomNav />
      </BrowserRouter>
    )
  }

  return (
    <ErrorBoundary>
      {renderByPhase()}
      {studyThanks && <StudyThanksNotice onClose={dismissStudyThanks} />}
    </ErrorBoundary>
  )
}

/* ── Aviso: el participante ya completó el estudio ────────────────── */
function StudyThanksNotice({ onClose }) {
  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/45 p-5 backdrop-blur-sm">
      <div className="w-full max-w-[360px] rounded-2xl border border-hairline bg-white p-6 text-center shadow-[0_24px_60px_rgba(16,47,41,0.3)]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-correct to-brand-pine text-white shadow-[0_10px_22px_rgba(31,122,87,0.3)]">
          <span className="text-3xl">🌿</span>
        </div>
        <h2 className="mt-4 text-xl font-black text-ink">¡Ya completaste el estudio!</h2>
        <p className="mt-2 text-sm font-medium leading-snug text-ink-muted">
          Gracias por tu participación. Tus respuestas ya fueron registradas; no necesitas
          volver a contestar. Puedes seguir aprendiendo náhuat con total libertad.
        </p>
        <button
          onClick={onClose}
          className="btn-3d btn-3d-primary mt-5"
        >
          Seguir aprendiendo
        </button>
      </div>
    </div>
  )
}

// Pestañas que se leen desde el encabezado. El inicio no va aquí: el camino se
// ubica solo en la lección que toca.
const ABREN_ARRIBA = ['/logros', '/profile']

/* ── Le presta el router al botón "atrás" de Android ─────────────── */
function PuenteBotonAtras() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    import('./lib/botonAtras').then((m) => m.usarRouter({ ruta: pathname, navigate }))
  }, [pathname, navigate])
  return null
}

/* ── Marco responsivo: móvil (columna) vs escritorio (sidebar) ──── */
function AppChrome({ children }) {
  const location = useLocation()
  const isDesktop = useIsDesktop()
  // Modo enfocado: durante lecciones/resultado se oculta todo el chrome
  const focused = esModoEnfocado(location.pathname)

  const showSidebar = isDesktop && !focused

  // Sin esto heredan el desplazamiento del camino y se abren por la mitad. Al
  // volver atrás (POP) no se toca: el navegador devuelve a donde se estaba.
  const panelRef = useRef(null)
  const tipoDeNavegacion = useNavigationType()
  useLayoutEffect(() => {
    if (tipoDeNavegacion === 'POP' || !ABREN_ARRIBA.includes(location.pathname)) return
    ;(document.scrollingElement || document.documentElement).scrollTop = 0
    if (panelRef.current) panelRef.current.scrollTop = 0 // en computadora se desplaza el panel
  }, [location.pathname, tipoDeNavegacion])

  return (
    <div className="mx-auto flex w-full max-w-[480px] bg-surface-cream shadow-[0_0_60px_rgba(0,0,0,0.18)] lg:min-h-svh lg:max-w-[1440px] lg:shadow-[0_0_80px_rgba(0,0,0,0.4)]">
      {showSidebar && <DesktopSidebar />}
      <div
        ref={panelRef}
        className={`min-w-0 flex-1 ${
          focused ? 'lg:min-h-svh' : 'lg:h-svh lg:overflow-y-auto'
        }`}
      >
        {children}
      </div>
    </div>
  )
}

/* ── Demo Banner ───────────────────────────────────────────────── */
function DemoBanner() {
  const location = useLocation()
  if (esModoEnfocado(location.pathname)) return null

  return (
    <div className="fixed bottom-[76px] left-1/2 -translate-x-1/2 z-[200] pointer-events-none">
      <div className="px-4 py-1 bg-brand-gold text-white text-label font-extrabold uppercase tracking-[1.5px] rounded-full shadow-lg pointer-events-auto">
        MODO DEMO
      </div>
    </div>
  )
}
