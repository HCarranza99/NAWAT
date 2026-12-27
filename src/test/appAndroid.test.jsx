import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'

const tts = vi.hoisted(() => ({
  isLanguageSupported: vi.fn(), speak: vi.fn(), stop: vi.fn(() => Promise.resolve()),
}))
vi.mock('@capacitor-community/text-to-speech', () => ({ TextToSpeech: tts }))
vi.mock('@capacitor/app', () => ({ App: { addListener: vi.fn(), minimizeApp: vi.fn() } }))
vi.mock('../lib/plataforma', () => ({ ES_ANDROID: true }))

import { queHacerAlVolver } from '../lib/botonAtras'
import { DONATION_ENABLED } from '../data/donation'

describe('Botón "atrás" de Android', () => {
  const volver = (ruta, mas = {}) => queHacerAlVolver({ ruta, hayAviso: false, hayAnterior: true, ...mas })

  it('en el inicio, o antes de que haya pantallas, minimiza la app', () => {
    expect(volver('/')).toBe('minimizar')
    expect(volver(undefined)).toBe('minimizar')
  })
  it('de una lección, su resultado o una pestaña vuelve al inicio', () => {
    for (const ruta of ['/curriculo/m0-l1', '/result', '/logros', '/profile']) expect(volver(ruta)).toBe('inicio')
  })
  it('de una pantalla secundaria vuelve a la anterior, si la hay', () => {
    expect(volver('/creditos')).toBe('anterior')
    expect(volver('/creditos', { hayAnterior: false })).toBe('inicio')
  })
  it('con un aviso abierto, primero lo cierra', () => {
    expect(volver('/profile', { hayAviso: true })).toBe('cerrar')
  })
})

describe('Voz del teléfono', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    tts.isLanguageSupported.mockImplementation(async ({ lang }) => ({ supported: lang === 'es-US' }))
  })
  const montar = async (texto) => {
    const { useTextToSpeech } = await import('../hooks/useTextToSpeech')
    return renderHook(() => useTextToSpeech(texto))
  }

  it('habla en el español que tenga el teléfono, con la pronunciación náhuat', async () => {
    tts.speak.mockResolvedValue()
    const { result } = await montar('Kwawit')
    await act(async () => { await result.current.speak() })
    await waitFor(() => expect(tts.speak).toHaveBeenCalledWith({ text: 'kuauit', lang: 'es-US', rate: 0.78, pitch: 1 }))
    await waitFor(() => expect(result.current.isSpeaking).toBe(false))
  })

  it('si otra frase la interrumpe, deja de marcarse como hablando', async () => {
    tts.speak.mockReturnValue(new Promise(() => {}))
    const una = await montar('Kal')
    const otra = await montar('At')
    await act(async () => { await una.result.current.speak() })
    expect(una.result.current.isSpeaking).toBe(true)
    await act(async () => { await otra.result.current.speak() })
    expect(una.result.current.isSpeaking).toBe(false)
    expect(otra.result.current.isSpeaking).toBe(true)
  })

  it('sin voz en español, avisa que no hay audio', async () => {
    tts.isLanguageSupported.mockResolvedValue({ supported: false })
    const { result } = await montar('Kal')
    await waitFor(() => expect(result.current.isSupported).toBe(false))
  })
})

it('la app de Android no ofrece donar por PayPal', () => {
  expect(DONATION_ENABLED).toBe(false)
})
