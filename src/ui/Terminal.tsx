import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ACHIEVEMENTS, STATION_ORDER, useStore, type StationId } from '../store'
import { profile } from '../content/profile'
import { useStack } from '../three/games/stackStore'
import { useBugs } from '../three/games/BugHunt'
import { fanState } from '../store'
import { sfx } from '../audio/sfx'

type Out = { id: number; node: ReactNode }

const bootTime = Date.now()
const USER = 'guest'
const HOST = `${profile.handle}-mb`

const FILES: Record<string, () => ReactNode> = {
  'about.txt': () => (
    <>
      {profile.bio.map((b, i) => (
        <div key={i} className="t-wrap">
          {b}
        </div>
      ))}
    </>
  ),
  'skills.json': () => <pre className="t-pre">{JSON.stringify(profile.skills, null, 2)}</pre>,
  'contact.md': () => (
    <>
      <div>
        email &nbsp;&nbsp;&nbsp;<a href={`mailto:${profile.contact.email}`}>{profile.contact.email}</a>
      </div>
      <div>
        github &nbsp;&nbsp;<a href={profile.contact.github} target="_blank" rel="noreferrer">{profile.contact.github}</a>
      </div>
      <div>
        linkedin <a href={profile.contact.linkedin} target="_blank" rel="noreferrer">{profile.contact.linkedin}</a>
      </div>
    </>
  ),
  'README.md': () => (
    <div className="t-wrap">
      # {profile.shortName}.SYS — a motherboard you can explore. Every component is a section. Type <b>help</b> for commands.
    </div>
  ),
}

const SECTIONS: Record<string, StationId> = {
  home: 'overview',
  overview: 'overview',
  about: 'about',
  projects: 'projects',
  skills: 'skills',
  journey: 'journey',
  experience: 'journey',
  debug: 'debug',
  contact: 'contact',
}

const COMMANDS = ['graveyard', 'help', 'whoami', 'ls', 'cd', 'cat', 'open', 'projects', 'neofetch', 'git', 'play', 'theme', 'sound', 'ping', 'sudo', 'achievements', 'history', 'clear', 'date', 'echo', 'resume', 'reboot', 'exit', 'rm', 'coffee', 'vim']

function neofetch(): ReactNode {
  const up = Math.floor((Date.now() - bootTime) / 1000)
  const skills = Object.values(profile.skills).flat()
  const art = [
    '   ┌─┬─┬─┬─┬─┐   ',
    ' ──┤ ┌─────┐ ├── ',
    ' ──┤ │ ' + profile.shortName.slice(0, 3).padEnd(3) + ' │ ├── ',
    ' ──┤ │ SYS │ ├── ',
    ' ──┤ └─────┘ ├── ',
    '   └─┴─┴─┴─┴─┘   ',
  ]
  const info: [string, string][] = [
    ['OS', `${profile.shortName}OS 2.0.26 (${profile.level})`],
    ['Host', 'Motherboard MB-2026 rev 2.0'],
    ['Uptime', `${Math.floor(up / 60)}m ${up % 60}s`],
    ['Shell', 'zsh + way too many aliases'],
    ['CPU', `i-Generalist @ ${(3.6 + fanState.boost * 2.4).toFixed(2)}GHz`],
    ['Memory', `${profile.journey.length} chapters / ∞`],
    ['Drives', profile.projects.map((p) => p.name).join(', ')],
    ['Packages', `${skills.length} (skills)`],
    ['Theme', useStore.getState().night ? 'Night' : 'Day'],
  ]
  return (
    <div className="t-neo">
      <pre className="t-art">{art.join('\n')}</pre>
      <div>
        <div>
          <b className="t-acc">
            {USER}@{HOST}
          </b>
        </div>
        <div className="muted">─────────────────</div>
        {info.map(([k, v]) => (
          <div key={k}>
            <b className="t-acc">{k}</b>: {v}
          </div>
        ))}
        <div className="t-swatches">
          {['#ff6a3d', '#ffc23d', '#3fb27f', '#3de0ff', '#2f8cff', '#7c5cff', '#e9f1ea', '#14171f'].map((c) => (
            <i key={c} style={{ background: c }} />
          ))}
        </div>
      </div>
    </div>
  )
}

export function Terminal() {
  const open = useStore((s) => s.terminalOpen)
  const setTerminal = useStore((s) => s.setTerminal)
  const [out, setOut] = useState<Out[]>([])
  const [input, setInput] = useState('')
  const [hist, setHist] = useState<string[]>([])
  const [hIdx, setHIdx] = useState(-1)
  const [cwd, setCwd] = useState('~')
  const idRef = useRef(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const scroll = useRef<HTMLDivElement>(null)

  const print = (node: ReactNode) => setOut((o) => [...o, { id: ++idRef.current, node }])

  useEffect(() => {
    if (open) {
      if (out.length === 0) {
        print(
          <div className="muted">
            {profile.shortName}OS 2.0.26 tty1 — type <b className="t-acc">help</b> to list commands. <kbd>Tab</kbd> completes, <kbd>Esc</kbd> closes.
          </div>,
        )
      }
      setTimeout(() => inputRef.current?.focus(), 30)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    scroll.current?.scrollTo({ top: scroll.current.scrollHeight })
  }, [out])

  const run = (raw: string) => {
    const line = raw.trim()
    print(
      <div>
        <span className="t-prompt">
          {USER}@{HOST}:{cwd}$
        </span>{' '}
        {line}
      </div>,
    )
    if (!line) return
    setHist((h) => [...h, line])
    setHIdx(-1)
    const [cmd, ...args] = line.split(/\s+/)
    const arg = args.join(' ')
    const st = useStore.getState()

    switch (cmd.toLowerCase()) {
      case 'help':
        print(
          <div className="t-help">
            {[
              ['whoami', 'who built this'],
              ['ls / cat <file>', 'look around'],
              ['cd <section>', STATION_ORDER.join(' · ')],
              ['projects', 'list projects · open <name>'],
              ['neofetch', 'system info'],
              ['git log', 'career history'],
              ['play stack | bugs', 'mini-games'],
              ['theme day | night', 'switch lighting'],
              ['sound on | off', 'toggle audio'],
              ['ping', 'contact me'],
              ['resume', 'plain résumé view'],
              ['achievements', 'your progress'],
              ['clear · history · exit', ''],
            ].map(([c, d]) => (
              <div key={c}>
                <b className="t-acc">{c.padEnd(24, ' ')}</b>
                <span className="muted">{d}</span>
              </div>
            ))}
            <div className="muted">…and a few hidden ones.</div>
          </div>,
        )
        break
      case 'whoami':
        print(
          <div>
            <b>{profile.name}</b> — {profile.title} ({profile.level}).
            <div className="muted t-wrap">{profile.tagline}</div>
          </div>,
        )
        break
      case 'graveyard':
        graveyard()
        break
      case 'ls':
        if (/graveyard/.test(arg)) {
          graveyard()
          break
        }
        print(
          <div className="t-ls">
            {Object.keys(FILES).map((f) => (
              <span key={f}>{f}</span>
            ))}
            {profile.projects.map((p) => (
              <span key={p.id} className="t-dir">
                projects/{p.id}/
              </span>
            ))}
          </div>,
        )
        break
      case 'cat': {
        const f = FILES[arg]
        if (f) print(f())
        else print(<div className="t-err">cat: {arg || '(missing operand)'}: No such file. Try `ls`.</div>)
        break
      }
      case 'cd': {
        const target = SECTIONS[arg.replace(/[/~.]/g, '').toLowerCase() || 'home']
        if (!target) {
          print(<div className="t-err">cd: no such section: {arg}</div>)
          break
        }
        setCwd(target === 'overview' ? '~' : `~/${target}`)
        st.go(target)
        print(<div className="muted">→ flying to {target}…</div>)
        break
      }
      case 'projects':
        print(
          <div>
            {profile.projects.map((p) => (
              <div key={p.id}>
                <b className="t-acc">{p.id.padEnd(22, ' ')}</b> {p.tagline}
              </div>
            ))}
            <div className="muted">open &lt;name&gt; to inspect</div>
          </div>,
        )
        break
      case 'open': {
        const p = profile.projects.find((x) => x.id === arg.toLowerCase() || x.name.toLowerCase() === arg.toLowerCase())
        if (!p) {
          print(<div className="t-err">open: unknown project "{arg}". Try `projects`.</div>)
          break
        }
        st.go('projects')
        st.selectProject(p.id)
        print(<div className="muted">→ pulling {p.name} out of its PCIe slot…</div>)
        break
      }
      case 'neofetch':
        print(neofetch())
        break
      case 'git':
        if (args[0] === 'log') {
          print(
            <div>
              {profile.journey.map((j, i) => (
                <div key={i} className="t-wrap">
                  <span className="t-warn">* {(j.title.length * 2654435761).toString(16).slice(-7)}</span> {i === 0 && <span className="t-acc">(HEAD → main) </span>}
                  <b>{j.kind}:</b> {j.title} <span className="muted">— {j.date}, {j.place}</span>
                </div>
              ))}
            </div>,
          )
        } else if (args[0] === 'blame') {
          print(<div>Every line: {profile.name}. Every bug: also {profile.name.split(' ')[0]}. Every fix: definitely {profile.name.split(' ')[0]}.</div>)
        } else if (args[0] === 'status') {
          print(<div>On branch main. Your branch is ahead of 'origin/career' by {profile.projects.length} projects.</div>)
        } else print(<div className="muted">usage: git log | status | blame</div>)
        break
      case 'play':
        if (arg === 'stack') {
          st.go('skills')
          setTimeout(() => {
            useStore.getState().setGame('stack')
            useStack.getState().start()
          }, 700)
          setTerminal(false)
        } else if (arg === 'bugs' || arg === 'bughunt') {
          st.go('debug')
          setTimeout(() => {
            useStore.getState().setGame('bugs')
            useBugs.getState().start()
          }, 700)
          setTerminal(false)
        } else print(<div className="muted">usage: play stack | bugs</div>)
        break
      case 'theme':
        if (arg === 'night' || arg === 'dark') st.setNight(true)
        else if (arg === 'day' || arg === 'light') st.setNight(false)
        else st.setNight(!st.night)
        print(<div className="muted">theme → {useStore.getState().night ? 'night' : 'day'}</div>)
        break
      case 'sound':
        st.setSound(arg !== 'off')
        print(<div className="muted">sound → {arg !== 'off' ? 'on' : 'off'}</div>)
        break
      case 'ping':
        st.go('contact')
        setTimeout(() => useStore.getState().ping(), 900)
        print(<div className="muted">PING {profile.handle} (127.0.0.1): 56 data bytes — see Contact panel</div>)
        break
      case 'sudo':
        if (/hire/i.test(arg)) {
          print(<div>[sudo] password for recruiter: ********</div>)
          setTimeout(() => {
            print(<div className="t-ok">✓ Access granted. Opening a direct channel to {profile.name}…</div>)
            useStore.getState().unlock('sudo')
            useStore.getState().go('contact')
          }, 700)
        } else print(<div className="t-err">{USER} is not in the sudoers file. This incident will be reported. (try: sudo hire {profile.handle})</div>)
        break
      case 'rm':
        if (/-rf?\s*\/?$/.test(arg) || arg.includes('-rf /')) {
          print(<div className="t-err">rm: refusing to delete my portfolio. Nice try though.</div>)
          st.shake()
          sfx.fail()
        } else print(<div className="t-err">rm: permission denied</div>)
        break
      case 'vim':
        print(<div className="muted">You are now trapped in vim. Just kidding — type `exit`. (It's :q! by the way.)</div>)
        break
      case 'coffee':
        print(<pre className="t-pre">{'   ( (\n    ) )\n  ........\n  |      |]\n  \\      /\n   `----\'   brewing… +1 productivity'}</pre>)
        break
      case 'achievements': {
        const a = st.achievements
        print(
          <div>
            {Object.entries(ACHIEVEMENTS).map(([k, v]) => (
              <div key={k}>
                {a[k as keyof typeof a] ? <span className="t-ok">[✓]</span> : <span className="muted">[ ]</span>} {a[k as keyof typeof a] ? v.title : '???'}
              </div>
            ))}
          </div>,
        )
        break
      }
      case 'history':
        print(
          <div>
            {[...hist, line].map((h, i) => (
              <div key={i}>
                <span className="muted">{String(i + 1).padStart(4)}</span> {h}
              </div>
            ))}
          </div>,
        )
        break
      case 'date':
        print(<div>{new Date().toString()}</div>)
        break
      case 'echo':
        print(<div>{arg}</div>)
        break
      case 'resume':
        st.setRecruiter(true)
        setTerminal(false)
        break
      case 'reboot':
        setTerminal(false)
        st.reboot()
        break
      case 'clear':
        setOut([])
        break
      case 'exit':
      case 'quit':
      case ':q':
      case ':q!':
        setTerminal(false)
        break
      default:
        print(<div className="t-err">{cmd}: command not found. Type `help`.</div>)
    }
  }

  function graveyard() {
    const width = 30
    const stone = (lines: string[]) =>
      [' .' + '-'.repeat(width - 2) + '.', ...lines.map((l) => ' |' + l.slice(0, width - 2).padEnd(width - 2) + '|'), ' |' + '_'.repeat(width - 2) + '|', '~'.repeat(width + 2)].join('\n')
    print(
      <div>
        <div className="muted">~/graveyard — where side projects rest. none were deployed; all of them still compile.</div>
        <div className="t-graves">
          {profile.projects.map((p) => (
            <div key={p.id}>
              <pre className="t-pre t-grave">
                {stone(['        R.I.P.', '  ' + p.name.toUpperCase(), '  ' + p.year + ' – ∞', p.award ? '  🥈 ' + p.award.split('·')[0].trim() : '  never deployed', '  "it worked on my', '   machine"'])}
              </pre>
              {p.links.map((l) => (
                <a key={l.href} href={l.href} target="_blank" rel="noreferrer">
                  ↳ resurrect: {l.href.replace('https://', '')}
                </a>
              ))}
            </div>
          ))}
        </div>
        <div className="t-wrap">
          Want to be the team that finally ships one? <b className="t-acc">sudo hire {profile.handle}</b>
        </div>
      </div>,
    )
    useStore.getState().unlock('graveyard')
  }

  const complete = () => {
    const parts = input.split(/\s+/)
    if (parts.length === 1) {
      const m = COMMANDS.filter((c) => c.startsWith(parts[0]))
      if (m.length === 1) setInput(m[0] + ' ')
      else if (m.length > 1) print(<div className="muted">{m.join('  ')}</div>)
    } else {
      const pool = parts[0] === 'cd' ? Object.keys(SECTIONS) : parts[0] === 'cat' ? Object.keys(FILES) : parts[0] === 'open' ? profile.projects.map((p) => p.id) : parts[0] === 'play' ? ['stack', 'bugs'] : []
      const m = pool.filter((c) => c.startsWith(parts[1] ?? ''))
      if (m.length === 1) setInput(`${parts[0]} ${m[0]}`)
      else if (m.length > 1) print(<div className="muted">{m.join('  ')}</div>)
    }
  }

  if (!open) return null

  return (
    <div className="term-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setTerminal(false)}>
      <div className="term" role="dialog" aria-label="Terminal" onMouseDown={() => setTimeout(() => inputRef.current?.focus(), 0)}>
        <div className="term-bar">
          <span className="term-dots">
            <i onClick={() => setTerminal(false)} />
            <i />
            <i />
          </span>
          <span>
            {USER}@{HOST}: {cwd}
          </span>
          <span className="muted">tty1</span>
        </div>
        <div className="term-out" ref={scroll}>
          {out.map((o) => (
            <div key={o.id}>{o.node}</div>
          ))}
          <form
            className="term-line"
            onSubmit={(e) => {
              e.preventDefault()
              run(input)
              setInput('')
            }}
          >
            <span className="t-prompt">
              {USER}@{HOST}:{cwd}$
            </span>
            <input
              ref={inputRef}
              value={input}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              aria-label="Terminal input"
              onChange={(e) => {
                setInput(e.target.value)
                sfx.key()
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setTerminal(false)
                else if (e.key === 'Tab') {
                  e.preventDefault()
                  complete()
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  if (!hist.length) return
                  const i = hIdx < 0 ? hist.length - 1 : Math.max(0, hIdx - 1)
                  setHIdx(i)
                  setInput(hist[i])
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  if (hIdx < 0) return
                  const i = hIdx + 1
                  if (i >= hist.length) {
                    setHIdx(-1)
                    setInput('')
                  } else {
                    setHIdx(i)
                    setInput(hist[i])
                  }
                } else if (e.key === 'l' && e.ctrlKey) {
                  e.preventDefault()
                  setOut([])
                }
              }}
            />
          </form>
        </div>
      </div>
    </div>
  )
}
