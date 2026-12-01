import { useEffect } from 'react'
import { useStore } from '../store'
import { profile } from '../content/profile'
import { Photo } from './Photo'

/** Plain, fast, printable résumé — for recruiters in a hurry and for no-WebGL browsers */
export function Recruiter() {
  const open = useStore((s) => s.recruiterOpen)
  const setRecruiter = useStore((s) => s.setRecruiter)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setRecruiter(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setRecruiter])

  if (!open) return null
  const c = profile.contact
  return (
    <div className="cv-wrap" role="dialog" aria-label="Résumé">
      <article className="cv">
        <div className="cv-bar no-print">
          <span>RÉSUMÉ · plain mode</span>
          <div>
            <button className="btn small" onClick={() => window.print()}>
              Print / PDF
            </button>
            <button className="btn small primary" onClick={() => setRecruiter(false)}>
              ← Back to 3D
            </button>
          </div>
        </div>
        <header className="cv-head">
          <div className="cv-head-main">
            <Photo />
            <div>
              <h1>{profile.name}</h1>
              <p>
                {profile.title} · {profile.level}
                {profile.location ? ` · ${profile.location}` : ''}
              </p>
            </div>
          </div>
          <ul>
            <li>
              <a href={`mailto:${c.email}`}>{c.email}</a>
            </li>
            <li>
              <a href={c.github} target="_blank" rel="noreferrer">
                {c.github.replace(/^https?:\/\/(www\.)?/, '')}
              </a>
            </li>
            <li>
              <a href={c.linkedin} target="_blank" rel="noreferrer">
                {c.linkedin.replace(/^https?:\/\/(www\.)?/, '')}
              </a>
            </li>
            {c.cv && (
              <li>
                <a href={c.cv} target="_blank" rel="noreferrer">
                  Download CV (PDF)
                </a>
              </li>
            )}
          </ul>
        </header>
        <section>
          <h2>Summary</h2>
          {profile.bio.map((b, i) => (
            <p key={i}>{b}</p>
          ))}
        </section>
        <section>
          <h2>Skills</h2>
          <dl className="cv-skills">
            {Object.entries(profile.skills).map(([g, items]) => (
              <div key={g}>
                <dt>{g}</dt>
                <dd>{items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h2>Projects</h2>
          {profile.projects.map((p) => (
            <div key={p.id} className="cv-item">
              <div className="cv-item-head">
                <b>{p.name}</b>
                <span>{p.year}</span>
              </div>
              {p.award && <p className="cv-award">🥈 {p.award}</p>}
              <p>{p.description}</p>
              <ul>
                {p.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
              <p className="cv-meta">
                {p.status} · {p.stack.join(' · ')}
                {p.links.map((l) => (
                  <a key={l.href + l.label} href={l.href} target="_blank" rel="noreferrer">
                    {' '}
                    · {l.label}
                  </a>
                ))}
              </p>
            </div>
          ))}
        </section>
        <section>
          <h2>Journey</h2>
          {profile.journey.map((j, i) => (
            <div key={i} className="cv-item">
              <div className="cv-item-head">
                <b>{j.title}</b>
                <span>{j.date}</span>
              </div>
              <p className="cv-meta">{j.place}</p>
              <p>{j.description}</p>
            </div>
          ))}
        </section>
      </article>
    </div>
  )
}
