import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { create } from 'zustand'
import { BOARD, POS } from '../layout'
import { useStore } from '../../store'
import { sfx } from '../../audio/sfx'

export const ROUND_TIME = 30
const BUG_SCALE = 1.8

type BugData = {
  id: number
  x: number
  z: number
  y: number
  heading: number
  speed: number
  seed: number
  state: 'walk' | 'squashed' | 'entered'
  t: number
}

type S = {
  status: 'idle' | 'playing' | 'over'
  result: 'survived' | 'crashed' | null
  score: number
  load: number
  timeLeft: number
  bugs: BugData[]
  start: () => void
  stop: () => void
}

let bugId = 0

export const useBugs = create<S>((set) => ({
  status: 'idle',
  result: null,
  score: 0,
  load: 0,
  timeLeft: ROUND_TIME,
  bugs: [],
  start: () => {
    sfx.start()
    loop.elapsed = 0
    loop.spawn = 0.4
    set({ status: 'playing', result: null, score: 0, load: 0, timeLeft: ROUND_TIME, bugs: [] })
  },
  stop: () => set({ status: 'idle', bugs: [], result: null }),
}))

const loop = { elapsed: 0, spawn: 0 }

/** rough tops of the big components, so bugs climb over them */
const TOPS: [number, number, number, number, number][] = [
  [2.55, -0.9, 0.8, 2.25, 1.2],
  [-1.6, 2.95, 2.3, 1.0, 1.1],
  [2.6, 3.25, 0.6, 0.6, 0.5],
  [4.75, 3.0, 0.85, 0.55, 0.32],
  [5.85, -3.55, 0.5, 0.45, 0.78],
  [6.35, 0.6, 0.3, 1.08, 0.42],
  [-5.3, 2.2, 0.95, 0.95, 0.95],
  [-1.1, -2.72, 1.8, 0.18, 0.26],
  [-5.0, -3.3, 0.5, 0.32, 0.14],
  [-4.45, -0.6, 0.7, 0.45, 1.0],
]
function heightAt(x: number, z: number) {
  let h = 0
  for (const [cx, cz, hx, hz, top] of TOPS) if (Math.abs(x - cx) < hx && Math.abs(z - cz) < hz) h = Math.max(h, top)
  return h
}

function legGeometry(side: 1 | -1) {
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 3; i++) {
    const g = new THREE.BoxGeometry(0.2, 0.018, 0.018)
    g.translate(side * 0.1, 0, 0)
    g.rotateZ(side * -0.5)
    g.rotateY(side * (i - 1) * 0.55)
    g.translate(side * 0.07, 0.05, (1 - i) * 0.09)
    parts.push(g)
  }
  return mergeGeometries(parts)!
}

const shellMat = new THREE.MeshStandardMaterial({ color: '#e0283f', roughness: 0.25, metalness: 0.1 })
const blackMat = new THREE.MeshStandardMaterial({ color: '#121216', roughness: 0.35 })
const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#9dffb0').multiplyScalar(3), toneMapped: false })
const splatMat = new THREE.MeshBasicMaterial({ color: '#7ad13d', transparent: true, opacity: 0.85, depthWrite: false })

function Bug({ b }: { b: BugData }) {
  const ref = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const legsL = useRef<THREE.Mesh>(null)
  const legsR = useRef<THREE.Mesh>(null)
  const splat = useRef<THREE.Mesh>(null)
  const geoL = useMemo(() => legGeometry(-1), [])
  const geoR = useMemo(() => legGeometry(1), [])

  useFrame((state, dt) => {
    const g = ref.current
    if (!g) return
    const t = state.clock.elapsedTime
    if (b.state === 'walk') {
      const dx = POS.cpu.x - b.x
      const dz = POS.cpu.z - b.z
      const want = Math.atan2(dx, dz) + Math.sin(t * 2.2 + b.seed) * 0.7
      let diff = want - b.heading
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      b.heading += diff * Math.min(1, dt * 3)
      b.x += Math.sin(b.heading) * b.speed * dt
      b.z += Math.cos(b.heading) * b.speed * dt
      b.y = THREE.MathUtils.damp(b.y, heightAt(b.x, b.z), 10, dt)
      if (legsL.current && legsR.current) {
        const w = Math.sin(t * 22 + b.seed) * 0.35
        legsL.current.rotation.y = w
        legsR.current.rotation.y = -w
      }
      if (body.current) body.current.position.y = Math.abs(Math.sin(t * 22 + b.seed)) * 0.015
    } else {
      b.t += dt
    }
    g.position.set(b.x, b.y, b.z)
    g.rotation.y = b.heading
    if (b.state === 'squashed' && body.current) {
      const k = Math.min(1, b.t / 0.1)
      body.current.scale.set(1 + k * 0.5, 1 - k * 0.85, 1 + k * 0.4)
      if (splat.current) {
        splat.current.visible = true
        splat.current.scale.setScalar(0.3 + Math.min(1, b.t / 0.12) * 0.9)
        ;(splat.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 - Math.max(0, b.t - 0.8))
      }
      g.visible = b.t < 1.7
    }
    if (b.state === 'entered') {
      const k = Math.min(1, b.t / 0.35)
      g.scale.setScalar((1 - k) * BUG_SCALE)
      g.visible = k < 1
    }
  })

  return (
    <group ref={ref} position={[b.x, 0, b.z]} scale={BUG_SCALE}>
      <group ref={body}>
        <mesh material={shellMat} position={[0, 0.09, -0.02]} scale={[0.13, 0.085, 0.17]} castShadow>
          <sphereGeometry args={[1, 18, 12]} />
        </mesh>
        <mesh material={blackMat} position={[0, 0.13, -0.02]} scale={[0.012, 0.05, 0.16]}>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
        <mesh material={blackMat} position={[0, 0.085, 0.16]} castShadow>
          <sphereGeometry args={[0.065, 14, 10]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} material={eyeMat} position={[s * 0.035, 0.11, 0.21]}>
            <sphereGeometry args={[0.014, 8, 8]} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={`a${s}`} material={blackMat} position={[s * 0.04, 0.14, 0.27]} rotation={[0.9, 0, s * -0.5]}>
            <cylinderGeometry args={[0.006, 0.006, 0.14, 4]} />
          </mesh>
        ))}
        <mesh ref={legsL} geometry={geoL} material={blackMat} />
        <mesh ref={legsR} geometry={geoR} material={blackMat} />
      </group>
      <mesh ref={splat} rotation-x={-Math.PI / 2} position={[0, 0.012, 0]} visible={false} material={splatMat}>
        <circleGeometry args={[0.28, 10]} />
      </mesh>
      {/* generous invisible hit area */}
      <mesh
        position={[0, 0.12, 0.02]}
        visible={false}
        onPointerDown={(e) => {
          if (b.state !== 'walk' || useBugs.getState().status !== 'playing') return
          e.stopPropagation()
          b.state = 'squashed'
          b.t = 0
          sfx.squash()
          useBugs.setState((s) => ({ score: s.score + 1 }))
        }}
      >
        <sphereGeometry args={[0.36, 8, 8]} />
      </mesh>
    </group>
  )
}

export function BugHunt() {
  const game = useStore((s) => s.game)
  const status = useBugs((s) => s.status)
  const bugs = useBugs((s) => s.bugs)

  useFrame((_, rawDt) => {
    if (game !== 'bugs') return
    const st = useBugs.getState()
    if (st.status !== 'playing') return
    const dt = Math.min(rawDt, 0.05)
    loop.elapsed += dt
    loop.spawn -= dt

    // spawn from the board edge
    if (loop.spawn <= 0) {
      loop.spawn = Math.max(0.32, 1.05 - loop.elapsed * 0.026)
      const side = Math.floor(Math.random() * 4)
      const hw = BOARD.w / 2 - 0.4
      const hd = BOARD.d / 2 - 0.4
      const r = Math.random() * 2 - 1
      const x = side < 2 ? (side === 0 ? -hw : hw) : r * hw
      const z = side >= 2 ? (side === 2 ? -hd : hd) : r * hd
      const nb: BugData = {
        id: ++bugId,
        x,
        z,
        y: 0,
        heading: Math.atan2(POS.cpu.x - x, POS.cpu.z - z),
        speed: 0.9 + Math.random() * 0.5 + loop.elapsed * 0.025,
        seed: Math.random() * 10,
        state: 'walk',
        t: 0,
      }
      useBugs.setState((s) => ({ bugs: [...s.bugs.filter((b) => !(b.state !== 'walk' && b.t > 2)), nb] }))
    }

    // bugs reaching the CPU
    let load = st.load
    for (const b of st.bugs) {
      if (b.state === 'walk' && Math.hypot(b.x - POS.cpu.x, b.z - POS.cpu.z) < 1.35) {
        b.state = 'entered'
        b.t = 0
        load += 12
        sfx.alarm()
        useStore.getState().shake()
      }
    }
    const timeLeft = Math.max(0, ROUND_TIME - loop.elapsed)
    const patch: Partial<S> = {}
    if (load !== st.load) patch.load = Math.min(100, load)
    if (Math.ceil(timeLeft) !== Math.ceil(st.timeLeft)) patch.timeLeft = timeLeft
    if (load >= 100 || timeLeft <= 0) {
      patch.status = 'over'
      patch.result = load >= 100 ? 'crashed' : 'survived'
      patch.timeLeft = timeLeft
      for (const b of st.bugs) if (b.state === 'walk') ((b.state = 'entered'), (b.t = 0))
      const g = useStore.getState()
      if (g.submitScore('bugs', st.score)) g.toast('New high score', `${st.score} bugs fixed`)
      if (st.score >= 15) g.unlock('bugs')
      if (load >= 100) sfx.fail()
      else sfx.achievement()
    }
    if (Object.keys(patch).length) useBugs.setState(patch)
  })

  if (game !== 'bugs' || status === 'idle') return null
  return (
    <group>
      {bugs.map((b) => (
        <Bug key={b.id} b={b} />
      ))}
    </group>
  )
}
