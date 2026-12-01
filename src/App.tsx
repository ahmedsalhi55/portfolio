import { useEffect, useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Experience } from './three/Experience'
import { BootScreen } from './ui/BootScreen'
import { HUD } from './ui/HUD'
import { Panel } from './ui/Panel'
import { GameOverlay } from './ui/GameOverlay'
import { Terminal } from './ui/Terminal'
import { Recruiter } from './ui/Recruiter'
import { Toasts } from './ui/Toasts'
import { useShortcuts } from './hooks/useShortcuts'
import { useStore } from './store'

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export default function App() {
  const night = useStore((s) => s.night)
  const webgl = useMemo(hasWebGL, [])
  const [dpr, setDpr] = useState(1.75)
  const [degraded, setDegraded] = useState(false)
  useShortcuts()

  useEffect(() => {
    document.body.classList.toggle('night', night)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? '#05070d' : '#efe7da')
  }, [night])

  useEffect(() => {
    if (!webgl) useStore.setState({ recruiterOpen: true, phase: 'running' })
  }, [webgl])

  return (
    <>
      {webgl && (
        <div className="canvas-wrap">
          <Canvas
            shadows
            dpr={[1, dpr]}
            camera={{ fov: 36, position: [2, 26, 30], near: 0.1, far: 220 }}
            gl={{ antialias: false, powerPreference: 'high-performance' }}
          >
            <PerformanceMonitor
              onDecline={() => {
                setDpr(1.1)
                setDegraded(true)
              }}
              flipflops={2}
            />
            <Experience degraded={degraded} />
          </Canvas>
        </div>
      )}
      <HUD />
      <Panel />
      <GameOverlay />
      <Terminal />
      <Recruiter />
      <Toasts />
      {webgl && <BootScreen />}
    </>
  )
}
