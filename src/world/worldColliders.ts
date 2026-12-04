import * as THREE from 'three'
import { ALLOWED_PROJECTS, ZONES } from '../data/worldData'
import {
  COURTYARD_SOUTH_REF,
  NORTH_POLE_DIR,
  PLANET_BOOST_PADS,
  PLANET_RADIUS,
  PLANET_ROAD_PAIRS,
  continentSignedAngle,
  facingQuaternion,
  isOnLand,
  latLonToDir,
  minAngularDistanceToBridge,
  minAngularDistanceToSegment,
} from './planetMath'

export interface FoliageData {
  trees: { dir: THREE.Vector3; s: number }[]
  rocks: { dir: THREE.Vector3; s: number; rot: number }[]
  bushes: { dir: THREE.Vector3; bloom: string }[]
}

let cachedFoliage: FoliageData | null = null

export function getPlanetFoliage(): FoliageData {
  if (cachedFoliage) return cachedFoliage

  let seed = 9001
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  const landmarkDirs = [
    latLonToDir(74, 42),   // ramp1
    latLonToDir(72, -162), // ramp2
    latLonToDir(58, 138),  // campfire
    latLonToDir(47.5, 90), // pier
    ...PLANET_BOOST_PADS.map((b) => b.dir),
  ]
  const billboardDirs = ALLOWED_PROJECTS.map((p) => new THREE.Vector3(...p.billboardDir).normalize())
  const zoneDirs = ZONES.map((z) => new THREE.Vector3(...z.dir).normalize())

  const isClearOfPathsAndFeatures = (dir: THREE.Vector3, minZoneRad: number) => {
    if (zoneDirs.some((zd) => dir.angleTo(zd) < minZoneRad)) return false
    if (billboardDirs.some((bd) => dir.angleTo(bd) < 0.26)) return false
    if (landmarkDirs.some((ld) => dir.angleTo(ld) < 0.14)) return false
    if (minAngularDistanceToBridge(dir) < 0.1) return false
    if (PLANET_ROAD_PAIRS.some(([a, b]) => minAngularDistanceToSegment(dir, a, b) < 0.085)) return false
    return true
  }

  const tOut: { dir: THREE.Vector3; s: number }[] = []
  let guard = 0
  while (tOut.length < 26 && guard < 1200) {
    guard++
    const u = rand() * 2 - 1
    const theta = rand() * Math.PI * 2
    const s = Math.sqrt(1 - u * u)
    const dir = new THREE.Vector3(s * Math.cos(theta), u, s * Math.sin(theta)).normalize()
    if (!isOnLand(dir, -0.09)) continue
    if (!isClearOfPathsAndFeatures(dir, 0.26)) continue
    if (tOut.some((t) => dir.angleTo(t.dir) < 0.12)) continue
    tOut.push({ dir, s: 0.95 + rand() * 0.35 })
  }

  const rOut: { dir: THREE.Vector3; s: number; rot: number }[] = []
  guard = 0
  while (rOut.length < 14 && guard < 600) {
    guard++
    const u = rand() * 2 - 1
    const theta = rand() * Math.PI * 2
    const s = Math.sqrt(1 - u * u)
    const dir = new THREE.Vector3(s * Math.cos(theta), u, s * Math.sin(theta)).normalize()
    const edge = continentSignedAngle(dir)
    if (edge < -0.07 || edge > 0.02) continue
    if (zoneDirs.some((zd) => dir.angleTo(zd) < 0.24)) continue
    if (billboardDirs.some((bd) => dir.angleTo(bd) < 0.2)) continue
    if (minAngularDistanceToBridge(dir) < 0.1) continue
    if (landmarkDirs.some((ld) => dir.angleTo(ld) < 0.13)) continue
    rOut.push({ dir, s: 1.3 + rand() * 0.9, rot: rand() * Math.PI * 2 })
  }

  const palette = ['#fb7185', '#f59e0b', '#f472b6', '#34d399', '#a78bfa']
  const bOut: { dir: THREE.Vector3; bloom: string }[] = []
  guard = 0
  while (bOut.length < 10 && guard < 500) {
    guard++
    const u = rand() * 2 - 1
    const theta = rand() * Math.PI * 2
    const s = Math.sqrt(1 - u * u)
    const dir = new THREE.Vector3(s * Math.cos(theta), u, s * Math.sin(theta)).normalize()
    if (!isOnLand(dir, -0.07)) continue
    if (!isClearOfPathsAndFeatures(dir, 0.17)) continue
    bOut.push({ dir, bloom: palette[bOut.length % palette.length] })
  }

  cachedFoliage = { trees: tOut, rocks: rOut, bushes: bOut }
  return cachedFoliage
}

export interface SphereCollider {
  dir: THREE.Vector3
  radius: number
  maxHeight: number
  kind: 'solid' | 'tree' | 'rock' | 'pavilion'
}

let cachedColliders: SphereCollider[] | null = null

function offsetOnZone(
  zoneDir: THREE.Vector3,
  quat: THREE.Quaternion,
  localOffset: [number, number, number]
): THREE.Vector3 {
  const worldOffset = new THREE.Vector3(...localOffset).applyQuaternion(quat)
  return zoneDir.clone().multiplyScalar(PLANET_RADIUS).add(worldOffset).normalize()
}

export function getWorldColliders(): SphereCollider[] {
  if (cachedColliders) return cachedColliders

  const out: SphereCollider[] = []
  const { trees, rocks } = getPlanetFoliage()

  for (const t of trees) {
    out.push({ dir: t.dir, radius: 0.72 * t.s, maxHeight: 4.0, kind: 'tree' })
  }
  for (const r of rocks) {
    out.push({ dir: r.dir, radius: r.s * 0.78, maxHeight: 2.0, kind: 'rock' })
  }

  // Courtyard Arch twin pillars at [±3.2, 0, -6.2]
  const courtyard = ZONES.find((z) => z.id === 'courtyard')
  if (courtyard) {
    const cDir = new THREE.Vector3(...courtyard.dir).normalize()
    const cQuat = facingQuaternion(cDir, COURTYARD_SOUTH_REF)
    out.push({ dir: offsetOnZone(cDir, cQuat, [-3.2, 0, -6.2]), radius: 0.65, maxHeight: 3.8, kind: 'solid' })
    out.push({ dir: offsetOnZone(cDir, cQuat, [3.2, 0, -6.2]), radius: 0.65, maxHeight: 3.8, kind: 'solid' })
  }

  // Outer Zone Pavilions & Contact Dock Lighthouse
  const zoneMap = new Map(ZONES.map((z) => [z.id, z]))
  const pavilionSpecs: { id: string; local: [number, number, number]; radius: number; maxHeight: number }[] = [
    { id: 'leadgen', local: [0, 0, -4.5], radius: 2.7, maxHeight: 3.5 },
    { id: 'crm', local: [0, 0, -4.5], radius: 3.2, maxHeight: 3.5 },
    { id: 'ads', local: [3.8, 0, -3.5], radius: 2.6, maxHeight: 4.8 },
    { id: 'atelier', local: [0, 0, -4.6], radius: 3.8, maxHeight: 3.8 },
    { id: 'ailab', local: [0, 0, -4.6], radius: 3.5, maxHeight: 4.2 },
    { id: 'dock', local: [-6.8, 0, -6.2], radius: 1.85, maxHeight: 6.8 },
  ]
  for (const spec of pavilionSpecs) {
    const z = zoneMap.get(spec.id)
    if (!z) continue
    const zDir = new THREE.Vector3(...z.dir).normalize()
    const zQuat = facingQuaternion(zDir, NORTH_POLE_DIR)
    out.push({
      dir: offsetOnZone(zDir, zQuat, spec.local),
      radius: spec.radius,
      maxHeight: spec.maxHeight,
      kind: 'pavilion',
    })
  }

  // Twin steel stanchions on every project billboard (scale 0.54 -> ±3.1 * 0.54 = ±1.68m)
  for (const proj of ALLOWED_PROJECTS) {
    const bDir = new THREE.Vector3(...proj.billboardDir).normalize()
    const bQuat = facingQuaternion(bDir, proj.billboardTargetDir)
    out.push({ dir: offsetOnZone(bDir, bQuat, [-1.68, 0, 0]), radius: 0.52, maxHeight: 4.5, kind: 'solid' })
    out.push({ dir: offsetOnZone(bDir, bQuat, [1.68, 0, 0]), radius: 0.52, maxHeight: 4.5, kind: 'solid' })
  }

  cachedColliders = out
  return out
}
