import { useEffect, useRef, useState, type ReactNode } from 'react'
import { STATION_META, useStore, type StationId } from '../store'
import { profile } from '../content/profile'
import { useStack } from '../three/games/stackStore'
import { useBugs } from '../three/games/BugHunt'
import { sfx } from '../audio/sfx'
import { Photo } from './Photo'

export function Panel() {
  const phase = useStore((s) => s.phase)
  const station = useStore((s) => s.station)
  const open = useStore((s) => s.panelOpen)
  const game = useStore((s) => s.game)
  const setPanel = useStore((s) => s.setPanel)
  const body = useRef<HTMLDivElement>(null)

  useEffect(() => {
    body.current?.scrollTo({ top: 0 })
  }, [station])

  const visible = phase === 'running' && open && game === 'none' && station !== 'overview'
  const meta = STATION_META[station]

  return (
    <aside className={`panel ${visible ? 'panel--open' : ''}`} aria-hidden={!visible} aria-label={`${meta.label} section`}>
      <div className="panel-head">
        <div>
          <small>DATASHEET · {meta.chip}</small>
          <h2>{meta.label}</h2>
        </div>
        <button className="panel-x" onClick={() => setPanel(false)} aria-label="Close panel">
          ×
        </button>
      </div>
      <div className="panel-body" ref={body}>
        <PanelContent station={station} />
      </div>
    </aside>
  )
}

function PanelContent({ station }: { station: StationId }) {
  switch (station) {
    case 'about':
      return <About />
    case 'projects':
      return <Projects />
    case 'skills':
      return <Skills />
    case 'journey':
      return <Journey />
    case 'debug':
      return <Debug />
    case 'contact':
      return <Contact />
    default:
      return null
  }
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="ds-section">
      <h3>
        <span>{title}</span>
      </h3>
      {children}
    </section>
  )
}

/* ─────────── About: a component datasheet for a human ─────────── */

function PinDiagram() {
  const pins = Object.values(profile.skills).flat().slice(0, 10)
  const left = pins.slice(0, 5)
  const right = pins.slice(5, 10)
  return (
    <svg className="pins" viewBox="0 0 340 190" role="img" aria-label="Pin configuration: core skills">
      <rect x="110" y="16" width="120" height="158" rx="6" className="pins-body" />
      <circle cx="124" cy="30" r="4" className="pins-dot" />
      <text x="170" y="92" textAnchor="middle" className="pins-name">
        {profile.shortName}
      </text>
      <text x="170" y="110" textAnchor="middle" className="pins-sub">
        AS-2026
      </text>
      {left.map((p, i) => {
        const y = 36 + i * 29
        return (
          <g key={p}>
            <line x1="84" y1={y} x2="110" y2={y} className="pins-leg" />
            <text x="80" y={y + 4} textAnchor="end" className="pins-label">
              {p}
            </text>
            <text x="116" y={y + 4} className="pins-num">
              {i + 1}
            </text>
          </g>
        )
      })}
      {right.map((p, i) => {
        const y = 36 + i * 29
        return (
          <g key={p}>
            <line x1="230" y1={y} x2="256" y2={y} className="pins-leg" />
            <text x="260" y={y + 4} className="pins-label">
              {p}
            </text>
            <text x="224" y={y + 4} textAnchor="end" className="pins-num">
              {10 - i}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function About() {
  const go = useStore((s) => s.go)
  return (
    <>
      <div className="ds-hero">
        <div className="ds-hero-top">
          <figure className="die">
            <Photo />
            <figcaption>FIG. 1 — die photo</figcaption>
          </figure>
          <div>
            <div className="ds-part">
              <span>PART No.</span>
              <b>AS-2026-SWE</b>
            </div>
            <h1>{profile.name}</h1>
            <p className="ds-title">
              {profile.title} · {profile.level}
              {profile.location ? ` · ${profile.location}` : ''}
            </p>
          </div>
        </div>
        <p className="ds-tagline">{profile.tagline}</p>
        {profile.projects
          .filter((x) => x.award)
          .map((x) => (
            <p key={x.id} className="award-chip">
              <span>🥈</span> {x.award} — {x.name}
            </p>
          ))}
      </div>
      <Section title="1. General description">
        {profile.bio.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </Section>
      <Section title="2. Features">
        <ul className="ds-list">
          {profile.features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </Section>
      <Section title="3. Pin configuration">
        <PinDiagram />
      </Section>
      <Section title="4. Absolute maximum ratings">
        <table className="ds-table">
          <thead>
            <tr>
              <th>Parameter</th>
              <th>Value</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {profile.ratings.map((r) => (
              <tr key={r.param}>
                <td>{r.param}</td>
                <td>
                  <b>{r.value}</b>
                </td>
                <td>{r.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
      <div className="ds-actions">
        <button className="btn primary" onClick={() => go('projects')}>
          See projects →
        </button>
        {profile.contact.cv && (
          <a className="btn" href={profile.contact.cv} target="_blank" rel="noreferrer">
            Download CV
          </a>
        )}
      </div>
      <p className="ds-foot">Psst — the CPU fan is clickable. Try overclocking.</p>
    </>
  )
}

/* ─────────── Projects ─────────── */

function Projects() {
  const selected = useStore((s) => s.selectedProject)
  const select = useStore((s) => s.selectProject)
  const p = profile.projects.find((x) => x.id === selected)

  if (!p)
    return (
      <>
        <p className="ds-lead">Each expansion card on the board is a project. Click a card — or pick one here.</p>
        <ul className="proj-list">
          {profile.projects.map((x, i) => (
            <li key={x.id}>
              <button
                onClick={() => {
                  select(x.id)
                  sfx.click()
                }}
              >
                <span className="proj-swatch" style={{ background: x.color }} />
                <span className="proj-main">
                  <small>
                    PCIE_{i + 1} · {x.year}
                    {x.featured ? ' · ★ FEATURED' : ''}
                  </small>
                  <b>{x.name}</b>
                  <em>{x.tagline}</em>
                  {x.award && <span className="award-mini">🥈 {x.award}</span>}
                </span>
                <span className="proj-go">→</span>
              </button>
            </li>
          ))}
        </ul>
      </>
    )

  return (
    <div className="proj-detail">
      <button className="back" onClick={() => select(null)}>
        ← All projects
      </button>
      <div className="proj-banner" style={{ ['--c' as string]: p.color }}>
        <small>
          {p.year}
          {p.featured ? ' · ★ FEATURED' : ''}
        </small>
        <h1>{p.name}</h1>
        <p>{p.tagline}</p>
      </div>
      {p.award && (
        <p className="award-chip">
          <span>🥈</span> {p.award}
        </p>
      )}
      <p className="status-line">
        <span className="status-dot" /> STATUS: {p.status}
      </p>
      <Section title="Overview">
        <p>{p.description}</p>
      </Section>
      <Section title="Highlights">
        <ul className="ds-list">
          {p.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      </Section>
      <Section title="Stack">
        <div className="tags">
          {p.stack.map((s) => (
            <span key={s} className="tag">
              {s}
            </span>
          ))}
        </div>
      </Section>
      <div className="ds-actions">
        {p.links.map((l) => (
          <a key={l.href + l.label} className="btn primary" href={l.href} target="_blank" rel="noreferrer">
            {l.label} ↗
          </a>
        ))}
      </div>
    </div>
  )
}

/* ─────────── Skills + Stack Overflow ─────────── */

function Skills() {
  const setGame = useStore((s) => s.setGame)
  const best = useStore((s) => s.best.stack)
  const start = useStack((s) => s.start)
  return (
    <>
      <div className="game-card">
        <div>
          <small>MINI-GAME</small>
          <b>Stack Overflow</b>
          <p>Every block is a skill. Drop it on the stack — overhang gets sliced off. Perfect drops grow it back.</p>
          <p className="muted">
            Click / tap / <kbd>Space</kbd> to drop · best depth: <b>{best}</b>
          </p>
        </div>
        <button
          className="btn primary"
          onClick={() => {
            setGame('stack')
            start()
          }}
        >
          ▶ Play
        </button>
      </div>
      {Object.entries(profile.skills).map(([group, items]) => (
        <Section key={group} title={group}>
          <div className="tags">
            {items.map((s) => (
              <span key={s} className="tag">
                {s}
              </span>
            ))}
          </div>
        </Section>
      ))}
    </>
  )
}

/* ─────────── Journey as git log ─────────── */

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7)
}

function Journey() {
  const sel = useStore((s) => s.selectedJourney)
  const select = useStore((s) => s.selectJourney)
  return (
    <>
      <p className="ds-lead">
        <code>$ git log --graph --oneline {profile.handle}/life</code>
      </p>
      <ol className="gitlog">
        {profile.journey.map((j, i) => (
          <li key={i} className={sel === i ? 'on' : ''}>
            <button
              onClick={() => {
                select(sel === i ? null : i)
                sfx.click()
              }}
            >
              <span className="git-node" />
              <span className="git-main">
                <span className="git-line1">
                  <code className="git-hash">{hash(j.title + j.date)}</code>
                  {i === 0 && <span className="git-ref">HEAD → main</span>}
                  <span className={`git-kind k-${j.kind}`}>{j.kind}:</span>
                </span>
                <b>{j.title}</b>
                <small>
                  {j.date} · {j.place}
                </small>
                {sel === i && <p>{j.description}</p>}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="ds-foot">Each RAM stick on the board stores one chapter — click them.</p>
    </>
  )
}

/* ─────────── Debug + Bug Hunt ─────────── */

function Debug() {
  const setGame = useStore((s) => s.setGame)
  const best = useStore((s) => s.best.bugs)
  const start = useBugs((s) => s.start)
  return (
    <>
      <div className="incident">
        <small>INCIDENT #418 · SEV-2</small>
        <b>Bugs detected in production</b>
        <p>They crawl in from the edges of the board and head straight for the CPU. Every one that gets in raises the load. Hit 100% and the kernel panics.</p>
      </div>
      <div className="game-card">
        <div>
          <small>MINI-GAME · 30 s</small>
          <b>Bug Hunt</b>
          <p className="muted">
            Click / tap bugs to squash them · best: <b>{best}</b> fixed
          </p>
        </div>
        <button
          className="btn primary"
          onClick={() => {
            setGame('bugs')
            start()
          }}
        >
          ▶ Start session
        </button>
      </div>
      <Section title="How I actually debug">
        <ul className="ds-list">
          <li>Reproduce first, guess later</li>
          <li>Read the logs (I built a tool for that — see Docker Log Analyzer)</li>
          <li>Bisect: commits, inputs, assumptions</li>
          <li>Explain it to the rubber duck on the board</li>
          <li>Write the test that would have caught it</li>
        </ul>
      </Section>
    </>
  )
}

/* ─────────── Contact ─────────── */

function Contact() {
  const pingTick = useStore((s) => s.pingTick)
  const ping = useStore((s) => s.ping)
  const [log, setLog] = useState<string[]>([])
  const [name, setName] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (!pingTick) return
    const ms = (8 + Math.random() * 14).toFixed(1)
    setLog((l) => [...l.slice(-3), `64 bytes from ${profile.handle}: icmp_seq=${pingTick} ttl=64 time=${ms} ms`])
  }, [pingTick])

  const c = profile.contact
  const mailto = `mailto:${c.email}?subject=${encodeURIComponent(`Hello from ${name || 'your portfolio'}`)}&body=${encodeURIComponent(msg)}`

  return (
    <>
      <p className="ds-lead">Open to junior roles, internships and interesting side projects. The fastest way to reach me:</p>
      <div className="term-mini" onClick={ping}>
        <div>
          <span className="prompt">$</span> ping {profile.handle}
        </div>
        {log.length === 0 && <div className="muted">click here (or the antenna) to send a packet…</div>}
        {log.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
      <ul className="links">
        <li>
          <a href={`mailto:${c.email}`}>
            <span>EMAIL</span>
            <b>{c.email}</b>
          </a>
        </li>
        <li>
          <a href={c.github} target="_blank" rel="noreferrer">
            <span>GITHUB</span>
            <b>{c.github.replace(/^https?:\/\/(www\.)?/, '')}</b>
          </a>
        </li>
        <li>
          <a href={c.linkedin} target="_blank" rel="noreferrer">
            <span>LINKEDIN</span>
            <b>{c.linkedin.replace(/^https?:\/\/(www\.)?/, '')}</b>
          </a>
        </li>
        {c.cv && (
          <li>
            <a href={c.cv} target="_blank" rel="noreferrer">
              <span>CV</span>
              <b>Download PDF</b>
            </a>
          </li>
        )}
      </ul>
      <Section title="Send a packet">
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault()
            window.location.href = mailto
          }}
        >
          <label>
            <span>From</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name / company" />
          </label>
          <label>
            <span>Payload</span>
            <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={4} placeholder={`Hi ${profile.name.split(' ')[0]}, we're hiring…`} />
          </label>
          <button className="btn primary" type="submit">
            Transmit ↗
          </button>
        </form>
      </Section>
    </>
  )
}
