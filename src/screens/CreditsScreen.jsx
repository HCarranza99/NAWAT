import { useNavigate } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, BookOpen, ExternalLink, Library, Sprout } from 'lucide-react'

import Torogoz from '../components/ui/Torogoz'
import TorogozBadge from '../components/ui/TorogozBadge'
import {
  COMMUNITY_NOTE,
  DICTIONARY_URL,
  PRIMARY_SOURCE,
  SECONDARY_SOURCES,
  VALIDATION,
} from '../data/credits'

/**
 * Pantalla de fuentes y créditos.
 *
 * Reconoce de dónde viene el contenido. NO afirma que el uso esté autorizado
 * (ver la nota en src/data/credits.js): solo atribuye la obra a sus autores.
 */
export default function CreditsScreen() {
  const navigate = useNavigate()
  const { title, subtitle, authors, year, isbn, blurb, dedication } = PRIMARY_SOURCE

  return (
    <div className="screen bg-surface-cream pb-28 lg:pb-12">
      {/* ── Cabecera móvil ── */}
      <header className="brand-header px-5 pb-16 pt-5 lg:hidden">
        <button
          onClick={() => navigate(-1)}
          className="relative z-10 flex items-center gap-1.5 text-label font-extrabold uppercase tracking-[0.14em] text-white/70"
          aria-label="Volver"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver
        </button>

        <div className="relative z-10 mt-4 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-label font-bold uppercase tracking-[0.18em] text-brand-mint">
              <Library className="h-3.5 w-3.5" />
              Fuentes y créditos
            </p>
            <h1 className="mt-1.5 text-3xl font-black leading-[1.05] tracking-tight">
              De dónde viene <span className="text-brand-mint">este náhuat</span>
            </h1>
          </div>
          <div className="-mb-16 shrink-0 drop-shadow-[0_12px_22px_rgba(0,0,0,0.3)]">
            <Torogoz emotion="reading" size={104} />
          </div>
        </div>
      </header>

      <main className="space-y-4 px-5 pt-5 lg:mx-auto lg:max-w-[720px] lg:px-8 lg:pt-9">
        {/* Cabecera de escritorio */}
        <div className="hidden lg:mb-2 lg:flex lg:items-center lg:gap-4">
          <TorogozBadge size={56} />
          <div>
            <p className="text-label font-black uppercase tracking-[0.2em] text-ink-muted">
              Fuentes y créditos
            </p>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-ink">
              De dónde viene este náhuat
            </h1>
          </div>
        </div>

        <p className="text-base font-medium leading-relaxed text-ink-soft">
          Aprende Nawat no documentó la lengua: la aprende de quienes sí lo hicieron.
          Todo el vocabulario que enseña proviene del trabajo de otras personas, y
          corresponde nombrarlas.
        </p>

        {/* ── Fuente principal ── */}
        <section className="surface-card overflow-hidden p-0">
          <div className="flex items-center gap-3 border-b border-hairline bg-correct-wash px-4 py-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-pine-light to-brand-pine text-white shadow-[0_6px_16px_rgba(31,122,87,0.28)]">
              <BookOpen className="h-5 w-5" />
            </span>
            <p className="text-2xs font-black uppercase tracking-[0.16em] text-brand-pine">
              Fuente principal del vocabulario
            </p>
          </div>

          <div className="space-y-3 p-4">
            <div>
              <h2 className="text-xl font-black leading-tight tracking-tight text-ink">
                {title}
              </h2>
              <p className="mt-0.5 text-sm font-semibold text-ink-muted">{subtitle}</p>
            </div>

            <ul className="space-y-1">
              {authors.map((name) => (
                <li key={name} className="text-sm font-black text-brand-pine">
                  {name}
                </li>
              ))}
            </ul>

            <p className="text-sm font-medium leading-relaxed text-ink-soft">{blurb}</p>

            <p className="border-l-2 border-correct/40 pl-3 text-sm font-medium italic leading-snug text-ink-muted">
              {dedication}
            </p>

            <dl className="flex flex-wrap gap-x-5 gap-y-1.5 border-t border-hairline pt-3 text-xs">
              <div className="flex gap-1.5">
                <dt className="font-bold text-ink-muted">Año:</dt>
                <dd className="font-black tabular-nums text-ink">{year}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="font-bold text-ink-muted">ISBN:</dt>
                <dd className="font-black tabular-nums text-ink">{isbn}</dd>
              </div>
            </dl>

            {DICTIONARY_URL ? (
              <a
                href={DICTIONARY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-brand-pine/25 bg-pine-wash px-4 py-3 text-sm font-black text-brand-pine transition hover:bg-[#e2f4ea] active:scale-[0.99]"
              >
                <ExternalLink className="h-4 w-4" />
                Conseguir el diccionario
              </a>
            ) : (
              <p className="mt-1 rounded-2xl border border-hairline bg-surface-cream px-4 py-3 text-xs font-semibold leading-snug text-ink-muted">
                Buscá la obra por su ISBN para conseguir el diccionario completo. Vale
                mucho más que lo que esta aplicación alcanza a enseñar.
              </p>
            )}
          </div>
        </section>

        {/* ── Revisión por hablante ──
            Va DESPUÉS de la fuente principal y ANTES de las otras obras: es lo
            que separa a esta app de una que solo copió un diccionario. El texto
            dice también lo que falta, para no dar a entender que se revisó
            palabra por palabra. */}
        <section className="surface-card overflow-hidden p-0">
          <div className="flex items-center gap-3 border-b border-hairline bg-correct-wash px-4 py-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-pine-light to-brand-pine text-white shadow-[0_6px_16px_rgba(31,122,87,0.28)]">
              <BadgeCheck className="h-5 w-5" />
            </span>
            <p className="text-2xs font-black uppercase tracking-[0.16em] text-brand-pine">
              Revisión del contenido
            </p>
          </div>

          <div className="space-y-3 p-4">
            <div>
              <h2 className="text-xl font-black leading-tight tracking-tight text-ink">
                {VALIDATION.name}
              </h2>
              <p className="mt-0.5 text-sm font-semibold text-ink-muted">{VALIDATION.role}</p>
            </div>

            <p className="text-sm font-medium leading-relaxed text-ink-soft">
              {VALIDATION.what}
            </p>

            <p className="border-l-2 border-correct/40 pl-3 text-sm font-medium leading-snug text-ink-muted">
              {VALIDATION.pendiente}
            </p>

            <dl className="flex flex-wrap gap-x-5 gap-y-1.5 border-t border-hairline pt-3 text-xs">
              <div className="flex gap-1.5">
                <dt className="font-bold text-ink-muted">Revisado el:</dt>
                <dd className="font-black text-ink">{VALIDATION.date}</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* ── Otras fuentes ── */}
        <section className="surface-card p-4">
          <h2 className="text-sm font-black uppercase tracking-[0.12em] text-ink">
            Otras obras consultadas
          </h2>
          <ul className="mt-3 space-y-3">
            {SECONDARY_SOURCES.map((source) => (
              <li key={source.title} className="border-l-2 border-hairline pl-3">
                <p className="text-sm font-black leading-tight text-ink">
                  {source.title}
                </p>
                <p className="mt-0.5 text-xs font-bold text-brand-pine">{source.author}</p>
                <p className="mt-1 text-xs font-medium leading-snug text-ink-muted">
                  {source.note}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Comunidad hablante ── */}
        <section className="rounded-2xl border border-correct/30 bg-correct-wash p-4">
          <p className="flex items-center gap-2 text-2xs font-black uppercase tracking-[0.16em] text-brand-pine">
            <Sprout className="h-3.5 w-3.5" />
            A quienes la sostuvieron
          </p>
          <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#25443a]">
            {COMMUNITY_NOTE}
          </p>
        </section>

        <button className="btn-3d btn-3d-soft text-sm" onClick={() => navigate(-1)}>
          Volver
        </button>
      </main>
    </div>
  )
}
