import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import { POS } from '../layout'
import { M } from '../materials'
import { FONT_MONO_BOLD, Hotspot } from './Common'
import { useStore } from '../../store'
import { profile } from '../../content/profile'

// a 1.8" ST7735 panel is natively portrait: 128 × 160 (4:5)
const SCREEN_W = 0.8
const SCREEN_H = 1.0

/** monogram "no signal" card, used until public/me.jpg exists */
function fallbackTexture() {
  const c = document.createElement('canvas')
  c.width = 384
  c.height = 480
  const g = c.getContext('2d')!
  const grd = g.createLinearGradient(0, 0, 512, 384)
  grd.addColorStop(0, '#0d2a3a')
  grd.addColorStop(1, '#14171f')
  g.fillStyle = grd
  g.fillRect(0, 0, 384, 480)
  // colour bars on top, like a test card
  ;['#ff6a3d', '#ffc23d', '#3fb27f', '#3de0ff', '#2f8cff', '#7c5cff'].forEach((col, i) => {
    g.fillStyle = col
    g.fillRect(i * (384 / 6), 0, 384 / 6, 26)
  })
  const initials = profile.name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
  g.fillStyle = '#e9f1ea'
  g.font = '800 150px "JetBrains Mono", monospace'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(initials, 192, 230)
  g.font = '600 24px "JetBrains Mono", monospace'
  g.fillStyle = '#7ff0ff'
  g.fillText('NO SIGNAL', 192, 400)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** loads the photo without Suspense so a missing file never breaks the scene; crops it like object-fit: cover */
function usePhoto() {
  const fallback = useMemo(fallbackTexture, [])
  const [tex, setTex] = useState<THREE.Texture>(fallback)
  useEffect(() => {
    const src = profile.screenPhoto || profile.photo
    if (!src) return
    let alive = true
    new THREE.TextureLoader().load(
      src,
      (t) => {
        if (!alive) return
        t.colorSpace = THREE.SRGBColorSpace
        const img = t.image as HTMLImageElement
        const imgAspect = img.width / img.height
        const screenAspect = SCREEN_W / SCREEN_H
        t.center.set(0.5, 0.5)
        if (imgAspect > screenAspect) t.repeat.set(screenAspect / imgAspect, 1)
        else t.repeat.set(1, imgAspect / screenAspect)
        // keep the face: bias the crop towards the top of portrait photos
        if (imgAspect < screenAspect) t.offset.set(0, (1 - t.repeat.y) * 0.3)
        setTex(t)
      },
      undefined,
      () => {
        /* keep the monogram */
      },
    )
    return () => {
      alive = false
    }
  }, [])
  return tex
}

const scanMat = (() => {
  const c = document.createElement('canvas')
  c.width = 4
  c.height = 4
  const g = c.getContext('2d')!
  g.fillStyle = 'rgba(0,0,0,0)'
  g.fillRect(0, 0, 4, 4)
  g.fillStyle = 'rgba(0,0,0,0.28)'
  g.fillRect(0, 0, 4, 1)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(1, 90)
  t.magFilter = THREE.NearestFilter
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })
})()

/** A little TFT display module wired to the board, showing the owner's photo */
export function Display() {
  const go = useStore((s) => s.go)
  const selectProject = useStore((s) => s.selectProject)
  const tex = usePhoto()
  const screen = useRef<THREE.MeshBasicMaterial>(null)
  const glitch = useRef(0)

  useFrame((state, dt) => {
    if (!screen.current) return
    // occasional CRT-style flicker
    glitch.current -= dt
    if (glitch.current < -4 - Math.random() * 6) glitch.current = 0.12
    const on = glitch.current > 0
    const t = state.clock.elapsedTime
    screen.current.color.setScalar(on ? 0.55 + Math.random() * 0.5 : 1.08 + Math.sin(t * 50) * 0.015)
  })

  return (
    <Hotspot
      id="display"
      label="LCD1 · TFT display"
      sub="SmartSDG 🥈 — open AgriSmart"
      position={POS.display.toArray()}
      labelY={1.75}
      onSelect={() => {
        go('projects')
        selectProject('agrismart')
      }}
    >
      {/* header pins */}
      <mesh position={[0, 0.05, 0.3]} material={M.plasticBlack} castShadow>
        <boxGeometry args={[0.66, 0.1, 0.12]} />
      </mesh>
      {/* tilted portrait module so it faces the camera */}
      <group position={[0, 0.12, 0.24]} rotation-x={-0.36}>
        {/* blue breakout PCB */}
        <RoundedBox args={[1.0, 1.42, 0.05]} radius={0.03} position={[0, 0.74, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#1b4fa8" roughness={0.55} />
        </RoundedBox>
        {/* bezel */}
        <RoundedBox args={[0.9, 1.1, 0.05]} radius={0.02} position={[0, 0.82, 0.03]} castShadow>
          <meshStandardMaterial color="#0b0c10" roughness={0.4} />
        </RoundedBox>
        {/* the screen */}
        <mesh position={[0, 0.82, 0.058]}>
          <planeGeometry args={[SCREEN_W, SCREEN_H]} />
          <meshBasicMaterial ref={screen} map={tex} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.82, 0.06]} material={scanMat}>
          <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        </mesh>
        {/* legs */}
        {[-0.34, 0.34].map((x) => (
          <mesh key={x} position={[x, 0.05, -0.02]} material={M.silver}>
            <boxGeometry args={[0.05, 0.14, 0.05]} />
          </mesh>
        ))}
        <Text font={FONT_MONO_BOLD} fontSize={0.05} color="#d6e4ff" position={[0, 0.16, 0.03]} anchorX="center" anchorY="middle">
          {'TFT 1.8" · ST7735 · 128×160'}
        </Text>
      </group>
    </Hotspot>
  )
}
