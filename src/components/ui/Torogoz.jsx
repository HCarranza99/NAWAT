import { MASCOT_IMAGES } from './torogozPoses'

const ANIMATION_BY_EMOTION = {
  achievement: 'torogoz-achievement',
  celebrate: 'torogoz-celebrate',
  celebrating: 'torogoz-celebrate',
  confused: 'torogoz-surprised',
  explaining: 'torogoz-explaining',
  greeting: 'torogoz-greeting',
  happy: 'torogoz-happy',
  logo: 'torogoz-logo',
  proud: 'torogoz-proud',
  reading: 'torogoz-reading',
  sad: 'torogoz-sad',
  surprised: 'torogoz-surprised',
  thinking: 'torogoz-thinking',
  tired: 'torogoz-tired',
}

export default function Torogoz({ emotion = 'idle', size = 160, className = '', eager = false }) {
  const imageSrc = MASCOT_IMAGES[emotion] || MASCOT_IMAGES.idle
  const animationClass = ANIMATION_BY_EMOTION[emotion] || 'torogoz-idle'

  return (
    <img
      src={imageSrc}
      alt="Torogoz, mascota de NAWAT"
      width={size}
      height={size}
      style={{
        display: 'block',
        height: 'auto',
        objectFit: 'contain',
        transformOrigin: 'center bottom',
      }}
      className={`torogoz ${animationClass} ${className}`.trim()}
      aria-hidden="true"
      decoding="async"
      loading={eager ? 'eager' : 'lazy'}
    />
  )
}
