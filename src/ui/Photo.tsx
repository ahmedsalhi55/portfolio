import { useState } from 'react'
import { profile } from '../content/profile'

const initials = profile.name
  .split(/\s+/)
  .map((w) => w[0])
  .join('')
  .slice(0, 2)
  .toUpperCase()

/** The owner's photo, or a monogram if public/me.jpg isn't there yet */
export function Photo({ className = '', size }: { className?: string; size?: number }) {
  const [failed, setFailed] = useState(!profile.photo)
  const style = size ? { width: size, height: size } : undefined
  if (failed)
    return (
      <div className={`photo photo--mono ${className}`} style={style} aria-label={profile.name}>
        <span>{initials}</span>
      </div>
    )
  return <img className={`photo ${className}`} style={style} src={profile.photo} alt={`Photo of ${profile.name}`} onError={() => setFailed(true)} />
}
