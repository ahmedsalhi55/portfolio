import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PCIE_LEN, PCIE_Z, POS } from '../layout'
import { M } from '../materials'
import { FONT_DISPLAY, FONT_MONO, Hotspot } from './Common'
import { useStore } from '../../store'
import { profile, type Project } from '../../content/profile'

const CARD_H = 0.95
const SLOT_H = 0.14

function fanBlades() {
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 11; i++) {
    const g = new THREE.BoxGeometry(0.26, 0.012, 0.09)
    g.translate(0.17, 0, 0)
    g.rotateX(0.5)
    g.rotateY((i / 11) * Math.PI * 2)
    parts.push(g)
  }
  const m = mergeGeometries(parts)!
  m.rotateX(Math.PI / 2)
  return m
}

function CardFan({ x, speed }: { x: number; speed: number }) {
  const ref = useRef<THREE.Group>(null)
  const blades = useMemo(fanBlades, [])
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.z -= dt * speed
  })
  return (
    <group position={[x, 0, 0.125]}>
      <mesh>
        <torusGeometry args={[0.34, 0.025, 8, 40]} />
        <meshStandardMaterial color="#14161b" roughness={0.5} />
      </mesh>
      <group ref={ref}>
        <mesh geometry={blades} material={M.plasticBlack} />
        <mesh rotation-x={Math.PI / 2} material={M.plasticBlack}>
          <cylinderGeometry args={[0.09, 0.09, 0.03, 20]} />
        </mesh>
      </group>
    </group>
  )
}

/** silver medal hanging on a prize-winning card */
function Medal({ label }: { label: string }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (ref.current) ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.6) * 0.08
  })
  return (
    <group ref={ref} position={[0.1, 0.42, 0.13]}>
      {/* ribbon */}
      <mesh position={[-0.045, -0.11, 0]} rotation-z={0.22}>
        <boxGeometry args={[0.07, 0.24, 0.01]} />
        <meshStandardMaterial color="#13a9c6" roughness={0.6} />
      </mesh>
      <mesh position={[0.045, -0.11, 0.004]} rotation-z={-0.22}>
        <boxGeometry args={[0.07, 0.24, 0.01]} />
        <meshStandardMaterial color="#ff6a3d" roughness={0.6} />
      </mesh>
      {/* disc */}
      <mesh position={[0, -0.33, 0.02]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.135, 0.135, 0.03, 32]} />
        <meshStandardMaterial color="#eef1f5" metalness={0.45} roughness={0.28} emissive="#8d96a3" emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, -0.33, 0.037]}>
        <ringGeometry args={[0.1, 0.115, 32]} />
        <meshStandardMaterial color="#b4bcc8" metalness={0.5} roughness={0.3} />
      </mesh>
      <Text font={FONT_DISPLAY} fontSize={0.13} color="#5b6472" position={[0, -0.325, 0.04]} anchorX="center" anchorY="middle">
        2
      </Text>
      <Text font={FONT_MONO} fontSize={0.04} color="#ffffff" position={[0, -0.52, 0.02]} anchorX="center" anchorY="middle" maxWidth={0.62} textAlign="center">
        {label.toUpperCase()}
      </Text>
    </group>
  )
}

function Card({ project, z, index }: { project: Project; z: number; index: number }) {
  const selected = useStore((s) => s.selectedProject === project.id && s.station === 'projects')
  const go = useStore((s) => s.go)
  const select = useStore((s) => s.selectProject)
  const pull = useRef<THREE.Group>(null)
  const glow = useRef<THREE.MeshStandardMaterial>(null)
  const color = useMemo(() => new THREE.Color(project.color), [project.color])

  useFrame((state, dt) => {
    if (pull.current) {
      pull.current.position.y = THREE.MathUtils.damp(pull.current.position.y, selected ? 0.75 : 0, 7, dt)
      pull.current.rotation.x = THREE.MathUtils.damp(pull.current.rotation.x, selected ? -0.18 : 0, 7, dt)
    }
    if (glow.current) glow.current.emissiveIntensity = 1.4 + Math.sin(state.clock.elapsedTime * 2 + index) * 0.6 + (selected ? 2 : 0)
  })

  return (
    <group position={[POS.pcie.x, 0, z]}>
      {/* slot */}
      <RoundedBox args={[PCIE_LEN * 0.62, SLOT_H, 0.2]} radius={0.02} position={[0.5, SLOT_H / 2, 0]} material={M.plasticDark} castShadow receiveShadow />
      <Hotspot
        id={`card-${project.id}`}
        label={project.name}
        sub={project.tagline}
        labelY={1.65}
        lift={0.14}
        onSelect={() => {
          go('projects')
          select(project.id)
        }}
      >
        <group ref={pull}>
          {/* PCB */}
          <mesh position={[0, SLOT_H + CARD_H / 2, -0.06]} castShadow receiveShadow>
            <boxGeometry args={[PCIE_LEN, CARD_H, 0.04]} />
            <meshStandardMaterial color="#0f4a43" roughness={0.6} />
          </mesh>
          {/* gold fingers */}
          <mesh position={[0.5, SLOT_H + 0.02, -0.06]} material={M.gold}>
            <boxGeometry args={[PCIE_LEN * 0.6, 0.06, 0.045]} />
          </mesh>
          {/* backplate */}
          <RoundedBox args={[PCIE_LEN - 0.1, CARD_H - 0.08, 0.03]} radius={0.01} position={[0, SLOT_H + CARD_H / 2, -0.1]} material={M.darkMetal} castShadow />
          {/* bracket */}
          <mesh position={[-PCIE_LEN / 2 - 0.02, SLOT_H + CARD_H / 2 + 0.05, 0]} material={M.silver} castShadow>
            <boxGeometry args={[0.03, CARD_H + 0.25, 0.32]} />
          </mesh>
          {/* shroud */}
          <RoundedBox args={[PCIE_LEN - 0.2, CARD_H - 0.12, 0.2]} radius={0.05} smoothness={4} position={[0.05, SLOT_H + CARD_H / 2 + 0.01, 0.02]} castShadow receiveShadow>
            <meshStandardMaterial color={color} roughness={0.42} metalness={0.15} />
          </RoundedBox>
          {/* glow strip on top edge */}
          <mesh position={[0.05, SLOT_H + CARD_H - 0.04, 0.02]}>
            <boxGeometry args={[PCIE_LEN - 0.5, 0.025, 0.12]} />
            <meshStandardMaterial ref={glow} color="#111" emissive={color} emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
          {/* fans + name on the face */}
          <group position={[0.05, SLOT_H + CARD_H / 2 + 0.01, 0.02]}>
            {project.award && <Medal label={project.award} />}
            <CardFan x={0.85} speed={4 + index} />
            <CardFan x={1.65} speed={5 + index} />
            <Text font={FONT_DISPLAY} fontSize={0.2} color="#ffffff" anchorX="left" anchorY="middle" position={[-1.95, 0.1, 0.105]} maxWidth={2.3}>
              {project.name.toUpperCase()}
            </Text>
            <Text font={FONT_MONO} fontSize={0.075} color="#ffffffcc" anchorX="left" anchorY="middle" position={[-1.95, -0.14, 0.105]} maxWidth={2.2}>
              {`${project.year} · ${project.stack.filter((s) => s !== 'TODO').slice(0, 3).join(' · ')}`}
            </Text>
          </group>
        </group>
      </Hotspot>
    </group>
  )
}

export function PCIeCards() {
  return (
    <group>
      {profile.projects.slice(0, PCIE_Z.length).map((p, i) => (
        <Card key={p.id} project={p} z={PCIE_Z[PCIE_Z.length - 1 - i]} index={i} />
      ))}
    </group>
  )
}
