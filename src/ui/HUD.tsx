import { useState } from 'react'
import { ACHIEVEMENTS, STATION_META, STATION_ORDER, useStore, type AchievementId } from '../store'
import { profile } from '../content/profile'
import { sfx } from '../audio/sfx'

const Icon = {
  sound: (on: boolean) => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 9v6h4l5 4V5L8 9H4z" />
      {on ? (
        <>
          <path d="M16.5 8.5a5 5 0 0 1 0 7" />
          <path d="M19 6a8.5 8.5 0 0 1 0 12" />
        </>
      ) : (
        <path d="M17 9l5 6M22 9l-5 6" />
      )}
    </svg>
  ),
  moon: (night: boolean) =>
    night ? (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    ) : (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
        <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
      </svg>
    ),
  term: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2.5" y="4" width="19" height="16" rx="2" />
      <path d="M7 9l3 3-3 3M12.5 15H17" />
    </svg>
  ),
  doc: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" />
      <path d="M14 3v5h5M9 13h6M9 17h6" />
    </svg>
  ),
  trophy: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9.5 17h5" />
    </svg>
  ),
}

export function HUD() {
  const phase = useStore((s) => s.phase)
  const station = useStore((s) => s.station)
  const night = useStore((s) => s.night)
  const sound = useStore((s) => s.sound)
  const game = useStore((s) => s.game)
  const achievements = useStore((s) => s.achievements)
  const { go, next, setNight, setSound, setTerminal, setRecruiter } = useStore.getState()
  const [trophies, setTrophies] = useState(false)

  if (phase !== 'running') return null
  const idx = STATION_ORDER.indexOf(station)
  const meta = STATION_META[station]
  const total = Object.keys(ACHIEVEMENTS).length
  const got = Object.keys(achievements).length

  return (
    <div className={`hud ${game !== 'none' ? 'hud--game' : ''}`}>
      <header className="hud-top">
        <button className="brand" onClick={() => go('overview')} title="Back to overview">
          <span className="brand-chip" aria-hidden>
            <i />
          </span>
          <span className="brand-text">
            <b>{profile.shortName}.SYS</b>
            <small>
              {profile.name} · {profile.title}
            </small>
          </span>
        </button>

        <nav className="hud-tools" aria-label="Settings">
          <button className="tool" onClick={() => setSound(!sound)} aria-label={sound ? 'Mute' : 'Unmute'} title="Sound (M)">
            {Icon.sound(sound)}
          </button>
          <button className="tool" onClick={() => setNight(!night)} aria-label="Toggle night mode" title="Night mode (N)">
            {Icon.moon(night)}
          </button>
          <button className="tool" onClick={() => setTerminal(true)} aria-label="Open terminal" title="Terminal ( ` )">
            {Icon.term}
          </button>
          <button
            className="tool tool--wide"
            onClick={() => {
              setTrophies((v) => !v)
              sfx.click()
            }}
            aria-label="Achievements"
            title="Achievements"
          >
            {Icon.trophy}
            <span>
              {got}/{total}
            </span>
          </button>
          <button className="tool tool--wide tool--accent" onClick={() => setRecruiter(true)} title="Plain résumé (R)">
            {Icon.doc}
            <span>Résumé</span>
          </button>
        </nav>
      </header>

      {trophies && (
        <div className="trophies" role="dialog" aria-label="Achievements">
          <div className="trophies-head">
            <b>ACHIEVEMENTS</b>
            <span>
              {got}/{total}
            </span>
            <button onClick={() => setTrophies(false)} aria-label="Close">
              ×
            </button>
          </div>
          <ul>
            {(Object.keys(ACHIEVEMENTS) as AchievementId[]).map((id) => {
              const a = ACHIEVEMENTS[id]
              const ok = !!achievements[id]
              return (
                <li key={id} className={ok ? 'ok' : ''}>
                  <span className="trophy-led" />
                  <div>
                    <b>{ok ? a.title : '???'}</b>
                    <small>{ok ? a.desc : hintFor(id)}</small>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <footer className="hud-bottom">
        <p className="hint">
          <span className="hint-dot" /> {meta.hint}
        </p>
        <div className="stations" role="navigation" aria-label="Sections">
          <button className="arrow" onClick={() => next(-1)} aria-label="Previous section">
            ‹
          </button>
          <div className="station-name">
            <small>
              {String(idx + 1).padStart(2, '0')} / {String(STATION_ORDER.length).padStart(2, '0')} · {meta.chip}
            </small>
            <b>{meta.label}</b>
            <div className="dots">
              {STATION_ORDER.map((s) => (
                <button key={s} className={s === station ? 'on' : ''} onClick={() => go(s)} aria-label={STATION_META[s].label} title={STATION_META[s].label} />
              ))}
            </div>
          </div>
          <button className="arrow" onClick={() => next(1)} aria-label="Next section">
            ›
          </button>
        </div>
        <div className="hud-spacer" />
      </footer>
    </div>
  )
}

function hintFor(id: AchievementId) {
  const hints: Record<AchievementId, string> = {
    boot: 'Just turn it on',
    tour: 'Visit every section',
    overclock: 'That fan looks clickable…',
    stack: 'Skills section mini-game',
    bugs: 'Debug section mini-game',
    terminal: 'Developers love keyboards',
    sudo: 'Try something with root privileges',
    cmos: 'Small, round, silver, and removable',
    night: 'Some work best after dark',
    konami: '30 lives, anyone?',
    duck: 'Talk it through with a friend',
    graveyard: 'Where do side projects go to rest?',
  }
  return hints[id]
}
