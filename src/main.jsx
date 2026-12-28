import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import './styles/fuentes.css'
import './styles/tailwind.css'
import App from './App.jsx'
import { vigilarActualizaciones } from './lib/actualizacion'
import { limpiarEvento } from './lib/medicion'

const portal = /^\/(especialistas|administracion)\/?$/.test(location.pathname)
// eslint-disable-next-line react-refresh/only-export-components
const Portal = lazy(() => import('./portal/Portal.jsx'))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {portal ? <Suspense fallback={<p>Cargando espacio privado…</p>}><Portal /></Suspense> : <App />}
    {/* Visitas en agregado, sin cookies ni identificadores (ver lib/medicion.js) */}
    {!portal && <Analytics beforeSend={limpiarEvento} />}
  </StrictMode>,
)

// Mantiene al día a quien tiene la app instalada. Va después del render para no
// competir con la primera pintura: no hay prisa por actualizar, la hay por que
// la app aparezca.
vigilarActualizaciones()
