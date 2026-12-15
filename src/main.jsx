import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import './styles/fuentes.css'
import './styles/tailwind.css'
import App from './App.jsx'
import { vigilarActualizaciones } from './lib/actualizacion'
import { limpiarEvento } from './lib/medicion'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    {/* Visitas en agregado, sin cookies ni identificadores (ver lib/medicion.js) */}
    <Analytics beforeSend={limpiarEvento} />
  </StrictMode>,
)

// Mantiene al día a quien tiene la app instalada. Va después del render para no
// competir con la primera pintura: no hay prisa por actualizar, la hay por que
// la app aparezca.
vigilarActualizaciones()
