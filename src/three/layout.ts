import * as THREE from 'three'
import type { StationId } from '../store'

/** Board: 14 × 10 units, top surface at y = 0 */
export const BOARD = { w: 14, d: 10, t: 0.3, r: 0.6 }

export const POS = {
  cpu: new THREE.Vector3(-1.1, 0, -0.9),
  ram: new THREE.Vector3(2.55, 0, -0.9), // centre of the 4 DIMMs
  pcie: new THREE.Vector3(-1.6, 0, 2.95), // centre of the 3 cards
  stack: new THREE.Vector3(-5.3, 0, 2.2),
  bios: new THREE.Vector3(-5.0, 0, -3.3),
  cmos: new THREE.Vector3(-3.35, 0, -3.55),
  debug: new THREE.Vector3(4.75, 0, 3.0),
  pch: new THREE.Vector3(2.6, 0, 3.25),
  net: new THREE.Vector3(5.55, 0, -3.55),
  antenna: new THREE.Vector3(6.15, 0, -1.75),
  power: new THREE.Vector3(6.35, 0, 0.6),
  display: new THREE.Vector3(-4.45, 0, -0.75),
}

export const RAM_X = [-0.66, -0.22, 0.22, 0.66].map((dx) => POS.ram.x + dx)
export const RAM_LEN = 4.2
export const PCIE_Z = [-0.85, 0, 0.85].map((dz) => POS.pcie.z + dz)
export const PCIE_LEN = 4.4

/** Camera stations: where the camera sits and what it looks at */
export const STATIONS: Record<StationId, { pos: [number, number, number]; target: [number, number, number]; offset?: number }> = {
  overview: { pos: [0.5, 12.2, 15.6], target: [0, -0.6, 0.3] },
  about: { pos: [0.1, 5.0, 4.9], target: [-1.1, 0.55, -0.9], offset: 1.4 },
  projects: { pos: [-1.3, 5.0, 10.6], target: [-1.5, 0.5, 2.9], offset: 1.9 },
  skills: { pos: [-4.6, 3.8, 7.4], target: [-5.3, 0.8, 2.2], offset: 1.3 },
  journey: { pos: [4.6, 3.6, 3.6], target: [2.55, 0.5, -0.9], offset: 1.3 },
  debug: { pos: [0.8, 12.0, 9.8], target: [0.4, -0.4, 0.4], offset: 2.6 },
  contact: { pos: [3.2, 4.0, 1.9], target: [5.6, 0.6, -2.7], offset: 1.25 },
}

/* ───────────────────────── traces ───────────────────────── */

export type Route = THREE.Vector3[]
const Y = 0.004

/** Manhattan-with-45°-corner route from a to b (x first or z first) */
export function route(ax: number, az: number, bx: number, bz: number, xFirst = true): Route {
  const dx = bx - ax
  const dz = bz - az
  const pts: Route = [new THREE.Vector3(ax, Y, az)]
  if (xFirst) {
    if (Math.abs(dx) > Math.abs(dz)) {
      pts.push(new THREE.Vector3(bx - Math.sign(dx) * Math.abs(dz), Y, az))
    } else {
      pts.push(new THREE.Vector3(ax, Y, bz - Math.sign(dz) * Math.abs(dx)))
    }
  } else {
    if (Math.abs(dz) > Math.abs(dx)) {
      pts.push(new THREE.Vector3(ax, Y, bz - Math.sign(dz) * Math.abs(dx)))
    } else {
      pts.push(new THREE.Vector3(bx - Math.sign(dx) * Math.abs(dz), Y, az))
    }
  }
  pts.push(new THREE.Vector3(bx, Y, bz))
  return pts
}

/** n parallel routes, offset along x or z */
function bus(n: number, gap: number, ax: number, az: number, bx: number, bz: number, xFirst: boolean, offsetAxis: 'x' | 'z') {
  const out: Route[] = []
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * gap
    if (offsetAxis === 'z') out.push(route(ax, az + o, bx, bz + o, xFirst))
    else out.push(route(ax + o, az, bx + o, bz, xFirst))
  }
  return out
}

export function buildRoutes(): { routes: Route[]; busy: Route[] } {
  const c = POS.cpu
  const busy: Route[] = [
    // CPU → RAM (memory bus)
    ...bus(10, 0.1, c.x + 1.15, c.z, RAM_X[0] - 0.25, c.z, true, 'z'),
    // CPU → PCIe (down to each slot)
    ...bus(6, 0.1, c.x - 0.5, c.z + 1.15, -2.4, PCIE_Z[0] - 0.3, false, 'x'),
    // CPU → PCH → debug
    ...bus(4, 0.1, c.x + 0.6, c.z + 1.15, POS.pch.x - 0.6, POS.pch.z, false, 'x'),
    ...bus(3, 0.1, POS.pch.x + 0.6, POS.pch.z, POS.debug.x - 0.7, POS.debug.z, true, 'z'),
    // CPU → network
    ...bus(4, 0.1, c.x + 0.4, c.z - 1.15, POS.net.x - 0.9, POS.net.z, false, 'x'),
    // CPU → BIOS
    ...bus(3, 0.1, c.x - 1.15, c.z - 0.5, POS.bios.x + 0.7, POS.bios.z, true, 'z'),
    // CPU → stack pad
    ...bus(4, 0.1, c.x - 1.15, c.z + 0.5, POS.stack.x + 0.9, POS.stack.z, true, 'z'),
    // PCH → antenna / power
    ...bus(2, 0.1, POS.pch.x + 0.3, POS.pch.z - 0.6, POS.antenna.x - 0.2, POS.antenna.z + 0.3, false, 'x'),
    ...bus(3, 0.1, RAM_X[3] + 0.3, 0.2, POS.power.x - 0.4, POS.power.z, true, 'z'),
  ]
  // decorative random traces in quiet areas
  const deco: Route[] = []
  const rnd = mulberry32(7)
  const zones = [
    [-6.4, -2.0, -4.0, 0.6],
    [-6.4, 0.8, -3.8, 1.6],
    [3.6, 1.3, 6.4, 1.9],
    [-0.4, 4.2, 3.4, 4.6],
    [-3.6, -4.5, 1.4, -4.1],
  ]
  for (const [x0, z0, x1, z1] of zones) {
    for (let i = 0; i < 6; i++) {
      const ax = x0 + rnd() * (x1 - x0)
      const az = z0 + rnd() * (z1 - z0)
      const bx = x0 + rnd() * (x1 - x0)
      const bz = z0 + rnd() * (z1 - z0)
      deco.push(route(ax, az, bx, bz, rnd() > 0.5))
    }
  }
  return { routes: [...busy, ...deco], busy }
}

export function mulberry32(a: number) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function routeLength(r: Route) {
  let l = 0
  for (let i = 1; i < r.length; i++) l += r[i].distanceTo(r[i - 1])
  return l
}

export function pointOnRoute(r: Route, t: number, out: THREE.Vector3, len = routeLength(r)) {
  let d = t * len
  for (let i = 1; i < r.length; i++) {
    const seg = r[i].distanceTo(r[i - 1])
    if (d <= seg) return out.copy(r[i - 1]).lerp(r[i], seg === 0 ? 0 : d / seg)
    d -= seg
  }
  return out.copy(r[r.length - 1])
}
