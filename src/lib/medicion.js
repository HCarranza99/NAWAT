/**
 * medicion.js
 *
 * Medición del uso en agregado, sin datos personales: Vercel Web Analytics
 * (montado en main.jsx). Reemplaza a la telemetría por persona, que se apagó en
 * el código el 4-dic-2026 y en producción el 14-dic-2026 (ver TELEMETRIA_ACTIVA
 * en data/funciones.js).
 *
 * Vercel no usa cookies ni guarda un identificador que siga a la persona de un
 * día a otro: cuenta visitas por página, de dónde llegan, país y tipo de
 * dispositivo. Lo que sí ve, como todo servidor, es la IP de la petición; está
 * declarado en el aviso de privacidad.
 *
 * Lo único que hace este archivo es que la URL que se reporta sea solo la ruta.
 * La query y el hash pueden traer cosas que no deben salir: el regreso del
 * inicio de sesión de Supabase trae el código o el token de acceso, y una URL
 * compartida puede traer cualquier parámetro.
 */

/**
 * `beforeSend` de Vercel Analytics: deja solo origen + ruta.
 * @param {{ type: string, url: string }} evento
 * @returns {{ type: string, url: string } | null}
 */
export function limpiarEvento(evento) {
  try {
    const url = new URL(evento.url)
    return { ...evento, url: `${url.origin}${url.pathname}` }
  } catch {
    // Una URL que no se entiende no se manda: mejor perder una visita que
    // mandar algo que no se revisó.
    return null
  }
}
