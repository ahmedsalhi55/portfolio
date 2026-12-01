import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { BOARD, mulberry32 } from '../layout'
import { M } from '../materials'
import { Chip } from './Common'
import { HOLES } from '../Board'

/** Areas where nothing small may be placed: [cx, cz, halfX, halfZ] */
const KEEP_OUT: [number, number, number, number][] = [
  [-1.1, -0.9, 1.5, 1.5], // cpu
  [2.55, -0.9, 0.95, 2.4], // ram
  [-1.6, 2.95, 2.45, 1.15], // pcie
  [-5.3, 2.2, 1.25, 1.25], // stack
  [-5.0, -3.3, 0.75, 0.6], // bios
  [-3.35, -3.55, 0.65, 0.65], // cmos
  [4.75, 3.0, 1.1, 0.95], // debug
  [2.6, 3.25, 0.8, 0.8], // pch
  [5.7, -3.9, 1.1, 1.1], // net + usb
  [6.15, -1.75, 0.4, 0.4], // antenna
  [6.4, 0.6, 0.6, 1.3], // power
  [-4.4, 4.35, 2.4, 0.6], // title block
  [5.0, 4.35, 1.8, 0.55], // sticker
  [-1.1, -2.75, 1.7, 0.3], // VRM chokes
  [5.3, 1.6, 0.45, 0.45], // duck
  [-4.45, -0.6, 0.85, 0.65], // TFT display
  // station labels printed on the board
  [-1.2, 4.4, 0.95, 0.2],
  [-5.4, 3.62, 0.95, 0.2],
  [-2.82, -0.9, 0.2, 1.0],
  [2.65, 1.75, 0.95, 0.2],
  [4.6, 2.0, 0.8, 0.2],
  [4.5, -4.5, 0.95, 0.2],
]

function free(x: number, z: number, m = 0.12) {
  if (Math.abs(x) > BOARD.w / 2 - 0.35 || Math.abs(z) > BOARD.d / 2 - 0.35) return false
  for (const [cx, cz, hx, hz] of KEEP_OUT) if (Math.abs(x - cx) < hx + m && Math.abs(z - cz) < hz + m) return false
  for (const [hx, hz] of HOLES) if (Math.hypot(x - hx, z - hz) < 0.45) return false
  return true
}

const CAP_COLORS = ['#1d2440', '#3b2a55', '#16171c', '#1d2440', '#5a1f2a']

export function Passives() {
  const caps = useRef<THREE.InstancedMesh>(null)
  const capTops = useRef<THREE.InstancedMesh>(null)
  const smd = useRef<THREE.InstancedMesh>(null)

  const data = useMemo(() => {
    const rnd = mulberry32(1337)
    const capList: { x: number; z: number; r: number; h: number; c: string }[] = []
    // VRM caps row behind the chokes
    for (let i = 0; i < 9; i++) capList.push({ x: -2.7 + i * 0.4, z: -3.3, r: 0.15, h: 0.46, c: '#16171c' })
    // clusters
    const clusters: [number, number, number][] = [
      [3.95, -2.3, 7],
      [3.9, 0.6, 5],
      [-3.3, -1.6, 6],
      [-6.1, 0.3, 3],
      [1.3, 4.35, 5],
      [0.9, -4.1, 5],
      [-5.9, -1.8, 4],
    ]
    for (const [cx, cz, n] of clusters) {
      let placed = 0
      for (let tries = 0; tries < 200 && placed < n; tries++) {
        const x = cx + (rnd() - 0.5) * 1.4
        const z = cz + (rnd() - 0.5) * 1.0
        const r = 0.11 + rnd() * 0.07
        if (!free(x, z, r)) continue
        if (capList.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r + 0.05)) continue
        capList.push({ x, z, r, h: 0.28 + rnd() * 0.25, c: CAP_COLORS[Math.floor(rnd() * CAP_COLORS.length)] })
        placed++
      }
    }
    const smdList: { x: number; z: number; rot: number; c: string; s: number }[] = []
    for (let tries = 0; tries < 6000 && smdList.length < 340; tries++) {
      const x = (rnd() - 0.5) * BOARD.w
      const z = (rnd() - 0.5) * BOARD.d
      if (!free(x, z, 0.05)) continue
      if (capList.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 0.1)) continue
      smdList.push({ x, z, rot: rnd() > 0.5 ? 0 : Math.PI / 2, c: rnd() > 0.45 ? '#b98a55' : '#1b1c20', s: 0.8 + rnd() * 0.6 })
    }
    return { capList, smdList }
  }, [])

  useLayoutEffect(() => {
    const d = new THREE.Object3D()
    const col = new THREE.Color()
    data.capList.forEach((c, i) => {
      d.position.set(c.x, c.h / 2, c.z)
      d.scale.set(c.r, c.h, c.r)
      d.rotation.set(0, 0, 0)
      d.updateMatrix()
      caps.current!.setMatrixAt(i, d.matrix)
      caps.current!.setColorAt(i, col.set(c.c))
      d.position.set(c.x, c.h + 0.003, c.z)
      d.scale.set(c.r * 0.92, 1, c.r * 0.92)
      d.updateMatrix()
      capTops.current!.setMatrixAt(i, d.matrix)
    })
    caps.current!.instanceMatrix.needsUpdate = true
    if (caps.current!.instanceColor) caps.current!.instanceColor.needsUpdate = true
    capTops.current!.instanceMatrix.needsUpdate = true
    data.smdList.forEach((s, i) => {
      d.position.set(s.x, 0.025, s.z)
      d.rotation.set(0, s.rot, 0)
      d.scale.set(s.s, 1, s.s)
      d.updateMatrix()
      smd.current!.setMatrixAt(i, d.matrix)
      smd.current!.setColorAt(i, col.set(s.c))
    })
    smd.current!.instanceMatrix.needsUpdate = true
    if (smd.current!.instanceColor) smd.current!.instanceColor.needsUpdate = true
  }, [data])

  return (
    <group>
      <instancedMesh ref={caps} args={[undefined, undefined, data.capList.length]} castShadow receiveShadow>
        <cylinderGeometry args={[1, 1, 1, 20]} />
        <meshStandardMaterial roughness={0.45} metalness={0.1} />
      </instancedMesh>
      <instancedMesh ref={capTops} args={[undefined, undefined, data.capList.length]}>
        <cylinderGeometry args={[1, 1, 0.01, 20]} />
        <meshStandardMaterial color="#cfd4da" metalness={1} roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={smd} args={[undefined, undefined, data.smdList.length]} receiveShadow>
        <boxGeometry args={[0.12, 0.05, 0.065]} />
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>

      {/* VRM chokes */}
      {Array.from({ length: 8 }, (_, i) => (
        <RoundedBox key={i} args={[0.32, 0.26, 0.32]} radius={0.03} position={[-2.55 + i * 0.41, 0.13, -2.72]} material={M.ferrite} castShadow receiveShadow />
      ))}

      {/* a few small ICs */}
      <Chip w={0.6} d={0.6} pins={6} sides={4} position={[-2.75, 0, -4.15]} label="SIO" />
      <Chip w={0.5} d={0.4} pins={4} position={[-6.05, 0, -0.55]} label="TPM" />
    </group>
  )
}

/** Components drifting around the board like debris in orbit */
export function Debris() {
  const group = useRef<THREE.Group>(null)
  const items = useMemo(() => {
    const rnd = mulberry32(99)
    return Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2 + rnd() * 0.4
      const r = 9 + rnd() * 3
      return {
        kind: i % 3,
        a,
        r,
        y: -1.5 + rnd() * 3,
        spin: new THREE.Vector3(rnd(), rnd(), rnd()).multiplyScalar(0.8),
        speed: 0.02 + rnd() * 0.03,
        color: ['#1d2440', '#3b2a55', '#5a1f2a'][i % 3],
      }
    })
  }, [])
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    items.forEach((it, i) => {
      const g = refs.current[i]
      if (!g) return
      const a = it.a + t * it.speed
      g.position.set(Math.cos(a) * it.r, it.y + Math.sin(t * 0.7 + i) * 0.25, Math.sin(a) * it.r * 0.8)
      g.rotation.x += it.spin.x * dt
      g.rotation.y += it.spin.y * dt
      g.rotation.z += it.spin.z * dt
    })
  })
  return (
    <group ref={group}>
      {items.map((it, i) => (
        <group key={i} ref={(g) => (refs.current[i] = g)}>
          {it.kind === 0 && (
            // electrolytic cap
            <group>
              <mesh castShadow>
                <cylinderGeometry args={[0.18, 0.18, 0.5, 20]} />
                <meshStandardMaterial color={it.color} roughness={0.45} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * 0.06, -0.45, 0]} material={M.silver}>
                  <cylinderGeometry args={[0.012, 0.012, 0.4, 6]} />
                </mesh>
              ))}
            </group>
          )}
          {it.kind === 1 && (
            // through-hole resistor
            <group rotation-z={Math.PI / 2}>
              <mesh castShadow>
                <capsuleGeometry args={[0.07, 0.25, 6, 12]} />
                <meshStandardMaterial color="#d8c39a" roughness={0.6} />
              </mesh>
              {['#7a3b12', '#111', '#d63a2f', '#e7b955'].map((c, k) => (
                <mesh key={k} position={[0, -0.1 + k * 0.065, 0]}>
                  <cylinderGeometry args={[0.073, 0.073, 0.025, 14]} />
                  <meshStandardMaterial color={c} roughness={0.5} />
                </mesh>
              ))}
              <mesh material={M.silver}>
                <cylinderGeometry args={[0.012, 0.012, 0.9, 6]} />
              </mesh>
            </group>
          )}
          {it.kind === 2 && (
            // screw
            <group>
              <mesh material={M.silver} castShadow>
                <cylinderGeometry args={[0.13, 0.13, 0.06, 6]} />
              </mesh>
              <mesh position={[0, -0.18, 0]} material={M.silver}>
                <cylinderGeometry args={[0.05, 0.04, 0.32, 10]} />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  )
}
