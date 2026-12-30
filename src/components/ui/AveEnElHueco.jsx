import TorogozAnimado from './TorogozAnimado'

/**
 * Ocupa el espacio que sobra en un ejercicio y empuja lo que sigue hacia abajo,
 * cerca del pulgar. Si el hueco alcanza, el torogoz se posa en lo que viene
 * debajo; si no (texto largo, teléfono chico, panel de respuesta), no aparece.
 */
export default function AveEnElHueco({ gesto = 'reposo', emotion = 'greeting' }) {
  return (
    <div className="hueco-ave" aria-hidden="true">
      <div className="hueco-ave-dentro">
        <TorogozAnimado gesto={gesto} emotion={emotion} size={112} />
      </div>
    </div>
  )
}
