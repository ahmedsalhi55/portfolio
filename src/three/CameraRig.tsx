import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CameraControls } from '@react-three/drei'
import CameraControlsImpl from 'camera-controls'
import { STATIONS, POS } from './layout'
import { useStore } from '../store'
import { useStack, BH, PEDESTAL } from './games/stackStore'

const { ACTION } = CameraControlsImpl

/** keys held for free movement — physical key codes, so WASD on QWERTY = ZQSD on AZERTY */
const held = new Set<string>()
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'ShiftRight'])

export function CameraRig() {
  const ref = useRef<CameraControlsImpl>(null)
  const station = useStore((s) => s.station)
  const panelOpen = useStore((s) => s.panelOpen)
  const game = useStore((s) => s.game)
  const phase = useStore((s) => s.phase)
  const stackHeight = useStack((s) => (s.status === 'idle' ? 0 : s.blocks.length))
  const size = useThree((s) => s.size)
  const introDone = useRef(false)

  // controls config
  useEffect(() => {
    const c = ref.current
    if (!c) return
    c.minDistance = 2.2
    c.maxDistance = 50
    c.minPolarAngle = 0.12
    c.maxPolarAngle = Math.PI * 0.47
    c.smoothTime = 0.6
    c.draggingSmoothTime = 0.14
    // left-drag rotates, right/middle-drag moves across the board, wheel zooms
    c.mouseButtons.left = ACTION.ROTATE
    c.mouseButtons.right = ACTION.TRUCK
    c.mouseButtons.middle = ACTION.TRUCK
    c.mouseButtons.wheel = ACTION.DOLLY
    // dragging up/down while panning walks forwards/backwards instead of up/down
    c.verticalDragToForward = true
    c.touches.one = ACTION.TOUCH_ROTATE
    c.touches.two = ACTION.TOUCH_DOLLY_TRUCK
    c.touches.three = ACTION.TOUCH_TRUCK
    c.dollyToCursor = true
    // keep the look-at point around the board so nobody gets lost in the void
    c.setBoundary(new THREE.Box3(new THREE.Vector3(-9, -1, -7.5), new THREE.Vector3(9, 4, 7.5)))
  }, [])

  // keyboard movement + shift-drag panning (for trackpads without a right click)
  useEffect(() => {
    const blocked = (e: KeyboardEvent) => {
      const s = useStore.getState()
      return ['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName) || s.terminalOpen || s.recruiterOpen || s.game !== 'none' || s.phase !== 'running'
    }
    const down = (e: KeyboardEvent) => {
      if (blocked(e) || !MOVE_KEYS.has(e.code)) return
      held.add(e.code)
      if (e.code.startsWith('Shift') && ref.current) ref.current.mouseButtons.left = ACTION.TRUCK
      if (e.code.startsWith('Arrow')) e.preventDefault()
    }
    const up = (e: KeyboardEvent) => {
      held.delete(e.code)
      if (e.code.startsWith('Shift') && ref.current) ref.current.mouseButtons.left = ACTION.ROTATE
    }
    const clear = () => {
      held.clear()
      if (ref.current) ref.current.mouseButtons.left = ACTION.ROTATE
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [])

  useFrame((_, dt) => {
    const c = ref.current
    if (!c || !c.enabled || held.size === 0) return
    const fast = held.has('ShiftLeft') || held.has('ShiftRight') ? 2.2 : 1
    const speed = Math.max(1.8, c.distance * 0.32) * fast * Math.min(dt, 0.05)
    let side = 0
    let fwd = 0
    if (held.has('KeyA')) side -= 1
    if (held.has('KeyD')) side += 1
    if (held.has('KeyW') || held.has('ArrowUp')) fwd += 1
    if (held.has('KeyS') || held.has('ArrowDown')) fwd -= 1
    if (side) void c.truck(side * speed, 0, false)
    if (fwd) void c.forward(fwd * speed, false)
    const turn = (held.has('KeyQ') ? 1 : 0) - (held.has('KeyE') ? 1 : 0)
    if (turn) void c.rotate(turn * 1.6 * Math.min(dt, 0.05), 0, false)
  })

  useEffect(() => {
    const c = ref.current
    if (c) c.enabled = game === 'none' && phase === 'running'
  }, [game, phase])

  // intro fly-in
  useEffect(() => {
    const c = ref.current
    if (!c) return
    if (phase !== 'running') {
      introDone.current = false
      void c.setLookAt(2, 26, 30, 0, -0.5, 0, false)
      return
    }
    if (!introDone.current) {
      introDone.current = true
      c.smoothTime = 1.4
      const s = STATIONS.overview
      void c.setLookAt(...s.pos, ...s.target, true).then(() => {
        if (ref.current) ref.current.smoothTime = 0.6
      })
    }
  }, [phase])

  // station moves (+ stack game follow)
  useEffect(() => {
    const c = ref.current
    if (!c || phase !== 'running' || !introDone.current) return
    const s = STATIONS[station]
    const pos = [...s.pos] as [number, number, number]
    const target = [...s.target] as [number, number, number]
    if (game === 'stack') {
      const top = PEDESTAL + stackHeight * BH
      const lift = Math.max(0, top - 0.9)
      pos[0] = POS.stack.x + 0.5
      pos[1] = 3.1 + lift
      pos[2] = POS.stack.z + 5.0
      target[0] = POS.stack.x
      target[1] = 0.6 + lift
      target[2] = POS.stack.z
    }
    // portrait screens: back the camera off so the subject still fits
    const aspect = size.width / size.height
    if (aspect < 1 && game !== 'stack') {
      const k = Math.min(station === 'overview' || station === 'debug' ? 2.3 : 1.75, 1.05 / aspect)
      for (let i = 0; i < 3; i++) pos[i] = target[i] + (pos[i] - target[i]) * k
    }
    void c.setLookAt(...pos, ...target, true)

    const desktop = size.width > 900
    const off = s.offset ?? 0
    if (panelOpen && game === 'none' && off) {
      if (desktop) void c.setFocalOffset(off * Math.min(1.3, size.width / 1400), 0, 0, true)
      // camera-controls flips y: positive moves the camera down, lifting the subject above the bottom sheet
      else void c.setFocalOffset(0, off * 1.1, 0, true)
    } else {
      void c.setFocalOffset(0, 0, 0, true)
    }
  }, [station, panelOpen, game, phase, size.width, size.height, stackHeight])

  return <CameraControls ref={ref} makeDefault />
}
