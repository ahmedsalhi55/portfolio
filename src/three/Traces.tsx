import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { buildRoutes, pointOnRoute, routeLength, type Route } from './layout'
import { M } from './materials'
import { fanState } from '../store'

const W = 0.034
const H = 0.008

function traceGeometry(routes: Route[]) {
  const parts: THREE.BufferGeometry[] = []
  const tmp = new THREE.Vector3()
  for (const r of routes) {
    for (let i = 1; i < r.length; i++) {
      const a = r[i - 1]
      const b = r[i]
      const len = a.distanceTo(b)
      if (len < 1e-4) continue
      const g = new THREE.BoxGeometry(len + W, H, W)
      const ang = Math.atan2(-(b.z - a.z), b.x - a.x)
      g.rotateY(ang)
      tmp.copy(a).add(b).multiplyScalar(0.5)
      g.translate(tmp.x, H / 2, tmp.z)
      parts.push(g)
    }
  }
  const merged = mergeGeometries(parts, false)!
  parts.forEach((p) => p.dispose())
  return merged
}

function padGeometry(routes: Route[]) {
  const parts: THREE.BufferGeometry[] = []
  for (const r of routes) {
    for (const p of [r[0], r[r.length - 1]]) {
      const g = new THREE.CylinderGeometry(0.045, 0.045, H * 1.4, 10)
      g.translate(p.x, (H * 1.4) / 2, p.z)
      parts.push(g)
    }
  }
  const merged = mergeGeometries(parts, false)!
  parts.forEach((p) => p.dispose())
  return merged
}

type Packet = { route: number; t: number; speed: number; len: number; warm: boolean }

export function Traces() {
  const { routes, busy } = useMemo(buildRoutes, [])
  const traceGeo = useMemo(() => traceGeometry(routes), [routes])
  const padGeo = useMemo(() => padGeometry(routes), [routes])

  const lens = useMemo(() => busy.map((r) => routeLength(r)), [busy])
  const COUNT = 64
  const packets = useMemo<Packet[]>(
    () =>
      Array.from({ length: COUNT }, (_, i) => {
        const route = i % busy.length
        return {
          route,
          t: Math.random(),
          speed: 0.35 + Math.random() * 0.5,
          len: lens[route],
          warm: Math.random() > 0.72,
        }
      }),
    [busy, lens],
  )
  const cool = useRef<THREE.InstancedMesh>(null)
  const warm = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const q = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, dt) => {
    if (!cool.current || !warm.current) return
    const boost = 1 + fanState.boost * 3
    let ci = 0
    let wi = 0
    for (const pk of packets) {
      pk.t += (pk.speed * dt * boost) / pk.len
      if (pk.t > 1) {
        pk.t = 0
        pk.route = Math.floor(Math.random() * busy.length)
        pk.len = lens[pk.route]
      }
      const r = busy[pk.route]
      pointOnRoute(r, pk.t, p, pk.len)
      pointOnRoute(r, Math.min(1, pk.t + 0.02 / pk.len), q, pk.len)
      dummy.position.set(p.x, 0.018, p.z)
      dummy.lookAt(q.x, 0.018, q.z)
      const fade = Math.min(1, pk.t * 12, (1 - pk.t) * 12)
      dummy.scale.set(fade, fade, fade)
      dummy.updateMatrix()
      if (pk.warm) warm.current.setMatrixAt(wi++, dummy.matrix)
      else cool.current.setMatrixAt(ci++, dummy.matrix)
    }
    cool.current.count = ci
    warm.current.count = wi
    cool.current.instanceMatrix.needsUpdate = true
    warm.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      <mesh geometry={traceGeo} material={M.trace} receiveShadow />
      <mesh geometry={padGeo} material={M.gold} />
      <instancedMesh ref={cool} args={[undefined, undefined, COUNT]} material={M.packet} frustumCulled={false}>
        <boxGeometry args={[0.05, 0.022, 0.16]} />
      </instancedMesh>
      <instancedMesh ref={warm} args={[undefined, undefined, COUNT]} material={M.packetWarm} frustumCulled={false}>
        <boxGeometry args={[0.05, 0.022, 0.16]} />
      </instancedMesh>
    </group>
  )
}
