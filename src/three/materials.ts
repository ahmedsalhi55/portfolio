import * as THREE from 'three'

/** Shared materials — created once, tweened for night mode by <NightDriver/> */
export const M = {
  pcbSide: new THREE.MeshStandardMaterial({ color: '#cbb98a', roughness: 0.85 }),
  pcbBottom: new THREE.MeshStandardMaterial({ color: '#0b2f2b', roughness: 0.9 }),
  pcbTop: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62, metalness: 0.0 }),
  trace: new THREE.MeshStandardMaterial({
    color: '#d9a441',
    metalness: 0.75,
    roughness: 0.32,
    emissive: new THREE.Color('#ff7a2f'),
    emissiveIntensity: 0,
  }),
  gold: new THREE.MeshStandardMaterial({ color: '#e7b955', metalness: 1, roughness: 0.25 }),
  chip: new THREE.MeshStandardMaterial({ color: '#17191f', roughness: 0.42, metalness: 0.1 }),
  chipTop: new THREE.MeshStandardMaterial({ color: '#22252d', roughness: 0.55 }),
  silver: new THREE.MeshStandardMaterial({ color: '#d4d8de', metalness: 1, roughness: 0.28 }),
  alu: new THREE.MeshStandardMaterial({ color: '#b9bec7', metalness: 0.9, roughness: 0.38 }),
  darkMetal: new THREE.MeshStandardMaterial({ color: '#3a3f48', metalness: 0.8, roughness: 0.4 }),
  copper: new THREE.MeshStandardMaterial({ color: '#c8774a', metalness: 1, roughness: 0.3 }),
  plasticWhite: new THREE.MeshStandardMaterial({ color: '#efe9dc', roughness: 0.65 }),
  plasticDark: new THREE.MeshStandardMaterial({ color: '#2a2d35', roughness: 0.7 }),
  plasticBlack: new THREE.MeshStandardMaterial({ color: '#101115', roughness: 0.5 }),
  rubber: new THREE.MeshStandardMaterial({ color: '#1b1c20', roughness: 0.95 }),
  ferrite: new THREE.MeshStandardMaterial({ color: '#4a4d55', roughness: 0.75, metalness: 0.3 }),
  ledCyan: new THREE.MeshStandardMaterial({
    color: '#0a2a33',
    emissive: new THREE.Color('#3de0ff'),
    emissiveIntensity: 2,
    toneMapped: false,
  }),
  ledOrange: new THREE.MeshStandardMaterial({
    color: '#331408',
    emissive: new THREE.Color('#ff6a3d'),
    emissiveIntensity: 2,
    toneMapped: false,
  }),
  ledGreen: new THREE.MeshStandardMaterial({
    color: '#0b2a14',
    emissive: new THREE.Color('#5dff8a'),
    emissiveIntensity: 2,
    toneMapped: false,
  }),
  packet: new THREE.MeshBasicMaterial({ color: new THREE.Color('#7ff0ff').multiplyScalar(3), toneMapped: false }),
  packetWarm: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb36b').multiplyScalar(3), toneMapped: false }),
}

/** lerp helpers used by NightDriver */
export const DAY_NIGHT = {
  pcbTop: [new THREE.Color('#ffffff'), new THREE.Color('#3b5662')],
  pcbSide: [new THREE.Color('#cbb98a'), new THREE.Color('#3a3a44')],
  trace: [0, 1.35],
  led: [2, 6],
}

export const PALETTE = {
  bgDay: '#efe7da',
  bgNight: '#05070d',
  ink: '#14171f',
  orange: '#ff6a3d',
  cyan: '#3de0ff',
}
