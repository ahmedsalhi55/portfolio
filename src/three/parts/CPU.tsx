import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { POS } from '../layout'
import { M } from '../materials'
import { FONT_MONO_BOLD, Hotspot, isClick } from './Common'
import { fanState, useStore } from '../../store'
import { sfx } from '../../audio/sfx'

const FIN_COUNT = 16
const FIN_Y0 = 0.42
const FIN_GAP = 0.042

function finsGeometry() {
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < FIN_COUNT; i++) {
    const g = new THREE.BoxGeometry(1.95, 0.018, 1.75)
    g.translate(0, FIN_Y0 + i * FIN_GAP, 0)
    parts.push(g)
  }
  return mergeGeometries(parts)!
}

function heatPipesGeometry() {
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 4; i++) {
    const x = -0.45 + i * 0.3
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, 0.3, 0),
        new THREE.Vector3(x, 0.32, side * 0.6),
        new THREE.Vector3(x, 0.45, side * 1.0),
        new THREE.Vector3(x, 0.8, side * 1.02),
        new THREE.Vector3(x, 1.1, side * 0.96),
      ])
      parts.push(new THREE.TubeGeometry(curve, 24, 0.045, 8, false))
    }
  }
  return mergeGeometries(parts)!
}

function bladesGeometry() {
  const parts: THREE.BufferGeometry[] = []
  const n = 9
  for (let i = 0; i < n; i++) {
    const g = new THREE.BoxGeometry(0.62, 0.012, 0.22)
    g.translate(0.45, 0, 0)
    g.rotateX(0.38)
    g.rotateY((i / n) * Math.PI * 2)
    parts.push(g)
  }
  return mergeGeometries(parts)!
}

export function CPU() {
  const go = useStore((s) => s.go)
  const station = useStore((s) => s.station)
  const unlock = useStore((s) => s.unlock)
  const toast = useStore((s) => s.toast)
  const fins = useMemo(finsGeometry, [])
  const pipes = useMemo(heatPipesGeometry, [])
  const blades = useMemo(bladesGeometry, [])
  const rotor = useRef<THREE.Group>(null)
  const ring = useRef<THREE.MeshStandardMaterial>(null)
  const readout = useRef<HTMLDivElement>(null)
  const ringColor = useMemo(() => new THREE.Color(), [])
  const cool = useMemo(() => new THREE.Color('#3de0ff'), [])
  const warm = useMemo(() => new THREE.Color('#ff6a3d'), [])
  const hot = useMemo(() => new THREE.Color('#ff1f3d'), [])

  useFrame((state, dt) => {
    // overclock decays back to stock
    fanState.boost = Math.max(0, fanState.boost - dt * 0.09)
    if (fanState.throttled && fanState.boost < 0.5) fanState.throttled = false
    const b = fanState.boost
    sfx.fan(b)
    if (rotor.current) rotor.current.rotation.y -= dt * (3 + b * 38)
    if (ring.current) {
      if (b < 0.5) ringColor.copy(cool).lerp(warm, b * 2)
      else ringColor.copy(warm).lerp(hot, (b - 0.5) * 2)
      ring.current.emissive.copy(ringColor)
      const flicker = fanState.throttled ? 0.6 + Math.sin(state.clock.elapsedTime * 30) * 0.4 : 1
      ring.current.emissiveIntensity = (2.2 + b * 4) * flicker
    }
    if (readout.current) {
      const ghz = (3.6 + b * 2.4).toFixed(2)
      const temp = Math.round(38 + b * 62)
      readout.current.textContent = `${ghz} GHz · ${temp}°C · ${Math.round(900 + b * 4100)} RPM${fanState.throttled ? ' · THROTTLING' : ''}`
      readout.current.dataset.hot = String(b > 0.7)
    }
  })

  const overclock = () => {
    fanState.boost = Math.min(1, fanState.boost + 0.14)
    sfx.click()
    if (fanState.boost >= 0.99 && !fanState.throttled) {
      fanState.throttled = true
      sfx.alarm()
      toast('THERMAL THROTTLE', 'CPU hit 100°C. Maybe hire someone to fix the cooling?')
      unlock('overclock')
    }
  }

  return (
    <group position={POS.cpu.toArray()}>
      <Hotspot id="cpu" label="U1 · CPU" sub="About me" labelY={1.75} onSelect={() => go('about')} active={station === 'about'}>
        {/* socket */}
        <RoundedBox args={[2.6, 0.1, 2.6]} radius={0.03} position={[0, 0.05, 0]} material={M.plasticDark} castShadow receiveShadow />
        <mesh position={[-1.42, 0.08, 0.2]} rotation-x={Math.PI / 2} material={M.silver} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 2.2, 8]} />
        </mesh>
        {/* IHS + cooler base */}
        <RoundedBox args={[1.9, 0.1, 1.9]} radius={0.03} position={[0, 0.15, 0]} material={M.silver} castShadow />
        <RoundedBox args={[1.5, 0.16, 1.5]} radius={0.03} position={[0, 0.28, 0]} material={M.copper} castShadow />
        <mesh geometry={pipes} material={M.copper} castShadow />
        <mesh geometry={fins} material={M.alu} castShadow receiveShadow />
        {/* fan */}
        <group position={[0, 1.18, 0]}>
          <RoundedBox args={[2.0, 0.16, 0.16]} radius={0.04} position={[0, 0, 0.92]} material={M.plasticBlack} castShadow />
          <RoundedBox args={[2.0, 0.16, 0.16]} radius={0.04} position={[0, 0, -0.92]} material={M.plasticBlack} castShadow />
          <RoundedBox args={[0.16, 0.16, 2.0]} radius={0.04} position={[0.92, 0, 0]} material={M.plasticBlack} castShadow />
          <RoundedBox args={[0.16, 0.16, 2.0]} radius={0.04} position={[-0.92, 0, 0]} material={M.plasticBlack} castShadow />
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.0, 0]}>
            <torusGeometry args={[0.86, 0.022, 8, 64]} />
            <meshStandardMaterial ref={ring} color="#111" emissive="#3de0ff" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
          <group
            ref={rotor}
            onClick={(e) => {
              const s = useStore.getState()
              // first click from afar just flies to the CPU (bubbles to the Hotspot)
              if (!isClick(e) || s.game !== 'none' || s.station !== 'about') return
              e.stopPropagation()
              overclock()
            }}
          >
            <mesh geometry={blades} material={M.plasticBlack} castShadow />
            <mesh material={M.plasticBlack} castShadow>
              <cylinderGeometry args={[0.24, 0.24, 0.1, 24]} />
            </mesh>
            <mesh position={[0, 0.052, 0]} rotation-x={-Math.PI / 2}>
              <circleGeometry args={[0.2, 32]} />
              <meshStandardMaterial color="#ff6a3d" roughness={0.5} />
            </mesh>
            <Text font={FONT_MONO_BOLD} fontSize={0.11} color="#14171f" rotation-x={-Math.PI / 2} position={[0, 0.054, 0]} anchorX="center" anchorY="middle">
              AS
            </Text>
          </group>
        </group>
      </Hotspot>
      {station === 'about' && (
        <Html position={[0, 1.65, 1.15]} center zIndexRange={[9, 0]} style={{ pointerEvents: 'none' }}>
          <div className="readout" ref={readout} />
        </Html>
      )}
    </group>
  )
}
