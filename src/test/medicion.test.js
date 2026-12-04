/**
 * medicion.test.js — lo que se le reporta a Vercel Web Analytics.
 *
 * Solo la ruta. El regreso del inicio de sesión trae el código o el token de
 * acceso en la query o en el hash, y eso no puede salir hacia un tercero.
 */
import { describe, it, expect } from 'vitest'
import { limpiarEvento } from '../lib/medicion'

describe('limpiarEvento', () => {
  it('quita el token del regreso del inicio de sesión', () => {
    const e = limpiarEvento({
      type: 'pageview',
      url: 'https://aprendenawat.com/profile#access_token=abc.def&refresh_token=xyz',
    })
    expect(e).toEqual({ type: 'pageview', url: 'https://aprendenawat.com/profile' })
  })

  it('quita la query', () => {
    const e = limpiarEvento({ type: 'pageview', url: 'https://aprendenawat.com/?code=123&estudio=true' })
    expect(e.url).toBe('https://aprendenawat.com/')
  })

  it('deja intactas las rutas', () => {
    const e = limpiarEvento({ type: 'pageview', url: 'https://aprendenawat.com/curriculo/m1-l2' })
    expect(e.url).toBe('https://aprendenawat.com/curriculo/m1-l2')
  })

  it('no manda lo que no entiende', () => {
    expect(limpiarEvento({ type: 'pageview', url: 'no es una url' })).toBeNull()
  })
})
