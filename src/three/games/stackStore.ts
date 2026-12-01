import { create } from 'zustand'
import { profile } from '../../content/profile'
import { sfx } from '../../audio/sfx'
import { useStore } from '../../store'

export const BH = 0.15 // block height
export const BASE = 1.25 // base block size
export const RANGE = 1.7 // how far the moving block travels
export const PEDESTAL = 0.32

export const SKILLS = Object.values(profile.skills).flat()

export type Block = { x: number; z: number; w: number; d: number; i: number }
export type Chunk = { id: number; x: number; y: number; z: number; w: number; d: number; i: number; vy: number; rx: number; rz: number }

type S = {
  status: 'idle' | 'playing' | 'over'
  blocks: Block[]
  moving: { axis: 'x' | 'z'; w: number; d: number } | null
  chunks: Chunk[]
  combo: number
  score: number
  lastPerfect: number
  start: () => void
  place: () => void
  reset: () => void
}

let chunkId = 0
/** per-frame motion of the sliding block (kept out of React state).
 *  Travel is asymmetric so the block never clips into the PCIe cards next door. */
export const BOUNDS = { x: [-1.85, 0.62], z: [-1.0, 1.7] } as const
export const motion = { t: -RANGE, dir: 1 as 1 | -1, min: -RANGE, max: RANGE }
function launch(axis: 'x' | 'z') {
  const [min, max] = BOUNDS[axis]
  motion.min = min
  motion.max = max
  // x comes in from the void on the left, z from the front (towards the camera)
  if (axis === 'x') {
    motion.t = min
    motion.dir = 1
  } else {
    motion.t = max
    motion.dir = -1
  }
}
const speedFor = (n: number) => 1.5 + Math.min(n, 30) * 0.07

export const useStack = create<S>((set, get) => ({
  status: 'idle',
  blocks: [],
  moving: null,
  chunks: [],
  combo: 0,
  score: 0,
  lastPerfect: 0,

  start: () => {
    sfx.start()
    launch('x')
    set({
      status: 'playing',
      blocks: [{ x: 0, z: 0, w: BASE, d: BASE, i: 0 }],
      moving: { axis: 'x', w: BASE, d: BASE },
      chunks: [],
      combo: 0,
      score: 0,
    })
  },

  place: () => {
    const { status, blocks, moving, combo } = get()
    if (status !== 'playing' || !moving) return
    const top = blocks[blocks.length - 1]
    const i = blocks.length
    const y = PEDESTAL + i * BH
    const mx = moving.axis === 'x' ? top.x + motion.t : top.x
    const mz = moving.axis === 'z' ? top.z + motion.t : top.z
    const delta = moving.axis === 'x' ? mx - top.x : mz - top.z
    const size = moving.axis === 'x' ? moving.w : moving.d
    const overlap = size - Math.abs(delta)

    if (overlap <= 0.02) {
      // miss → the whole block falls, game over
      set((s) => ({
        status: 'over',
        moving: null,
        chunks: [...s.chunks, { id: ++chunkId, x: mx, y, z: mz, w: moving.w, d: moving.d, i, vy: 0, rx: 0, rz: 0 }],
      }))
      sfx.fail()
      const score = blocks.length - 1
      const st = useStore.getState()
      if (st.submitScore('stack', score)) st.toast('New high score', `Stack depth ${score}`)
      if (score >= 10) st.unlock('stack')
      return
    }

    let nb: Block
    let newCombo = combo
    const chunks: Chunk[] = []
    if (Math.abs(delta) < 0.045) {
      // perfect: snap, and grow back a little after a streak
      newCombo = combo + 1
      const grow = newCombo >= 3 ? 0.06 : 0
      nb = {
        x: top.x,
        z: top.z,
        w: moving.axis === 'x' ? Math.min(BASE, moving.w + grow) : moving.w,
        d: moving.axis === 'z' ? Math.min(BASE, moving.d + grow) : moving.d,
        i,
      }
      set({ lastPerfect: performance.now() })
    } else {
      newCombo = 0
      if (moving.axis === 'x') {
        const cx = top.x + delta / 2
        nb = { x: cx, z: top.z, w: overlap, d: moving.d, i }
        const cutW = size - overlap
        const cutX = cx + Math.sign(delta) * (overlap / 2 + cutW / 2)
        chunks.push({ id: ++chunkId, x: cutX, y, z: top.z, w: cutW, d: moving.d, i, vy: 0, rx: 0, rz: Math.sign(delta) * -1 })
      } else {
        const cz = top.z + delta / 2
        nb = { x: top.x, z: cz, w: moving.w, d: overlap, i }
        const cutD = size - overlap
        const cutZ = cz + Math.sign(delta) * (overlap / 2 + cutD / 2)
        chunks.push({ id: ++chunkId, x: top.x, y, z: cutZ, w: moving.w, d: cutD, i, vy: 0, rx: Math.sign(delta), rz: 0 })
      }
    }
    sfx.place(newCombo)
    const axis = moving.axis === 'x' ? 'z' : 'x'
    launch(axis)
    set((s) => ({
      blocks: [...s.blocks, nb],
      moving: { axis, w: nb.w, d: nb.d },
      chunks: [...s.chunks, ...chunks],
      combo: newCombo,
      score: s.blocks.length,
    }))
  },

  reset: () => set({ status: 'idle', blocks: [], moving: null, chunks: [], combo: 0, score: 0 }),
}))

export const stackSpeed = speedFor
