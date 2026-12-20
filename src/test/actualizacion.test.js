/**
 * actualizacion.test.js
 *
 * La decisión de recargar es la única de este módulo con consecuencias: hacerlo
 * en el momento equivocado le borra a alguien la lección que lleva a medias.
 *
 * El resto —registrar el service worker, los temporizadores— depende de APIs
 * del navegador y se verifica desplegando, no acá.
 */
import { describe, it, expect } from 'vitest'
import { debeRecargar, INTERVALO_MS, pedirQueTomeElControl, esRobot } from '../lib/actualizacion'

const base = { hayActualizacion: true, yaRecargue: false, ruta: '/', visible: true }

describe('cuándo recargar', () => {
  it('recarga cuando hay versión nueva y el momento es seguro', () => {
    expect(debeRecargar(base)).toBe(true)
  })

  it('no recarga si no hay nada nuevo', () => {
    expect(debeRecargar({ ...base, hayActualizacion: false })).toBe(false)
  })

  it('no recarga dos veces — evita el bucle', () => {
    // `controllerchange` puede dispararse más de una vez. Sin este freno, cada
    // recarga vuelve a dispararlo y el navegador queda en un ciclo.
    expect(debeRecargar({ ...base, yaRecargue: true })).toBe(false)
  })

  it('no recarga con la pestaña en segundo plano', () => {
    expect(debeRecargar({ ...base, visible: false })).toBe(false)
  })
})

describe('nunca en medio de algo', () => {
  // Estas son las rutas donde una recarga destruye trabajo de la persona.
  const intocables = [
    '/curriculo/m0-l1',
    '/curriculo/m3-l2',
    '/result',
    '/encuesta',
    '/review',
    '/section/1/lesson/2',
  ]

  for (const ruta of intocables) {
    it(`espera si está en ${ruta}`, () => {
      expect(debeRecargar({ ...base, ruta })).toBe(false)
    })
  }

  // Y estas son seguras: son pantallas de navegación, no de trabajo.
  const seguras = ['/', '/sections', '/logros', '/profile', '/privacidad', '/creditos']

  for (const ruta of seguras) {
    it(`recarga sin problema en ${ruta}`, () => {
      expect(debeRecargar({ ...base, ruta })).toBe(true)
    })
  }
})

describe('el intervalo', () => {
  it('pregunta una vez por hora, no cada minuto', () => {
    // Preguntar más seguido gasta datos de gente que paga por megabyte, y una
    // hora es de sobra: el disparo que de verdad importa es volver al frente.
    expect(INTERVALO_MS).toBe(3600000)
  })
})

describe('versión nueva esperando', () => {
  it('le pide que tome el control', () => {
    const mensajes = []
    const registro = { waiting: { postMessage: (m) => mensajes.push(m) } }
    expect(pedirQueTomeElControl(registro)).toBe(true)
    expect(mensajes).toEqual([{ type: 'SKIP_WAITING' }])
  })

  it('no hace nada si no hay ninguna esperando', () => {
    expect(pedirQueTomeElControl({ waiting: null })).toBe(false)
    expect(pedirQueTomeElControl(undefined)).toBe(false)
  })

  it('no lanza si el mensaje falla', () => {
    const registro = { waiting: { postMessage: () => { throw new Error('x') } } }
    expect(pedirQueTomeElControl(registro)).toBe(false)
  })
})

describe('robots que no registran service workers', () => {
  // User agents reales del registro de errores (nov-dic 2026).
  it('reconoce a los de Google', () => {
    expect(esRobot('Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.107 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true)
    expect(esRobot('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36 (compatible; Google-Read-Aloud; +https://support.google.com/webmasters/answer/1061943)')).toBe(true)
  })

  it('no confunde a una persona con Chrome en Android', () => {
    expect(esRobot('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36')).toBe(false)
    expect(esRobot('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/30.0 Chrome/143.0.0.0 Mobile Safari/537.36')).toBe(false)
    expect(esRobot(undefined)).toBe(false)
  })
})
