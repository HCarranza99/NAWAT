/**
 * fuentes.test.js
 *
 * La fuente (Outfit) se sirve desde el propio sitio, no desde Google Fonts.
 * Cargarla de Google le daba a Google la IP de cada visita sin que el aviso de
 * privacidad lo dijera, bloqueaba la primera pintura y no funcionaba sin
 * conexión. Estas pruebas cuidan que no vuelva a entrar por descuido.
 */
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const leer = (archivo) => fs.readFileSync(path.resolve(process.cwd(), archivo), 'utf8')

describe('la fuente', () => {
  it('no se carga de Google Fonts', () => {
    const html = leer('index.html')
    expect(html).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/)
  })

  it('sale de archivos woff2 del propio sitio, solo del subconjunto latin', () => {
    const css = leer('src/styles/fuentes.css')
    const archivos = [...css.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1])
    expect(archivos.length).toBeGreaterThan(0)
    expect(archivos.length).toBeLessThanOrEqual(4)
    for (const a of archivos) {
      expect(a).toMatch(/^@fontsource\/outfit\/files\/outfit-latin-\d00-normal\.woff2$/)
    }
    expect(leer('src/main.jsx')).toMatch(/import '\.\/styles\/fuentes\.css'/)
  })

  it('entra en la precarga del service worker, para verse igual sin conexión', () => {
    const config = leer('vite.config.js')
    const patron = config.match(/globPatterns:\s*\[([^\]]+)\]/)
    expect(patron).not.toBeNull()
    expect(patron[1]).toMatch(/woff2/)
  })
})
