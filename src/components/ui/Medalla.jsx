import { useId } from 'react'
import { Lock } from 'lucide-react'

/**
 * Medalla de trofeo: cinta, aro metálico, disco y el ícono del logro. Bloqueada
 * se ve gris con candado, para que la colección se vea como algo que llenar.
 */
const METALES = {
  pine: { aro: ['#7fd3ad', '#1f7a57'], disco: ['#e9f8f0', '#bfe8d2'], tinta: '#155c41', cinta: ['#2fae7e', '#1f7a57'] },
  gold: { aro: ['#ffe3a8', '#c47330'], disco: ['#fff8e6', '#ffe1ad'], tinta: '#8a4b12', cinta: ['#f4a261', '#c47330'] },
  ember: { aro: ['#ffc58f', '#c25a12'], disco: ['#fff3e6', '#ffd6b0'], tinta: '#8a3b0a', cinta: ['#e8743a', '#b4501a'] },
  sky: { aro: ['#a9d4ff', '#2f6fb2'], disco: ['#eef6ff', '#cfe4fb'], tinta: '#1f4f86', cinta: ['#4a8fd6', '#2f6fb2'] },
  violet: { aro: ['#dcc0f5', '#8d4ac3'], disco: ['#f8f1ff', '#e6d4f8'], tinta: '#5e2a8c', cinta: ['#a56ad6', '#7a3bb0'] },
  locked: { aro: ['#e6e3da', '#b9b5aa'], disco: ['#f4f3ee', '#e8e6df'], tinta: '#9aa39c', cinta: ['#d8ddd5', '#c2c7bf'] },
}

export default function Medalla({ icon: Icon, metal = 'gold', unlocked = true, size = 64, className = '' }) {
  const m = METALES[unlocked ? metal : 'locked']
  const id = `med${useId().replace(/:/g, '')}`
  const Glyph = unlocked ? Icon : Lock
  return (
    <span className={`relative inline-block shrink-0 ${className}`} style={{ width: size, height: size * 1.12 }} aria-hidden="true">
      <svg viewBox="0 0 64 72" width={size} height={size * 1.12} className="absolute inset-0">
        <defs>
          <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={m.aro[0]} />
            <stop offset="1" stopColor={m.aro[1]} />
          </linearGradient>
          <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={m.disco[0]} />
            <stop offset="1" stopColor={m.disco[1]} />
          </linearGradient>
        </defs>
        {/* cinta */}
        <path d="M18 44 L10 70 L20 64 L26 71 L32 48 Z" fill={m.cinta[1]} />
        <path d="M46 44 L54 70 L44 64 L38 71 L32 48 Z" fill={m.cinta[0]} />
        {/* canto, aro y disco */}
        <circle cx="32" cy="32" r="29" fill={m.aro[1]} />
        <circle cx="32" cy="30" r="29" fill={`url(#${id}a)`} />
        <circle cx="32" cy="30" r="22" fill={`url(#${id}d)`} />
        {/* brillo */}
        <path d="M14 22 A20 20 0 0 1 30 10" stroke="#fff" strokeOpacity="0.7" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      </svg>
      <span className="absolute inset-x-0 flex items-center justify-center" style={{ top: size * 0.47 - size * 0.18, height: size * 0.36 }}>
        <Glyph style={{ width: size * 0.34, height: size * 0.34, color: m.tinta }} strokeWidth={2.6} />
      </span>
    </span>
  )
}
