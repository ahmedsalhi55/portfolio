import { create } from 'zustand'
import { sfx } from './audio/sfx'

export type StationId = 'overview' | 'about' | 'projects' | 'skills' | 'journey' | 'debug' | 'contact'

export const STATION_ORDER: StationId[] = [
  'overview',
  'about',
  'projects',
  'skills',
  'journey',
  'debug',
  'contact',
]

export const STATION_META: Record<StationId, { label: string; chip: string; hint: string }> = {
  overview: { label: 'Overview', chip: 'MB-2026', hint: 'Drag: rotate · Right-drag / WASD: move · Scroll: zoom · Click a component' },
  about: { label: 'About', chip: 'U1 · CPU', hint: 'Click the fan to overclock' },
  projects: { label: 'Projects', chip: 'PCIE x16', hint: 'Click a card to pull it out' },
  skills: { label: 'Skills', chip: 'STACK', hint: 'Play Stack Overflow' },
  journey: { label: 'Journey', chip: 'DIMM A1–B2', hint: 'Each stick is a chapter' },
  debug: { label: 'Debug', chip: 'J_DBG', hint: 'Squash the bugs before they reach the CPU' },
  contact: { label: 'Contact', chip: 'ETH0', hint: 'Ping me' },
}

export type AchievementId =
  | 'boot'
  | 'tour'
  | 'overclock'
  | 'stack'
  | 'bugs'
  | 'terminal'
  | 'sudo'
  | 'cmos'
  | 'night'
  | 'konami'
  | 'duck'
  | 'graveyard'

export const ACHIEVEMENTS: Record<AchievementId, { title: string; desc: string }> = {
  boot: { title: 'Power On', desc: 'Booted the system' },
  tour: { title: 'Grand Tour', desc: 'Visited every component' },
  overclock: { title: 'Overclocker', desc: 'Pushed the CPU into thermal throttle' },
  stack: { title: 'Stack Overflow', desc: 'Stacked 10 skills high' },
  bugs: { title: 'Exterminator', desc: 'Squashed 15 bugs in one session' },
  terminal: { title: 'Shell Access', desc: 'Opened the terminal' },
  sudo: { title: 'Sudoer', desc: 'Tried to sudo hire me' },
  cmos: { title: 'Hard Reset', desc: 'Pulled the CMOS battery' },
  night: { title: 'Lights Out', desc: 'Switched to night mode' },
  konami: { title: '↑↑↓↓←→←→BA', desc: 'You know the code' },
  duck: { title: 'Rubber Duck Debugging', desc: 'Explained your problem to the duck' },
  graveyard: { title: 'Necromancer', desc: 'Visited the GitHub graveyard' },
}

export type GameId = 'none' | 'stack' | 'bugs'

type Toast = { id: number; title: string; desc: string; kind: 'achievement' | 'info' }

const LS_KEY = 'ahmed.sys/v1'
type Persisted = { achievements: Partial<Record<AchievementId, true>>; best: { stack: number; bugs: number } }
function load(): Persisted {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return { achievements: {}, best: { stack: 0, bugs: 0 }, ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return { achievements: {}, best: { stack: 0, bugs: 0 } }
}
function save(p: Persisted) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(p))
  } catch {
    /* ignore */
  }
}

type State = {
  phase: 'boot' | 'running'
  bootKey: number
  station: StationId
  visited: StationId[]
  night: boolean
  sound: boolean
  terminalOpen: boolean
  recruiterOpen: boolean
  panelOpen: boolean
  hovered: string | null
  selectedProject: string | null
  selectedJourney: number | null
  game: GameId
  achievements: Partial<Record<AchievementId, true>>
  best: { stack: number; bugs: number }
  toasts: Toast[]
  pingTick: number
  shakeTick: number
  cmosOut: boolean

  boot: (withSound: boolean) => void
  reboot: () => void
  go: (s: StationId) => void
  next: (dir: 1 | -1) => void
  setNight: (v: boolean) => void
  setSound: (v: boolean) => void
  setTerminal: (v: boolean) => void
  setRecruiter: (v: boolean) => void
  setPanel: (v: boolean) => void
  setHovered: (h: string | null) => void
  selectProject: (id: string | null) => void
  selectJourney: (i: number | null) => void
  setGame: (g: GameId) => void
  unlock: (a: AchievementId) => void
  toast: (title: string, desc: string) => void
  dismissToast: (id: number) => void
  submitScore: (game: 'stack' | 'bugs', score: number) => boolean
  ping: () => void
  shake: () => void
  setCmosOut: (v: boolean) => void
}

let toastId = 0
const persisted = load()

export const useStore = create<State>((set, get) => ({
  phase: 'boot',
  bootKey: 0,
  station: 'overview',
  visited: ['overview'],
  night: false,
  sound: false,
  terminalOpen: false,
  recruiterOpen: false,
  panelOpen: false,
  hovered: null,
  selectedProject: null,
  selectedJourney: null,
  game: 'none',
  achievements: persisted.achievements,
  best: persisted.best,
  toasts: [],
  pingTick: 0,
  shakeTick: 0,
  cmosOut: false,

  boot: (withSound) => {
    sfx.setEnabled(withSound)
    set({ phase: 'running', sound: withSound, station: 'overview', panelOpen: false, cmosOut: false })
    setTimeout(() => get().unlock('boot'), 1800)
    const touch = window.matchMedia('(pointer: coarse)').matches
    setTimeout(
      () =>
        get().toast(
          'Controls',
          touch ? 'One finger: rotate · Two fingers: move & zoom · Tap a component' : 'Drag: rotate · Right-drag or WASD: move · Q/E: turn · Scroll: zoom',
        ),
      3600,
    )
  },
  reboot: () => {
    sfx.setEnabled(false)
    set((s) => ({
      phase: 'boot',
      bootKey: s.bootKey + 1,
      game: 'none',
      terminalOpen: false,
      recruiterOpen: false,
      panelOpen: false,
      selectedProject: null,
      station: 'overview',
    }))
  },
  go: (station) => {
    const s = get()
    if (s.game !== 'none' && station !== s.station) set({ game: 'none' })
    const visited = s.visited.includes(station) ? s.visited : [...s.visited, station]
    set({
      station,
      visited,
      panelOpen: station !== 'overview',
      selectedProject: station === 'projects' ? s.selectedProject : null,
      selectedJourney: station === 'journey' ? s.selectedJourney : null,
    })
    sfx.whoosh()
    if (visited.length === STATION_ORDER.length) get().unlock('tour')
  },
  next: (dir) => {
    const i = STATION_ORDER.indexOf(get().station)
    const n = (i + dir + STATION_ORDER.length) % STATION_ORDER.length
    get().go(STATION_ORDER[n])
  },
  setNight: (night) => {
    set({ night })
    sfx.toggle(night)
    if (night) get().unlock('night')
  },
  setSound: (sound) => {
    sfx.setEnabled(sound)
    set({ sound })
  },
  setTerminal: (terminalOpen) => {
    set({ terminalOpen })
    if (terminalOpen) get().unlock('terminal')
  },
  setRecruiter: (recruiterOpen) => set({ recruiterOpen }),
  setPanel: (panelOpen) => set({ panelOpen }),
  setHovered: (hovered) => {
    if (hovered && hovered !== get().hovered) sfx.hover()
    set({ hovered })
    document.body.style.cursor = hovered ? 'pointer' : ''
  },
  selectProject: (selectedProject) => set({ selectedProject }),
  selectJourney: (selectedJourney) => set({ selectedJourney }),
  setGame: (game) => {
    if (game !== 'none') get().setHovered(null)
    set({ game, panelOpen: game === 'none' ? get().panelOpen : false })
  },
  unlock: (a) => {
    const s = get()
    if (s.achievements[a]) return
    const achievements = { ...s.achievements, [a]: true as const }
    set({ achievements })
    save({ achievements, best: s.best })
    sfx.achievement()
    const meta = ACHIEVEMENTS[a]
    const id = ++toastId
    set((st) => ({ toasts: [...st.toasts, { id, title: meta.title, desc: meta.desc, kind: 'achievement' }] }))
    setTimeout(() => get().dismissToast(id), 4200)
  },
  toast: (title, desc) => {
    const id = ++toastId
    set((st) => ({ toasts: [...st.toasts, { id, title, desc, kind: 'info' }] }))
    setTimeout(() => get().dismissToast(id), 3500)
  },
  dismissToast: (id) => set((st) => ({ toasts: st.toasts.filter((t) => t.id !== id) })),
  submitScore: (game, score) => {
    const s = get()
    if (score <= s.best[game]) return false
    const best = { ...s.best, [game]: score }
    set({ best })
    save({ achievements: s.achievements, best })
    return true
  },
  ping: () => {
    set((s) => ({ pingTick: s.pingTick + 1 }))
    sfx.ping()
  },
  shake: () => set((s) => ({ shakeTick: s.shakeTick + 1 })),
  setCmosOut: (cmosOut) => set({ cmosOut }),
}))

/** night factor 0..1, eased every frame by the scene; read it without re-rendering */
export const nightFactor = { current: 0 }
/** fan rpm (0..1 normalised), driven by the CPU fan toy */
export const fanState = { boost: 0, throttled: false }
