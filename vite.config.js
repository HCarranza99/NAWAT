/// <reference types="vitest" />
import { defineConfig } from 'vite'
import { execSync } from 'node:child_process'
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * Qué build es esta. Viaja en cada fila de `error_log` para poder responder
 * "¿esto empezó con el último deploy?" — que es la primera pregunta cuando algo
 * se rompe y la que sin este dato no se puede contestar.
 *
 * En Vercel viene dado; en local se saca de git. Si las dos fallan, 'desconocida'
 * es preferible a romper el build por un dato de diagnóstico.
 */
function versionDeLaApp() {
  const deVercel = process.env.VERCEL_GIT_COMMIT_SHA
  if (deVercel) return deVercel.slice(0, 7)
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return 'desconocida'
  }
}

/**
 * Sin `viewport-fit=cover`, Android deja la app debajo de la barra de estado y
 * encima de la de gestos. Las pantallas no reservan ese espacio por su cuenta.
 */
function paraAndroid() {
  return {
    name: 'html-android',
    transformIndexHtml: (html) => html.replace(', viewport-fit=cover', ''),
  }
}

/** El sitio web nunca usa lo de Android: que nadie lo descargue ahí. */
function sinAndroid() {
  return {
    name: 'sin-android',
    apply: 'build',
    load: (id) => (/\/lib\/(vozAndroid|botonAtras)\.js$/.test(id) ? 'export {}' : null),
  }
}

export default defineConfig(({ mode }) => ({
  define: {
    __APP_VERSION__: JSON.stringify(versionDeLaApp()),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    // La app de Android trae los archivos adentro y no usa service worker.
    ...(mode === 'android' ? [paraAndroid()] : [sinAndroid(), VitePWA({
      registerType: 'autoUpdate',
      // El registro lo hace src/lib/actualizacion.js, NO el script que inyecta
      // el plugin. Aquel solo preguntaba por una versión nueva al cargar el
      // documento, y una PWA instalada casi nunca carga el documento de cero:
      // se quedaba con el build viejo indefinidamente. Ver ese archivo.
      injectRegister: false,
      devOptions: {
        enabled: true,
      },
      includeAssets: ['icon.svg', 'favicon.svg', 'favicon.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-192.png', 'icon-maskable-512.png'],
      manifest: {
        name: 'Aprende Nawat',
        short_name: 'Aprende Nawat',
        description: 'Aprende náhuat, el idioma ancestral de El Salvador',
        theme_color: '#2D6A4F',
        background_color: '#FFF8F0',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        lang: 'es',
        categories: ['education', 'language'],
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icon-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Que la versión nueva tome el control en cuanto termina de instalarse.
        // El plugin solo los pone solo con `injectRegister: 'auto'`; con
        // `injectRegister: false` (arriba) hay que pedirlos a mano. Sin ellos,
        // el sw.js nuevo se queda "en espera" hasta que se cierren TODAS las
        // ventanas de la versión vieja —en una PWA instalada en Android eso
        // puede ser nunca— y `controllerchange` no se dispara. Así pasó del
        // 19-ago al 19-dic-2026: teléfonos con builds de agosto y noviembre.
        // scripts/verificar-sw.mjs rompe el build si estos dos faltan.
        skipWaiting: true,
        clientsClaim: true,
        // woff2: la fuente se sirve desde el sitio (src/styles/fuentes.css) y
        // tiene que estar en la precarga para que la app se vea igual sin conexión.
        globPatterns: ['**/*.{js,css,html,svg,ico,png,webp,woff2}'],
        // Sin esto, las precachés de builds anteriores se acumulan en el
        // teléfono de la gente para siempre.
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api/],
      },
    })]),
  ],
  server: {
    // Respeta el puerto asignado por el entorno (p. ej. preview/autoPort);
    // si no hay, usa el 5173 por defecto de Vite.
    port: Number(process.env.PORT) || 5173,
  },
  build: {
    outDir: mode === 'android' ? 'dist-android' : 'dist',
    rollupOptions: {
      output: {
        // Separa las dependencias en chunks propios para que las actualizaciones
        // de código de la app no invaliden la caché del vendor (sostenibilidad).
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('@supabase')) return 'supabase'
          if (id.includes('/motion/') || id.includes('framer-motion')) return 'motion'
          return 'vendor'
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: true,
    include: ['src/test/**/*.{test,spec}.{js,jsx,ts,tsx}'],
  },
}))
