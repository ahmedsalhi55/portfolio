import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { POS } from '../layout'
import { M } from '../materials'
import { Chip, FONT_MONO_BOLD, Hotspot } from './Common'
import { useStore } from '../../store'
import { sfx } from '../../audio/sfx'

/* ───────────── Network: RJ45 + USB + antenna (Contact) ───────────── */

function PingRings() {
  const pingTick = useStore((s) => s.pingTick)
  const rings = useRef<{ t: number; m: THREE.Mesh | null }[]>([0, 1, 2].map(() => ({ t: -1, m: null })))
  useEffect(() => {
    if (pingTick === 0) return
    rings.current.forEach((r, i) => (r.t = -i * 0.22))
  }, [pingTick])
  useFrame((_, dt) => {
    for (const r of rings.current) {
      if (!r.m) continue
      if (r.t > 1.2 || (r.t === -1 && pingTick === 0)) {
        r.m.visible = false
        continue
      }
      r.t += dt
      const k = Math.max(0, r.t)
      r.m.visible = r.t > 0 && r.t < 1.2
      r.m.scale.setScalar(0.2 + k * 3.2)
      ;(r.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - k / 1.2)
    }
  })
  return (
    <group position={[0, 1.75, 0]}>
      {rings.current.map((r, i) => (
        <mesh key={i} ref={(m) => (r.m = m)} rotation-x={-Math.PI / 2} visible={false}>
          <torusGeometry args={[0.3, 0.012, 6, 48]} />
          <meshBasicMaterial color={new THREE.Color('#3de0ff').multiplyScalar(2.5)} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

function Blink({ material, rate, phase = 0 }: { material: THREE.MeshStandardMaterial; rate: number; phase?: number }) {
  const ref = useRef<THREE.Mesh>(null)
  const mat = useMemo(() => material.clone(), [material])
  useFrame((state) => {
    const on = Math.sin(state.clock.elapsedTime * rate + phase) > 0.2 || Math.random() > 0.97
    mat.emissiveIntensity = on ? 4 : 0.3
  })
  return (
    <mesh ref={ref} material={mat}>
      <boxGeometry args={[0.09, 0.07, 0.03]} />
    </mesh>
  )
}

export function Network() {
  const go = useStore((s) => s.go)
  const ping = useStore((s) => s.ping)
  const station = useStore((s) => s.station)
  const tip = useRef<THREE.MeshStandardMaterial>(null)
  useFrame((state) => {
    if (tip.current) tip.current.emissiveIntensity = 2 + Math.max(0, Math.sin(state.clock.elapsedTime * 3)) * 5
  })
  const onSelect = () => {
    if (useStore.getState().station === 'contact') ping()
    else go('contact')
  }
  return (
    <group>
      <Hotspot id="net" label="ETH0 · RJ45" sub="Contact" position={POS.net.toArray()} labelY={1.3} onSelect={onSelect} active={station === 'contact'}>
        {/* RJ45 jack, opening faces +x (board edge) */}
        <RoundedBox args={[0.95, 0.78, 0.85]} radius={0.03} position={[0.3, 0.39, 0]} material={M.silver} castShadow receiveShadow />
        <mesh position={[0.78, 0.36, 0]}>
          <boxGeometry args={[0.02, 0.48, 0.56]} />
          <meshStandardMaterial color="#060607" roughness={0.9} />
        </mesh>
        <group position={[0.79, 0.68, 0]} rotation-y={Math.PI / 2}>
          <group position={[-0.2, 0, 0]}>
            <Blink material={M.ledGreen} rate={9} />
          </group>
          <group position={[0.2, 0, 0]}>
            <Blink material={M.ledOrange} rate={3.3} phase={1} />
          </group>
        </group>
        {/* stacked USB */}
        {[0, 1].map((k) => (
          <group key={k} position={[0.42, 0.18 + k * 0.32, -0.85]}>
            <RoundedBox args={[0.7, 0.26, 0.5]} radius={0.02} material={M.silver} castShadow />
            <mesh position={[0.36, 0, 0]}>
              <boxGeometry args={[0.02, 0.1, 0.36]} />
              <meshStandardMaterial color="#2463ff" roughness={0.5} />
            </mesh>
          </group>
        ))}
      </Hotspot>
      {/* antenna */}
      <Hotspot id="antenna" label="ANT0 · Wi-Fi" sub={station === 'contact' ? 'Click to ping' : 'Contact'} position={POS.antenna.toArray()} labelY={2.1} onSelect={onSelect}>
        <mesh position={[0, 0.1, 0]} material={M.silver} castShadow>
          <cylinderGeometry args={[0.16, 0.18, 0.2, 6]} />
        </mesh>
        <mesh position={[0, 0.24, 0]} material={M.rubber} castShadow>
          <cylinderGeometry args={[0.1, 0.12, 0.12, 16]} />
        </mesh>
        <mesh position={[0, 0.95, 0]} material={M.rubber} castShadow>
          <capsuleGeometry args={[0.065, 1.3, 6, 12]} />
        </mesh>
        <mesh position={[0, 1.72, 0]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshStandardMaterial ref={tip} color="#111" emissive="#3de0ff" emissiveIntensity={3} toneMapped={false} />
        </mesh>
        <PingRings />
      </Hotspot>
    </group>
  )
}

/* ───────────── BIOS chip + CMOS battery (hard reset easter egg) ───────────── */

export function Bios() {
  const go = useStore((s) => s.go)
  const cmosOut = useStore((s) => s.cmosOut)
  const setCmosOut = useStore((s) => s.setCmosOut)
  const unlock = useStore((s) => s.unlock)
  const reboot = useStore((s) => s.reboot)
  const coin = useRef<THREE.Group>(null)
  const vel = useRef(0)

  useFrame((_, dt) => {
    if (!coin.current) return
    if (cmosOut) {
      vel.current -= 12 * dt
      coin.current.position.y = Math.max(-6, coin.current.position.y + vel.current * dt)
      coin.current.rotation.x += dt * 9
      coin.current.position.x += dt * 1.3
    } else {
      coin.current.position.set(0, 0, 0)
      coin.current.rotation.set(0, 0, 0)
      vel.current = 0
    }
  })

  return (
    <group>
      <Hotspot id="bios" label="U9 · BIOS" sub="Reboot the intro" position={POS.bios.toArray()} labelY={0.7} onSelect={() => go('overview')}>
        <Chip w={1.0} d={0.62} pins={10} label="AS-BIOS" sub="2026 · v2.0" />
      </Hotspot>
      <group position={POS.cmos.toArray()}>
        {/* holder */}
        <mesh position={[0, 0.04, 0]} material={M.plasticBlack} receiveShadow castShadow>
          <cylinderGeometry args={[0.5, 0.5, 0.08, 40]} />
        </mesh>
        <Hotspot
          id="cmos"
          label="BAT1 · CR2032"
          sub="Do not remove!"
          labelY={0.6}
          lift={0.1}
          onSelect={() => {
            if (useStore.getState().cmosOut) return
            vel.current = 6
            setCmosOut(true)
            sfx.pop()
            unlock('cmos')
            setTimeout(reboot, 1400)
          }}
        >
          <group ref={coin}>
            <mesh position={[0, 0.13, 0]} material={M.silver} castShadow>
              <cylinderGeometry args={[0.42, 0.42, 0.09, 40]} />
            </mesh>
            <Text font={FONT_MONO_BOLD} fontSize={0.1} color="#6b7079" rotation-x={-Math.PI / 2} position={[0, 0.178, 0]} anchorX="center" anchorY="middle">
              {'+ CR2032 3V'}
            </Text>
          </group>
        </Hotspot>
      </group>
    </group>
  )
}

/* ───────────── PCH chipset with heatsink ───────────── */

function heatsinkGeometry(w: number, d: number, fins: number, h: number) {
  const parts: THREE.BufferGeometry[] = [new THREE.BoxGeometry(w, 0.06, d).translate(0, 0.03, 0)]
  for (let i = 0; i < fins; i++) {
    const x = -w / 2 + (i + 0.5) * (w / fins)
    parts.push(new THREE.BoxGeometry(0.035, h, d * 0.94).translate(x, 0.06 + h / 2, 0))
  }
  return mergeGeometries(parts)!
}

export function PCH() {
  const hs = useMemo(() => heatsinkGeometry(1.2, 1.2, 11, 0.32), [])
  return (
    <group position={POS.pch.toArray()}>
      <mesh position={[0, 0.06, 0]} geometry={hs} material={M.darkMetal} castShadow receiveShadow />
      <RoundedBox args={[0.6, 0.04, 0.34]} radius={0.01} position={[0, 0.46, 0]} castShadow>
        <meshStandardMaterial color="#ff6a3d" roughness={0.4} />
      </RoundedBox>
      <Text font={FONT_MONO_BOLD} fontSize={0.12} color="#14171f" rotation-x={-Math.PI / 2} position={[0, 0.482, 0]} anchorX="center" anchorY="middle">
        PCH
      </Text>
    </group>
  )
}

/* ───────────── ATX power connector + cable dangling into the void ───────────── */

export function Power() {
  const cables = useMemo(() => {
    const colors = ['#f2c230', '#151515', '#d63a2f', '#f2c230', '#151515', '#ff7a1a', '#2f9e44', '#151515', '#2463ff', '#e8e8e8']
    return colors.map((c, i) => {
      const off = (i - colors.length / 2) * 0.075
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.18, 0.3, off * 1.6),
        new THREE.Vector3(0.45, 0.42, off * 1.4),
        new THREE.Vector3(0.85, 0.2, off * 1.1 + 0.1),
        new THREE.Vector3(1.0, -0.6, off + 0.25),
        new THREE.Vector3(1.05, -1.9, off * 0.8 + 0.5),
        new THREE.Vector3(1.4, -3.6, off * 0.6 + 0.9),
      ])
      return { color: c, geo: new THREE.TubeGeometry(curve, 48, 0.032, 6, false) }
    })
  }, [])
  return (
    <group position={POS.power.toArray()}>
      <RoundedBox args={[0.55, 0.42, 2.15]} radius={0.03} position={[0, 0.21, 0]} material={M.plasticWhite} castShadow receiveShadow />
      <RoundedBox args={[0.36, 0.3, 2.0]} radius={0.03} position={[0.16, 0.36, 0]} material={M.plasticBlack} castShadow />
      {cables.map((c, i) => (
        <mesh key={i} geometry={c.geo} castShadow>
          <meshStandardMaterial color={c.color} roughness={0.55} />
        </mesh>
      ))}
    </group>
  )
}

/* ───────────── JTAG debug header + logic analyzer (Debug) ───────────── */

function useScope() {
  return useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = 512
    cv.height = 256
    const g = cv.getContext('2d')!
    g.fillStyle = '#04110c'
    g.fillRect(0, 0, 512, 256)
    const colors = ['#5dff8a', '#3de0ff', '#ffc23d', '#ff6a3d']
    colors.forEach((c, row) => {
      g.strokeStyle = c
      g.lineWidth = 4
      g.beginPath()
      let y = 30 + row * 60
      let hi = false
      g.moveTo(0, y + 30)
      for (let x = 0; x <= 512; x += 16 + ((row * 7 + x) % 3) * 16) {
        g.lineTo(x, hi ? y : y + 30)
        hi = Math.random() > 0.5
        g.lineTo(x, hi ? y : y + 30)
      }
      g.lineTo(512, hi ? y : y + 30)
      g.stroke()
      y += 60
    })
    const t = new THREE.CanvasTexture(cv)
    t.wrapS = THREE.RepeatWrapping
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
}

export function DebugStation() {
  const go = useStore((s) => s.go)
  const station = useStore((s) => s.station)
  const scope = useScope()
  useFrame((_, dt) => {
    scope.offset.x += dt * 0.15
  })
  const probes = useMemo(() => {
    const colors = ['#5dff8a', '#3de0ff', '#ffc23d', '#ff6a3d']
    return colors.map((c, i) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.35, 0.3, -0.25 + i * 0.12),
        new THREE.Vector3(0.0, 0.7, -0.2 + i * 0.1),
        new THREE.Vector3(-0.45, 0.5, -0.35 + i * 0.06),
        new THREE.Vector3(-0.62, 0.22, -0.44 + i * 0.12),
      ])
      return { c, geo: new THREE.TubeGeometry(curve, 32, 0.022, 6, false), end: curve.getPoint(1) }
    })
  }, [])
  const header = useMemo(() => {
    const parts: THREE.BufferGeometry[] = []
    for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) parts.push(new THREE.BoxGeometry(0.03, 0.26, 0.03).translate(-0.62 + r * 0.1, 0.13, -0.5 + i * 0.1))
    return mergeGeometries(parts)!
  }, [])
  return (
    <Hotspot id="debug" label="J_DBG · Logic analyzer" sub="Debug mini-game" position={POS.debug.toArray()} labelY={1.2} onSelect={() => go('debug')} active={station === 'debug'}>
      <mesh position={[-0.57, 0.05, -0.15]} material={M.plasticBlack} castShadow>
        <boxGeometry args={[0.22, 0.1, 0.85]} />
      </mesh>
      <mesh geometry={header} material={M.gold} castShadow />
      {/* analyzer body */}
      <RoundedBox args={[0.9, 0.3, 0.7]} radius={0.06} position={[0.35, 0.15, 0.1]} castShadow receiveShadow>
        <meshStandardMaterial color="#e9e3d6" roughness={0.6} />
      </RoundedBox>
      <mesh position={[0.35, 0.305, 0.08]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.7, 0.4]} />
        <meshBasicMaterial map={scope} toneMapped={false} />
      </mesh>
      <Text font={FONT_MONO_BOLD} fontSize={0.06} color="#14171f" rotation-x={-Math.PI / 2} position={[0.35, 0.305, 0.37]} anchorX="center">
        LOGIC-8 · 24MHz
      </Text>
      {probes.map((p, i) => (
        <group key={i}>
          <mesh geometry={p.geo} castShadow>
            <meshStandardMaterial color={p.c} roughness={0.5} />
          </mesh>
          <mesh position={p.end} castShadow>
            <boxGeometry args={[0.08, 0.12, 0.08]} />
            <meshStandardMaterial color={p.c} roughness={0.5} />
          </mesh>
        </group>
      ))}
    </Hotspot>
  )
}

/* ───────────── Rubber duck (rubber-duck debugging) ───────────── */

const DUCK_LINES = [
  'Quack. Have you tried explaining it line by line?',
  'Quack. Is it plugged in? Is the container running?',
  'Quack. It works on my machine. Ship the machine?',
  'Quack. Read the error message. Slowly. Again.',
  'Quack. Off-by-one? Off-by-one.',
  "Quack. It's always DNS.",
]

export function Duck({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null)
  const [line, setLine] = useState<string | null>(null)
  const squeeze = useRef(0)
  const count = useRef(0)
  const unlock = useStore((s) => s.unlock)
  useFrame((state, dt) => {
    if (!ref.current) return
    squeeze.current = Math.max(0, squeeze.current - dt * 4)
    const s = 1 - squeeze.current * 0.25
    ref.current.scale.set(1 + squeeze.current * 0.15, s, 1 + squeeze.current * 0.15)
    ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.6) * 0.4 - 0.6
  })
  return (
    <group position={position}>
      <Hotspot
        id="duck"
        label="Debug duck"
        sub="Talk to it"
        labelY={0.75}
        onSelect={() => {
          squeeze.current = 1
          sfx.pop()
          setLine(DUCK_LINES[count.current % DUCK_LINES.length])
          count.current++
          if (count.current >= 3) unlock('duck')
          window.setTimeout(() => setLine(null), 2600)
        }}
      >
        <group ref={ref}>
          <mesh position={[0, 0.17, 0]} scale={[1, 0.75, 1.25]} castShadow>
            <sphereGeometry args={[0.22, 24, 16]} />
            <meshStandardMaterial color="#ffd23d" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.38, 0.12]} castShadow>
            <sphereGeometry args={[0.14, 24, 16]} />
            <meshStandardMaterial color="#ffd23d" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.36, 0.27]} scale={[1.2, 0.45, 1]} castShadow>
            <sphereGeometry args={[0.07, 16, 12]} />
            <meshStandardMaterial color="#ff7a1a" roughness={0.4} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.07, 0.43, 0.23]}>
              <sphereGeometry args={[0.022, 10, 10]} />
              <meshStandardMaterial color="#111" roughness={0.2} />
            </mesh>
          ))}
          <mesh position={[0, 0.25, -0.26]} rotation-x={0.7} castShadow>
            <coneGeometry args={[0.07, 0.14, 12]} />
            <meshStandardMaterial color="#ffd23d" roughness={0.35} />
          </mesh>
        </group>
      </Hotspot>
      {line && (
        <Html position={[0, 0.9, 0]} center zIndexRange={[9, 0]} style={{ pointerEvents: 'none' }}>
          <div className="bubble">{line}</div>
        </Html>
      )}
    </group>
  )
}
