import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Html, RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useStore } from '../../store'
import { M } from '../materials'

export const FONT_MONO = '/fonts/mono.woff'
export const FONT_MONO_BOLD = '/fonts/mono-bold.woff'
export const FONT_DISPLAY = '/fonts/grotesk-bold.woff'

/** true when the pointer barely moved between down and up (so a drag isn't a click) */
export const isClick = (e: ThreeEvent<MouseEvent>) => e.delta < 6

type HotspotProps = {
  id: string
  label: string
  sub?: string
  onSelect?: (e: ThreeEvent<MouseEvent>) => void
  children: ReactNode
  lift?: number
  labelY?: number
  position?: [number, number, number]
  active?: boolean
  disabled?: boolean
}

/** Hover-lift + floating tag + click-to-select wrapper for any component */
export function Hotspot({ id, label, sub, onSelect, children, lift = 0.07, labelY = 1.2, position, active, disabled }: HotspotProps) {
  const ref = useRef<THREE.Group>(null)
  const hovered = useStore((s) => s.hovered === id)
  const setHovered = useStore((s) => s.setHovered)
  const game = useStore((s) => s.game)
  const inert = disabled || game !== 'none'

  useFrame((_, dt) => {
    if (!ref.current) return
    const target = (hovered && !inert ? lift : 0) + (active ? lift * 0.6 : 0)
    ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, target, 12, dt)
  })

  return (
    <group position={position}>
      <group
        ref={ref}
        onPointerOver={(e) => {
          if (inert) return
          e.stopPropagation()
          setHovered(id)
        }}
        onPointerOut={() => {
          if (useStore.getState().hovered === id) setHovered(null)
        }}
        onClick={(e) => {
          if (inert || !isClick(e)) return
          e.stopPropagation()
          onSelect?.(e)
        }}
      >
        {children}
      </group>
      {hovered && !inert && (
        <Html position={[0, labelY, 0]} center zIndexRange={[9, 0]} style={{ pointerEvents: 'none' }}>
          <div className="tag3d">
            <span className="tag3d-dot" />
            <b>{label}</b>
            {sub && <em>{sub}</em>}
          </div>
        </Html>
      )}
    </group>
  )
}

/** Gull-wing legs along the long sides of an IC, merged into one geometry */
function legsGeometry(w: number, d: number, n: number, sides: 2 | 4) {
  const parts: THREE.BufferGeometry[] = []
  const legW = Math.min(0.05, (w / n) * 0.5)
  const add = (x: number, z: number, rotY: number) => {
    const g = new THREE.BoxGeometry(legW, 0.03, 0.12)
    g.translate(0, 0.015, 0.06)
    g.rotateY(rotY)
    g.translate(x, 0, z)
    parts.push(g)
  }
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const x = -w / 2 + t * w
    add(x, d / 2 - 0.02, 0)
    add(x, -d / 2 + 0.02, Math.PI)
    if (sides === 4) {
      const z = -d / 2 + t * d
      add(w / 2 - 0.02, z, Math.PI / 2)
      add(-w / 2 + 0.02, z, -Math.PI / 2)
    }
  }
  return mergeGeometries(parts)!
}

type ChipProps = {
  w: number
  d: number
  h?: number
  pins?: number
  sides?: 2 | 4
  label?: string
  sub?: string
  position?: [number, number, number]
  rotation?: [number, number, number]
}

export function Chip({ w, d, h = 0.12, pins = 8, sides = 2, label, sub, position, rotation }: ChipProps) {
  const legs = useMemo(() => legsGeometry(w, d, pins, sides), [w, d, pins, sides])
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={legs} material={M.silver} castShadow />
      <RoundedBox args={[w, h, d]} radius={Math.min(0.03, h / 3)} smoothness={3} position={[0, h / 2 + 0.01, 0]} castShadow receiveShadow material={M.chip} />
      <mesh position={[-w / 2 + 0.09, h + 0.012, -d / 2 + 0.09]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.03, 16]} />
        <meshStandardMaterial color="#3a3d45" />
      </mesh>
      {label && (
        <Text
          font={FONT_MONO_BOLD}
          fontSize={Math.min(0.11, w * 0.11)}
          color="#c9ccd3"
          anchorX="center"
          anchorY="middle"
          rotation-x={-Math.PI / 2}
          position={[0, h + 0.013, sub ? -Math.min(0.06, d * 0.12) : 0]}
        >
          {label}
        </Text>
      )}
      {sub && (
        <Text
          font={FONT_MONO}
          fontSize={Math.min(0.065, w * 0.07)}
          color="#8a8f99"
          anchorX="center"
          anchorY="middle"
          rotation-x={-Math.PI / 2}
          position={[0, h + 0.013, Math.min(0.08, d * 0.16)]}
        >
          {sub}
        </Text>
      )}
    </group>
  )
}

/** Silkscreen-style flat label printed on the board */
export function BoardLabel({
  children,
  position,
  size = 0.22,
  color = '#e9f1ea',
  rotation = 0,
  anchorX = 'left',
  bold = true,
}: {
  children: string
  position: [number, number, number]
  size?: number
  color?: string
  rotation?: number
  anchorX?: 'left' | 'center' | 'right'
  bold?: boolean
}) {
  return (
    <Text
      font={bold ? FONT_MONO_BOLD : FONT_MONO}
      fontSize={size}
      color={color}
      anchorX={anchorX}
      anchorY="middle"
      rotation={[-Math.PI / 2, 0, rotation]}
      position={position}
      letterSpacing={0.04}
    >
      {children}
    </Text>
  )
}
