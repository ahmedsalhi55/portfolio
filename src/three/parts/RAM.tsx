import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { POS, RAM_LEN, RAM_X } from '../layout'
import { M } from '../materials'
import { FONT_MONO_BOLD, Hotspot } from './Common'
import { useStore } from '../../store'
import { profile } from '../../content/profile'

const STICK_H = 1.05
const SLOT_H = 0.16
const COLORS = ['#ff6a3d', '#ffc23d', '#3de0ff', '#a07bff']

function chipsGeometry() {
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 8; i++) {
    const z = -RAM_LEN / 2 + 0.35 + i * ((RAM_LEN - 0.7) / 7)
    for (const side of [-1, 1]) {
      const g = new THREE.BoxGeometry(0.03, 0.3, 0.38)
      g.translate(side * 0.035, SLOT_H + 0.32, z)
      parts.push(g)
    }
  }
  return mergeGeometries(parts)!
}

function Stick({ x, i }: { x: number; i: number }) {
  const entry = profile.journey[i]
  const selected = useStore((s) => s.selectedJourney === i && s.station === 'journey')
  const atJourney = useStore((s) => s.station === 'journey')
  const go = useStore((s) => s.go)
  const select = useStore((s) => s.selectJourney)
  const chips = useMemo(chipsGeometry, [])
  const bar = useRef<THREE.MeshStandardMaterial>(null)
  const pull = useRef<THREE.Group>(null)

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    if (bar.current) bar.current.emissiveIntensity = 0.85 + Math.sin(t * 2.4 - i * 0.9) * 0.45 + (selected ? 1.6 : 0)
    if (pull.current) pull.current.position.y = THREE.MathUtils.damp(pull.current.position.y, selected ? 0.55 : 0, 8, dt)
  })

  const content = (
    <group ref={pull}>
      {/* PCB */}
      <mesh position={[0, SLOT_H + STICK_H / 2 - 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.04, STICK_H, RAM_LEN - 0.1]} />
        <meshStandardMaterial color="#0f5a4e" roughness={0.6} />
      </mesh>
      <mesh geometry={chips} material={M.chip} castShadow />
      {/* heat spreaders */}
      {[-1, 1].map((side) => (
        <RoundedBox
          key={side}
          args={[0.035, STICK_H * 0.62, RAM_LEN - 0.05]}
          radius={0.012}
          position={[side * 0.06, SLOT_H + STICK_H * 0.62, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={i % 2 ? '#2b2f38' : '#d9dde3'} metalness={0.85} roughness={0.32} />
        </RoundedBox>
      ))}
      {/* light bar */}
      <mesh position={[0, SLOT_H + STICK_H - 0.02, 0]}>
        <boxGeometry args={[0.13, 0.07, RAM_LEN - 0.12]} />
        <meshStandardMaterial ref={bar} color="#111" emissive={COLORS[i % COLORS.length]} emissiveIntensity={2} toneMapped={false} />
      </mesh>
      {/* year printed on the spreader */}
      {entry && (
        <Text
          font={FONT_MONO_BOLD}
          fontSize={0.2}
          color={i % 2 ? '#e9f1ea' : '#14171f'}
          position={[0.08, SLOT_H + STICK_H * 0.62, 0]}
          rotation-y={Math.PI / 2}
          anchorX="center"
          anchorY="middle"
        >
          {entry.date}
        </Text>
      )}
    </group>
  )

  return (
    <group position={[x, 0, POS.ram.z]}>
      {/* slot + latches */}
      <RoundedBox args={[0.2, SLOT_H, RAM_LEN + 0.2]} radius={0.02} position={[0, SLOT_H / 2, 0]} material={M.plasticDark} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.22, 0.34, 0.12]} radius={0.02} position={[0, 0.17, s * (RAM_LEN / 2 + 0.12)]} material={M.plasticWhite} castShadow />
      ))}
      {entry && atJourney && (
        <Billboard position={[0, 1.55, RAM_LEN / 2 - 0.3]}>
          <Text font={FONT_MONO_BOLD} fontSize={0.16} color={COLORS[i % COLORS.length]} outlineWidth={0.012} outlineColor="#14171f" anchorX="center" anchorY="middle">
            {entry.date}
          </Text>
        </Billboard>
      )}
      {entry ? (
        <Hotspot
          id={`ram-${i}`}
          label={`${entry.date} · ${entry.title}`}
          sub={entry.place}
          labelY={1.75}
          lift={0.12}
          onSelect={() => {
            go('journey')
            select(i)
          }}
        >
          {content}
        </Hotspot>
      ) : (
        content
      )}
    </group>
  )
}

export function RAM() {
  return (
    <group>
      {RAM_X.map((x, i) => (
        <Stick key={i} x={x} i={i} />
      ))}
    </group>
  )
}
