import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { BOARD, POS, RAM_X, RAM_LEN, PCIE_Z, PCIE_LEN, mulberry32 } from './layout'
import { M } from './materials'
import { profile } from '../content/profile'

function boardShape(withHoles: boolean) {
  const { w, d, r } = BOARD
  const s = new THREE.Shape()
  const x0 = -w / 2,
    y0 = -d / 2,
    x1 = w / 2,
    y1 = d / 2
  s.moveTo(x0 + r, y0)
  s.lineTo(x1 - r, y0)
  s.quadraticCurveTo(x1, y0, x1, y0 + r)
  s.lineTo(x1, y1 - r)
  s.quadraticCurveTo(x1, y1, x1 - r, y1)
  s.lineTo(x0 + r, y1)
  s.quadraticCurveTo(x0, y1, x0, y1 - r)
  s.lineTo(x0, y0 + r)
  s.quadraticCurveTo(x0, y0, x0 + r, y0)
  if (withHoles) {
    for (const [hx, hy] of HOLES) {
      const h = new THREE.Path()
      h.absarc(hx, -hy, 0.17, 0, Math.PI * 2, true)
      s.holes.push(h)
    }
  }
  return s
}

export const HOLES: [number, number][] = [
  [-BOARD.w / 2 + 0.55, -BOARD.d / 2 + 0.55],
  [BOARD.w / 2 - 0.55, -BOARD.d / 2 + 0.55],
  [-BOARD.w / 2 + 0.55, BOARD.d / 2 - 0.55],
  [BOARD.w / 2 - 0.55, BOARD.d / 2 - 0.55],
  [0.9, -BOARD.d / 2 + 0.55],
]

/** Silkscreen, copper pours, vias, stickers — all painted on a canvas */
function paintBoard(): THREE.CanvasTexture {
  const W = 2800
  const H = Math.round((W * BOARD.d) / BOARD.w)
  const S = W / BOARD.w
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const g = cv.getContext('2d')!
  const X = (x: number) => (x + BOARD.w / 2) * S
  const Z = (z: number) => (z + BOARD.d / 2) * S
  const rnd = mulberry32(42)

  // solder mask
  const grad = g.createRadialGradient(W * 0.45, H * 0.45, 50, W * 0.5, H * 0.5, W * 0.7)
  grad.addColorStop(0, '#11564c')
  grad.addColorStop(1, '#0c3f39')
  g.fillStyle = grad
  g.fillRect(0, 0, W, H)

  // copper pours (lighter under the mask) with hatch
  g.save()
  const pours: [number, number, number, number][] = [
    [-6.6, -4.6, 3.2, 3.6],
    [3.2, 1.2, 3.4, 2.9],
    [-0.6, 3.9, 4.6, 0.8],
    [-6.6, 0.6, 2.4, 1.2],
  ]
  for (const [x, z, w, d] of pours) {
    g.fillStyle = 'rgba(30,120,100,0.22)'
    roundRect(g, X(x), Z(z), w * S, d * S, 18)
    g.fill()
    g.save()
    roundRect(g, X(x), Z(z), w * S, d * S, 18)
    g.clip()
    g.strokeStyle = 'rgba(80,170,140,0.09)'
    g.lineWidth = 2
    for (let i = -H; i < W; i += 18) {
      g.beginPath()
      g.moveTo(i, 0)
      g.lineTo(i + H, H)
      g.stroke()
    }
    g.restore()
  }
  g.restore()

  // speckle
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(255,255,255,${rnd() * 0.025})`
    g.fillRect(rnd() * W, rnd() * H, 2, 2)
  }

  // vias
  const via = (x: number, y: number, r = 5) => {
    g.fillStyle = '#c99a3e'
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#082824'
    g.beginPath()
    g.arc(x, y, r * 0.45, 0, Math.PI * 2)
    g.fill()
  }
  for (let c = 0; c < 26; c++) {
    const cx = rnd() * W
    const cy = rnd() * H
    const n = 4 + Math.floor(rnd() * 10)
    for (let i = 0; i < n; i++) via(cx + (i % 4) * 22, cy + Math.floor(i / 4) * 22, 4 + rnd() * 2)
  }
  // via fence along the edge
  for (let x = 90; x < W - 90; x += 34) {
    via(x, 34, 4)
    via(x, H - 34, 4)
  }

  // silkscreen
  const silk = '#e9f1ea'
  g.strokeStyle = silk
  g.fillStyle = silk
  g.lineWidth = 3
  const box = (x: number, z: number, w: number, d: number, label?: string, labelPos: 'tl' | 'bl' = 'tl') => {
    g.strokeRect(X(x - w / 2), Z(z - d / 2), w * S, d * S)
    if (label) {
      g.font = '600 26px "JetBrains Mono", monospace'
      g.textBaseline = labelPos === 'tl' ? 'bottom' : 'top'
      g.fillText(label, X(x - w / 2), labelPos === 'tl' ? Z(z - d / 2) - 6 : Z(z + d / 2) + 6)
    }
  }
  box(POS.cpu.x, POS.cpu.z, 2.75, 2.75, 'U1  CPU_SOCKET  AM-HD')
  RAM_X.forEach((x, i) => box(x, POS.ram.z, 0.3, RAM_LEN + 0.3, i === 0 ? 'DIMM' : undefined))
  g.font = '600 24px "JetBrains Mono", monospace'
  g.textBaseline = 'top'
  ;['A1', 'A2', 'B1', 'B2'].forEach((t, i) => g.fillText(t, X(RAM_X[i]) - 16, Z(POS.ram.z + RAM_LEN / 2 + 0.2) + 6))
  PCIE_Z.forEach((z, i) => box(POS.pcie.x, z, PCIE_LEN + 0.3, 0.3, `PCIE_${i + 1}  x16`, 'tl'))
  box(POS.pch.x, POS.pch.z, 1.4, 1.4, 'U7  PCH')
  box(POS.bios.x, POS.bios.z, 1.2, 0.9, 'U9  BIOS')
  box(POS.debug.x, POS.debug.z, 1.9, 1.6)
  box(POS.net.x, POS.net.z, 1.7, 1.2, 'ETH0  RJ45')
  box(POS.power.x, POS.power.z, 0.8, 2.3, 'ATX_PWR')

  // CMOS battery circle
  g.beginPath()
  g.arc(X(POS.cmos.x), Z(POS.cmos.z), 0.5 * S, 0, Math.PI * 2)
  g.stroke()
  g.font = '600 24px "JetBrains Mono", monospace'
  g.textBaseline = 'top'
  g.fillText('BAT1  CR2032  (+)', X(POS.cmos.x - 0.5), Z(POS.cmos.z + 0.55))

  // stack pad
  g.lineWidth = 4
  g.beginPath()
  g.arc(X(POS.stack.x), Z(POS.stack.z), 0.95 * S, 0, Math.PI * 2)
  g.stroke()
  g.setLineDash([12, 10])
  g.beginPath()
  g.arc(X(POS.stack.x), Z(POS.stack.z), 1.12 * S, 0, Math.PI * 2)
  g.stroke()
  g.setLineDash([])
  g.lineWidth = 3

  // reference designators near passives
  g.font = '500 20px "JetBrains Mono", monospace'
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W
    const y = rnd() * H
    const t = (rnd() > 0.5 ? 'C' : 'R') + Math.floor(rnd() * 400)
    g.globalAlpha = 0.75
    g.fillText(t, x, y)
  }
  g.globalAlpha = 1

  // hot warning
  g.font = '700 24px "JetBrains Mono", monospace'
  g.textBaseline = 'top'
  g.fillText('⚠ HOT · DO NOT TOUCH WHILE COMPILING', X(POS.cpu.x - 1.37), Z(POS.cpu.z + 1.45))

  // board title block (front-left)
  g.textBaseline = 'alphabetic'
  g.font = '800 64px "JetBrains Mono", monospace'
  g.fillText(`${profile.shortName}.SYS`, X(-5.85), Z(4.4))
  g.font = '600 26px "JetBrains Mono", monospace'
  g.fillText(`MB-2026 · REV 2.0 · ${profile.level.toUpperCase()}`, X(-5.85), Z(4.6))
  g.fillText(`DESIGNED & ASSEMBLED BY ${profile.name.toUpperCase()}`, X(-5.85), Z(4.78))

  // sticker: serial barcode (front-right)
  const sx = X(4.25),
    sy = Z(4.05),
    sw = 1.95 * S,
    sh = 0.62 * S
  g.fillStyle = '#f4f1ea'
  roundRect(g, sx, sy, sw, sh, 8)
  g.fill()
  g.fillStyle = '#16181d'
  let bx = sx + 18
  while (bx < sx + sw - 18) {
    const bw = 2 + Math.floor(rnd() * 5)
    if (rnd() > 0.35) g.fillRect(bx, sy + 14, bw, sh - 46)
    bx += bw + 2
  }
  g.font = '600 20px "JetBrains Mono", monospace'
  g.fillText('S/N 0xA5-2026-JR · HIRE-READY', sx + 18, sy + sh - 10)

  // QC sticker
  g.fillStyle = '#ff6a3d'
  g.beginPath()
  g.arc(X(3.75), Z(4.36), 0.3 * S, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#fff'
  g.font = '800 26px "JetBrains Mono", monospace'
  g.textAlign = 'center'
  g.fillText('QC', X(3.75), Z(4.33))
  g.font = '700 16px "JetBrains Mono", monospace'
  g.fillText('PASSED', X(3.75), Z(4.47))
  g.textAlign = 'left'

  // pin-1 markers / fiducials
  for (const [fx, fz] of [
    [-6.3, -1.2],
    [6.3, 2.6],
    [0.2, -4.4],
  ]) {
    g.fillStyle = '#e7b955'
    g.beginPath()
    g.arc(X(fx), Z(fz), 10, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = silk
    g.beginPath()
    g.arc(X(fx), Z(fz), 22, 0, Math.PI * 2)
    g.stroke()
  }

  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}

export function Board() {
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null)

  useEffect(() => {
    let alive = true
    Promise.all([
      document.fonts.load('600 26px "JetBrains Mono"'),
      document.fonts.load('800 64px "JetBrains Mono"'),
    ])
      .catch(() => null)
      .then(() => {
        if (!alive) return
        const t = paintBoard()
        M.pcbTop.map = t
        M.pcbTop.needsUpdate = true
        setTex(t)
      })
    return () => {
      alive = false
    }
  }, [])

  const slab = useMemo(() => {
    const geo = new THREE.ExtrudeGeometry(boardShape(true), {
      depth: BOARD.t,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.035,
      bevelSegments: 3,
      curveSegments: 16,
    })
    geo.rotateX(-Math.PI / 2)
    geo.translate(0, -BOARD.t - 0.035, 0)
    return geo
  }, [])

  const top = useMemo(() => {
    const geo = new THREE.ShapeGeometry(boardShape(true), 16)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position
    const uv = geo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + BOARD.w / 2) / BOARD.w, 1 - (pos.getZ(i) + BOARD.d / 2) / BOARD.d)
    }
    uv.needsUpdate = true
    geo.translate(0, 0.002, 0)
    return geo
  }, [])

  return (
    <group>
      <mesh geometry={slab} material={[M.pcbBottom, M.pcbSide]} castShadow receiveShadow />
      <mesh geometry={top} material={M.pcbTop} receiveShadow visible={!!tex} />
      {/* plated mounting holes */}
      {HOLES.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.004, z]} rotation-x={-Math.PI / 2} material={M.gold} receiveShadow>
          <ringGeometry args={[0.17, 0.3, 32]} />
        </mesh>
      ))}
    </group>
  )
}
