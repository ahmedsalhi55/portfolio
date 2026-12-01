import { useEffect, useMemo, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { useStore } from '../store'
import { profile } from '../content/profile'
import { sfx } from '../audio/sfx'

type Line = { text: string; cls?: string; delay: number }

function buildLines(reboot: boolean): Line[] {
  const skills = Object.values(profile.skills).flat()
  const pad = (s: string, n: number) => (s + ' ' + '.'.repeat(Math.max(2, n - s.length))).slice(0, n)
  const L: Line[] = []
  let d = 0
  const add = (text: string, gap = 90, cls?: string) => {
    d += gap
    L.push({ text, cls, delay: d })
  }
  if (reboot) {
    add('CMOS checksum error — Defaults loaded', 0, 'warn')
    add('(someone pulled the battery. bold move.)', 260, 'dim')
    add('', 200)
  }
  add(`${profile.shortName}-BIOS (C) 2026 ${profile.name} Systems, Inc.`, reboot ? 160 : 0, 'bright')
  add(`BIOS Version 2.0.26 — ${profile.level} Edition`, 80)
  add('', 120)
  add(`CPU : ${profile.shortName[0]}${profile.shortName.slice(1).toLowerCase()} Core i-Generalist @ 4.20GHz  (curiosity: unlocked)`, 160)
  add('Memory Test : 16384M OK', 360)
  add('', 80)
  add('Detecting drives...', 220)
  profile.projects.forEach((p, i) => {
    const slot = ['Primary Master  ', 'Primary Slave   ', 'Secondary Master', 'Secondary Slave '][i % 4]
    add(`  ${slot} : ${pad(p.name, 26)} OK`, 170, 'ok')
  })
  add('', 80)
  add('Loading skill modules:', 200)
  for (let i = 0; i < skills.length; i += 6) add('  ' + skills.slice(i, i + 6).map((s) => `[${s}]`).join(' '), 110, 'mod')
  add('', 80)
  profile.projects
    .filter((p) => p.award)
    .forEach((p) => add(`Trophy cabinet ....................... 🥈 ${p.award} (${p.name})`, 220, 'warn'))
  add('Coffee level ......................... 87%', 220)
  add('Imposter syndrome .................... suppressed', 160)
  add('All systems nominal.', 220, 'bright')
  return L
}

export function BootScreen() {
  const phase = useStore((s) => s.phase)
  const bootKey = useStore((s) => s.bootKey)
  const boot = useStore((s) => s.boot)
  const setRecruiter = useStore((s) => s.setRecruiter)
  const { progress: assetProgress, total } = useProgress()
  const lines = useMemo(() => buildLines(bootKey > 0), [bootKey])
  const [shown, setShown] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [gone, setGone] = useState(false)
  const timers = useRef<number[]>([])
  const scroller = useRef<HTMLDivElement>(null)

  // (re)start the POST sequence
  useEffect(() => {
    if (phase !== 'boot') return
    setGone(false)
    setLeaving(false)
    setShown(0)
    timers.current.forEach(clearTimeout)
    timers.current = lines.map((l, i) => window.setTimeout(() => setShown(i + 1), l.delay + 250))
    return () => timers.current.forEach(clearTimeout)
  }, [phase, lines])

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight })
  }, [shown])

  const done = shown >= lines.length
  // three's loading manager only sees some assets; blend it with the POST sequence
  const progress = total > 0 ? Math.min(assetProgress, done ? 100 : (shown / lines.length) * 100) : done ? 100 : (shown / lines.length) * 100
  const ready = done && progress >= 100

  const start = (withSound: boolean) => {
    if (leaving) return
    // let the user skip the sequence
    if (!done) {
      timers.current.forEach(clearTimeout)
      setShown(lines.length)
    }
    sfx.setEnabled(withSound)
    sfx.beep()
    setLeaving(true)
    window.setTimeout(() => boot(withSound), 650)
    window.setTimeout(() => setGone(true), 1300)
  }

  useEffect(() => {
    if (phase !== 'boot') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') start(true)
      else if (e.key.toLowerCase() === 's') start(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (gone && phase === 'running') return null

  return (
    <div className={`boot ${leaving ? 'boot--leave' : ''}`} aria-label="Boot screen">
      <div className="boot-crt">
        <div className="boot-energy">
          <svg viewBox="0 0 120 60" width="120" height="60" aria-hidden>
            <rect x="2" y="2" width="116" height="56" rx="6" fill="none" stroke="currentColor" strokeWidth="2" />
            <text x="60" y="38" textAnchor="middle" fontFamily="JetBrains Mono" fontWeight="800" fontSize="20" fill="currentColor">
              {profile.shortName.slice(0, 6)}
            </text>
          </svg>
          <span>Powered by curiosity</span>
        </div>
        <div className="boot-lines" ref={scroller}>
          {lines.slice(0, shown).map((l, i) => (
            <div key={i} className={`boot-line ${l.cls ?? ''}`}>
              {l.text || ' '}
            </div>
          ))}
          {!done && <span className="boot-cursor">█</span>}
        </div>
        <div className="boot-foot">
          <div className="boot-progress">
            <span>LOADING ASSETS</span>
            <div className="boot-bar">
              <i style={{ width: `${Math.round(progress)}%` }} />
            </div>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className={`boot-actions ${ready ? 'is-ready' : ''}`}>
            <button className="boot-btn primary" onClick={() => start(true)}>
              <kbd>ENTER</kbd> Boot with sound
            </button>
            <button className="boot-btn" onClick={() => start(false)}>
              <kbd>S</kbd> Boot silently
            </button>
            <button
              className="boot-btn ghost"
              onClick={() => {
                setRecruiter(true)
                start(false)
              }}
            >
              In a hurry? Plain résumé →
            </button>
          </div>
          <p className="boot-tip">Tip: drag to rotate · right-drag or <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to move · click components · <kbd>`</kbd> opens a terminal</p>
        </div>
      </div>
    </div>
  )
}
