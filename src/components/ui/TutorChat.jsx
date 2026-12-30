import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Send, ShieldAlert, Sparkles, X } from 'lucide-react'

import Torogoz from './Torogoz'
import { askTutor } from '../../services/tutor'
import { MAX_CARACTERES_MENSAJE, quitarDatosPersonales } from '../../lib/datosPersonales'

/**
 * Panel de chat del tutor de IA, anclado a la lección actual.
 * Se abre desde la lección (LessonRunner). Mantiene su propio historial mientras
 * está montado; el contexto del corpus se toma de `lesson`.
 *
 * Privacidad: lo que se escribe acá sale del país (Supabase y Anthropic, en
 * EE. UU.) y el tutor se usa sin cuenta, también por menores. Por eso el panel
 * avisa que no se escriban datos personales, y los correos, teléfonos y DUI se
 * quitan ANTES de enviar: la burbuja muestra exactamente lo que se mandó. Ver
 * lib/datosPersonales.js.
 */
export default function TutorChat({ lesson, open, onClose }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef(null)
  const inputRef = useRef(null)

  // Auto-scroll al último mensaje.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  // Foco en el input al abrir.
  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  if (!open) return null

  const send = async (text) => {
    const content = quitarDatosPersonales(text.trim().slice(0, MAX_CARACTERES_MENSAJE))
    if (!content || loading) return

    const nextMessages = [...messages, { role: 'user', content }]
    setMessages(nextMessages)
    setInput('')
    setLoading(true)

    try {
      const reply = await askTutor(
        lesson,
        nextMessages.map((m) => ({ role: m.role, content: m.content })),
      )
      setMessages((prev) => [...prev, { role: 'assistant', content: reply || 'No tengo una respuesta para eso ahora.' }])
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Ups, no pude conectarme. Revisa tu internet e inténtalo de nuevo.', isError: true },
      ])
    } finally {
      setLoading(false)
    }
  }

  const suggestions = [
    '¿Cómo se pronuncia esta palabra?',
    'Explícame el significado',
    'Dame un ejemplo',
  ]

  return (
    <div className="fixed inset-0 z-[400] flex flex-col justify-end bg-black/40 backdrop-blur-sm sm:items-center sm:justify-center">
      {/* Backdrop cierra al tocar fuera */}
      <button
        className="absolute inset-0 h-full w-full cursor-default"
        onClick={onClose}
        aria-label="Cerrar tutor"
      />

      <section className="relative flex h-[80vh] w-full flex-col overflow-hidden rounded-t-3xl border border-hairline bg-surface-cream shadow-[0_-8px_40px_rgba(16,47,41,0.28)] sm:h-[560px] sm:max-w-[440px] sm:rounded-3xl">
        {/* Encabezado */}
        <header className="flex items-center gap-3 border-b border-hairline bg-white px-4 py-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-correct-pale">
            <Torogoz emotion="greeting" size={40} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-sm font-black text-ink">
              Tutor Nawat <Sparkles className="h-3.5 w-3.5 text-brand-gold" />
            </p>
            <p className="truncate text-label font-semibold text-ink-muted">
              {lesson?.title || 'Pregúntame sobre esta lección'}
            </p>
          </div>
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-edge bg-white text-ink-soft transition active:scale-95"
            onClick={onClose}
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Mensajes */}
        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.length === 0 && (
            <div className="mt-2 rounded-2xl border border-brand-mint/40 bg-pine-wash p-4 text-sm font-semibold leading-snug text-brand-forest">
              <p className="mb-1 font-black">¡Hola! Soy tu tutor. 🌿</p>
              <p className="text-[#2d4d44]">
                Puedo ayudarte con las palabras de esta lección: su significado, pronunciación y ejemplos.
                Solo explico lo que estás aprendiendo aquí.
              </p>
            </div>
          )}

          {messages.length === 0 && (
            <div
              role="note"
              className="flex gap-2 rounded-2xl border border-brand-gold/40 bg-[#fff7ee] p-3 text-xs font-semibold leading-snug text-[#5c3b17]"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#d9822b]" aria-hidden="true" />
              <p>
                No escribas tu nombre, tu dirección, tu teléfono ni datos de tu familia: no hacen
                falta para aprender. Lo que escribes se envía a Anthropic, en Estados Unidos, para
                que el tutor te responda.{' '}
                <Link to="/privacidad" className="underline" onClick={onClose}>Más detalles</Link>
              </p>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm font-medium leading-snug shadow-sm ${
                  m.role === 'user'
                    ? 'rounded-br-md bg-brand-pine text-white'
                    : m.isError
                      ? 'rounded-bl-md border border-wrong/30 bg-wrong-wash text-wrong-ink'
                      : 'rounded-bl-md border border-hairline bg-white text-ink'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-hairline bg-white px-4 py-3 shadow-sm">
                <span className="h-2 w-2 animate-bounce rounded-full bg-ink-faint [animation-delay:-0.3s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-ink-faint [animation-delay:-0.15s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-ink-faint" />
              </div>
            </div>
          )}
        </div>

        {/* Sugerencias (solo al inicio) */}
        {messages.length === 0 && !loading && (
          <div className="flex flex-wrap gap-2 px-4 pb-2">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="rounded-full border border-brand-pine/25 bg-pine-wash px-3 py-1.5 text-label font-bold text-brand-pine transition active:scale-95"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Entrada */}
        <form
          className="flex items-center gap-2 border-t border-hairline bg-white px-3 py-3"
          onSubmit={(e) => {
            e.preventDefault()
            send(input)
          }}
        >
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escribe tu pregunta (sin datos personales)…"
            maxLength={MAX_CARACTERES_MENSAJE}
            aria-label="Tu pregunta para el tutor"
            disabled={loading}
            className="min-w-0 flex-1 rounded-full border border-edge bg-surface-cream px-4 py-2.5 text-sm font-medium text-ink outline-none focus:border-brand-pine disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-pine text-white shadow-sm transition active:scale-95 disabled:opacity-40"
            aria-label="Enviar"
          >
            <Send className="h-5 w-5" />
          </button>
        </form>
      </section>
    </div>
  )
}
