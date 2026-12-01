import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import { POS } from '../layout'
import { M } from '../materials'
import { FONT_MONO_BOLD, Hotspot } from '../parts/Common'
import { useStore } from '../../store'
import { BASE, BH, PEDESTAL, SKILLS, motion, stackSpeed, useStack, type Block, type Chunk } from './stackStore'

const BLOCK_COLORS = ['#ff6a3d', '#2f8cff', '#3fb27f', '#ffc23d', '#7c5cff', '#ff4f8b', '#13a9c6', '#f08a24', '#5c6cff', '#2fbf9f']
const colorFor = (i: number) => new THREE.Color(BLOCK_COLORS[i % BLOCK_COLORS.length])

function BlockMesh({ b, y }: { b: Block; y: number }) {
  const color = useMemo(() => colorFor(b.i), [b.i])
  const label = SKILLS[b.i % SKILLS.length]
  const fs = Math.min(0.085, (b.w * 0.85) / Math.max(4, label.length) / 0.62)
  return (
    <group position={[b.x, y + BH / 2, b.z]}>
      <RoundedBox args={[b.w, BH, b.d]} radius={0.018} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.4} />
      </RoundedBox>
      {b.w > 0.18 && (
        <Text font={FONT_MONO_BOLD} fontSize={fs} color="#ffffff" position={[0, 0, b.d / 2 + 0.002]} anchorX="center" anchorY="middle" maxWidth={b.w * 0.95}>
          {label}
        </Text>
      )}
    </group>
  )
}

function ChunkMesh({ c }: { c: Chunk }) {
  const ref = useRef<THREE.Group>(null)
  const st = useRef({ y: c.y, vy: 0, rx: 0, rz: 0 })
  const color = useMemo(() => colorFor(c.i), [c.i])
  useFrame((_, dt) => {
    const s = st.current
    s.vy -= 9.8 * dt
    s.y += s.vy * dt
    s.rx += c.rx * dt * 2
    s.rz += c.rz * dt * 2
    if (ref.current) {
      ref.current.position.y = s.y + BH / 2
      ref.current.rotation.set(s.rx, 0, s.rz)
      ref.current.visible = s.y > -6
    }
  })
  return (
    <group ref={ref} position={[c.x, c.y + BH / 2, c.z]}>
      <RoundedBox args={[c.w, BH, c.d]} radius={0.018} smoothness={2} castShadow>
        <meshStandardMaterial color={color} roughness={0.4} />
      </RoundedBox>
    </group>
  )
}

function MovingBlock() {
  const moving = useStack((s) => s.moving)
  const blocks = useStack((s) => s.blocks)
  const ref = useRef<THREE.Group>(null)
  const top = blocks[blocks.length - 1]
  const i = blocks.length
  const color = useMemo(() => colorFor(i), [i])
  const label = SKILLS[i % SKILLS.length]

  useFrame((_, dt) => {
    if (!moving || !ref.current || !top) return
    motion.t += motion.dir * stackSpeed(i) * dt
    if (motion.t > motion.max) {
      motion.t = motion.max
      motion.dir = -1
    } else if (motion.t < motion.min) {
      motion.t = motion.min
      motion.dir = 1
    }
    ref.current.position.set(
      moving.axis === 'x' ? top.x + motion.t : top.x,
      PEDESTAL + i * BH + BH / 2,
      moving.axis === 'z' ? top.z + motion.t : top.z,
    )
  })
  if (!moving || !top) return null
  const fs = Math.min(0.085, (moving.w * 0.85) / Math.max(4, label.length) / 0.62)
  return (
    <group ref={ref}>
      <RoundedBox args={[moving.w, BH, moving.d]} radius={0.018} smoothness={2} castShadow>
        <meshStandardMaterial color={color} roughness={0.4} emissive={color} emissiveIntensity={0.25} />
      </RoundedBox>
      <Text font={FONT_MONO_BOLD} fontSize={fs} color="#ffffff" position={[0, 0, moving.d / 2 + 0.002]} anchorX="center" anchorY="middle" maxWidth={moving.w * 0.95}>
        {label}
      </Text>
    </group>
  )
}

/** perfect-placement shockwave */
function PerfectRing({ y }: { y: number }) {
  const lastPerfect = useStack((s) => s.lastPerfect)
  const ref = useRef<THREE.Mesh>(null)
  useFrame(() => {
    if (!ref.current) return
    const k = (performance.now() - lastPerfect) / 450
    ref.current.visible = lastPerfect > 0 && k < 1
    ref.current.scale.setScalar(1 + k * 1.2)
    ;(ref.current.material as THREE.MeshBasicMaterial).opacity = 1 - k
  })
  return (
    <mesh ref={ref} position={[0, y, 0]} rotation-x={-Math.PI / 2} visible={false}>
      <ringGeometry args={[0.85, 0.9, 48]} />
      <meshBasicMaterial color={new THREE.Color('#fff2c4').multiplyScalar(3)} transparent toneMapped={false} depthWrite={false} />
    </mesh>
  )
}

const IDLE: Block[] = [0, 1, 2, 3].map((i) => ({ x: (i % 2) * 0.06 - 0.03, z: ((i + 1) % 2) * 0.05, w: BASE - i * 0.12, d: BASE - i * 0.1, i }))

export function StackGame() {
  const game = useStore((s) => s.game)
  const go = useStore((s) => s.go)
  const station = useStore((s) => s.station)
  const status = useStack((s) => s.status)
  const blocks = useStack((s) => s.blocks)
  const chunks = useStack((s) => s.chunks)
  const place = useStack((s) => s.place)
  const gl = useThree((s) => s.gl)
  const active = game === 'stack'

  // input: click / tap the canvas or press space
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        if ((e.target as HTMLElement)?.tagName === 'INPUT') return
        e.preventDefault()
        place()
      }
    }
    const onDown = (e: PointerEvent) => {
      if (e.button === 0) place()
    }
    const el = gl.domElement
    window.addEventListener('keydown', onKey)
    el.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      el.removeEventListener('pointerdown', onDown)
    }
  }, [active, place, gl])

  const shown = active && status !== 'idle' ? blocks : IDLE
  const topY = PEDESTAL + shown.length * BH

  return (
    <group position={POS.stack.toArray()}>
      <Hotspot id="stack" label="STACK · Skills" sub="Play Stack Overflow" labelY={1.3} onSelect={() => go('skills')} active={station === 'skills' && !active} disabled={active}>
        {/* pedestal */}
        <mesh position={[0, 0.06, 0]} material={M.plasticBlack} castShadow receiveShadow>
          <cylinderGeometry args={[1.0, 1.05, 0.12, 48]} />
        </mesh>
        <mesh position={[0, 0.2, 0]} material={M.gold} castShadow receiveShadow>
          <cylinderGeometry args={[0.92, 0.92, 0.16, 48]} />
        </mesh>
        <mesh position={[0, 0.29, 0]} material={M.darkMetal} receiveShadow>
          <boxGeometry args={[BASE + 0.08, 0.06, BASE + 0.08]} />
        </mesh>
        {shown.map((b, idx) => (
          <BlockMesh key={`${b.i}-${idx}`} b={b} y={PEDESTAL + b.i * BH} />
        ))}
      </Hotspot>
      {active && <MovingBlock />}
      {active && chunks.map((c) => <ChunkMesh key={c.id} c={c} />)}
      {active && <PerfectRing y={topY + 0.01} />}
    </group>
  )
}
