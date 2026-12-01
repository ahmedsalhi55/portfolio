import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Grid, Lightformer } from '@react-three/drei'
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { Board } from './Board'
import { Traces } from './Traces'
import { CPU } from './parts/CPU'
import { RAM } from './parts/RAM'
import { PCIeCards } from './parts/PCIeCards'
import { Bios, DebugStation, Duck, Network, PCH, Power } from './parts/Peripherals'
import { Debris, Passives } from './parts/Passives'
import { Display } from './parts/Display'
import { BoardLabel } from './parts/Common'
import { StackGame } from './games/StackGame'
import { BugHunt } from './games/BugHunt'
import { CameraRig } from './CameraRig'
import { DAY_NIGHT, M } from './materials'
import { nightFactor, useStore, type StationId } from '../store'

/* ───────────── night/day easing for shared materials + lights ───────────── */

function NightDriver({ lights }: { lights: React.RefObject<{ hemi: THREE.HemisphereLight | null; key: THREE.DirectionalLight | null; fill: THREE.DirectionalLight | null; glow: THREE.PointLight | null; rim: THREE.PointLight | null }> }) {
  const night = useStore((s) => s.night)
  useFrame((_, dt) => {
    const n = (nightFactor.current = THREE.MathUtils.damp(nightFactor.current, night ? 1 : 0, 3, dt))
    M.pcbTop.color.copy(DAY_NIGHT.pcbTop[0] as THREE.Color).lerp(DAY_NIGHT.pcbTop[1] as THREE.Color, n)
    M.pcbSide.color.copy(DAY_NIGHT.pcbSide[0] as THREE.Color).lerp(DAY_NIGHT.pcbSide[1] as THREE.Color, n)
    M.trace.emissiveIntensity = THREE.MathUtils.lerp(0, 1.35, n)
    const led = THREE.MathUtils.lerp(2, 5, n)
    M.ledCyan.emissiveIntensity = led
    const L = lights.current
    if (!L) return
    if (L.hemi) L.hemi.intensity = THREE.MathUtils.lerp(1.15, 0.12, n)
    if (L.key) L.key.intensity = THREE.MathUtils.lerp(2.6, 0.35, n)
    if (L.fill) L.fill.intensity = THREE.MathUtils.lerp(0.7, 0.25, n)
    if (L.glow) L.glow.intensity = THREE.MathUtils.lerp(0, 18, n)
    if (L.rim) L.rim.intensity = THREE.MathUtils.lerp(0, 14, n)
  })
  return null
}

/* ───────────── gradient sky dome ───────────── */

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    uNight: { value: 0 },
    dayTop: { value: new THREE.Color('#f4eee4') },
    dayBottom: { value: new THREE.Color('#d8ccb8') },
    nightTop: { value: new THREE.Color('#0b1222') },
    nightBottom: { value: new THREE.Color('#020306') },
  },
  vertexShader: /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform float uNight;
    uniform vec3 dayTop, dayBottom, nightTop, nightBottom;
    varying vec3 vDir;
    void main() {
      float h = smoothstep(-0.6, 0.7, vDir.y);
      vec3 day = mix(dayBottom, dayTop, h);
      vec3 night = mix(nightBottom, nightTop, h);
      gl_FragColor = vec4(mix(day, night, uNight), 1.0);
      #include <colorspace_fragment>
    }`,
})

function Sky() {
  useFrame(() => {
    skyMat.uniforms.uNight.value = nightFactor.current
  })
  return (
    <mesh material={skyMat} renderOrder={-1}>
      <sphereGeometry args={[80, 32, 16]} />
    </mesh>
  )
}

/* ───────────── soft shadow under the floating board ───────────── */

function BlobShadow() {
  const ref = useRef<THREE.Mesh>(null)
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 512
    const g = c.getContext('2d')!
    g.filter = 'blur(38px)'
    g.fillStyle = 'rgba(20,14,8,0.9)'
    g.beginPath()
    g.roundRect(96, 128, 320, 256, 60)
    g.fill()
    const t = new THREE.CanvasTexture(c)
    return t
  }, [])
  useFrame((state) => {
    if (!ref.current) return
    const bob = Math.sin(state.clock.elapsedTime * 0.7) * 0.05
    const m = ref.current.material as THREE.MeshBasicMaterial
    m.opacity = (0.42 + nightFactor.current * 0.25) * (1 - bob * 2)
    ref.current.scale.setScalar(1 + bob * 0.6)
  })
  return (
    <mesh ref={ref} position={[0, -2.99, 0]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[22, 22]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

/* ───────────── station labels printed on the board ───────────── */

const LABELS: { s: StationId; text: string; pos: [number, number, number]; rot?: number; anchor?: 'left' | 'center' }[] = [
  { s: 'about', text: '01 / ABOUT', pos: [-2.82, 0.006, -0.9], rot: Math.PI / 2, anchor: 'center' },
  { s: 'projects', text: '02 / PROJECTS', pos: [-2.05, 0.006, 4.4] },
  { s: 'skills', text: '03 / SKILLS', pos: [-6.25, 0.006, 3.62] },
  { s: 'journey', text: '04 / JOURNEY', pos: [1.75, 0.006, 1.75] },
  { s: 'debug', text: '05 / DEBUG', pos: [3.85, 0.006, 2.0] },
  { s: 'contact', text: '06 / CONTACT', pos: [3.6, 0.006, -4.5] },
]

function StationLabels() {
  const station = useStore((s) => s.station)
  return (
    <group>
      {LABELS.map((l) => (
        <BoardLabel key={l.s} position={l.pos} rotation={l.rot} anchorX={l.anchor} size={0.2} color={station === l.s ? '#ff8a5c' : '#e9f1ea'}>
          {l.text}
        </BoardLabel>
      ))}
    </group>
  )
}

/* ───────────── the floating world ───────────── */

function World() {
  const ref = useRef<THREE.Group>(null)
  const shakeTick = useStore((s) => s.shakeTick)
  const shakeUntil = useRef(0)
  useEffect(() => {
    if (shakeTick) shakeUntil.current = performance.now() + 380
  }, [shakeTick])
  useFrame((state) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime
    const shaking = performance.now() < shakeUntil.current
    ref.current.position.set(shaking ? (Math.random() - 0.5) * 0.12 : 0, Math.sin(t * 0.7) * 0.05, shaking ? (Math.random() - 0.5) * 0.12 : 0)
    ref.current.rotation.z = Math.sin(t * 0.45) * 0.006
    ref.current.rotation.x = Math.cos(t * 0.38) * 0.005
  })
  return (
    <group ref={ref}>
      <Board />
      <Traces />
      <StationLabels />
      <CPU />
      <RAM />
      <PCIeCards />
      <Network />
      <Bios />
      <PCH />
      <Power />
      <DebugStation />
      <Duck position={[5.3, 0, 1.6]} />
      <Display />
      <Passives />
      <StackGame />
      <BugHunt />
    </group>
  )
}

const LOW_POWER = typeof window !== 'undefined' && (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 700)

export function Experience({ degraded = false }: { degraded?: boolean }) {
  const night = useStore((s) => s.night)
  const lite = LOW_POWER || degraded
  const lights = useRef({
    hemi: null as THREE.HemisphereLight | null,
    key: null as THREE.DirectionalLight | null,
    fill: null as THREE.DirectionalLight | null,
    glow: null as THREE.PointLight | null,
    rim: null as THREE.PointLight | null,
  })
  const shadowCam = useMemo(() => ({ l: -10, r: 10, t: 9, b: -9 }), [])

  return (
    <>
      <Sky />
      <hemisphereLight ref={(l) => (lights.current.hemi = l)} args={['#fff6ea', '#5b6b78', 1.15]} />
      <directionalLight
        ref={(l) => (lights.current.key = l)}
        position={[7, 13, 6]}
        intensity={2.6}
        color="#fff1dc"
        castShadow
        shadow-mapSize={lite ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={shadowCam.l}
        shadow-camera-right={shadowCam.r}
        shadow-camera-top={shadowCam.t}
        shadow-camera-bottom={shadowCam.b}
        shadow-camera-near={1}
        shadow-camera-far={40}
      />
      <directionalLight ref={(l) => (lights.current.fill = l)} position={[-8, 5, -6]} intensity={0.7} color="#bcd4ff" />
      <pointLight ref={(l) => (lights.current.glow = l)} position={[-1.1, 2.4, -0.9]} intensity={0} color="#ff7a3d" distance={9} decay={1.6} />
      <pointLight ref={(l) => (lights.current.rim = l)} position={[5, 3, 4]} intensity={0} color="#3de0ff" distance={12} decay={1.6} />
      <NightDriver lights={lights} />

      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
        <Lightformer form="rect" intensity={1.5} position={[-8, 2, 2]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} color="#ffe2c4" />
        <Lightformer form="rect" intensity={1.2} position={[8, 2, -2]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} color="#cfe3ff" />
        <Lightformer form="ring" intensity={2} position={[0, 3, 9]} scale={3} color="#ffffff" />
      </Environment>

      <Suspense fallback={null}>
        <World />
        <Debris />
        <BlobShadow />
      </Suspense>

      <Grid
        position={[0, -3.01, 0]}
        args={[60, 60]}
        cellSize={0.5}
        cellThickness={0.6}
        sectionSize={2.5}
        sectionThickness={1}
        cellColor={night ? '#173450' : '#c2b296'}
        sectionColor={night ? '#22789a' : '#a8946f'}
        fadeDistance={34}
        fadeStrength={1.6}
        infiniteGrid
      />

      <CameraRig />

      {lite ? (
        <EffectComposer multisampling={2} enableNormalPass={false}>
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={night ? 1.1 : 0.5} radius={0.6} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      ) : (
        <EffectComposer multisampling={4} enableNormalPass={false}>
          <N8AO halfRes aoRadius={0.55} intensity={night ? 1.2 : 2.2} distanceFalloff={0.6} quality="medium" />
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={night ? 1.25 : 0.55} radius={0.7} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette offset={0.3} darkness={night ? 0.65 : 0.35} />
        </EffectComposer>
      )}
    </>
  )
}
