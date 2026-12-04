import * as THREE from 'three'

export const PLANET_RADIUS = 52
export const OCEAN_RADIUS = 51.72

export const NORTH_POLE_DIR = new THREE.Vector3(0, 1, 0)
export const COURTYARD_SOUTH_REF = latLonToDir(80, 90)

export function latLonToDir(latDeg: number, lonDeg: number): THREE.Vector3 {
  const lat = (latDeg * Math.PI) / 180
  const lon = (lonDeg * Math.PI) / 180
  const cosLat = Math.cos(lat)
  return new THREE.Vector3(cosLat * Math.cos(lon), Math.sin(lat), cosLat * Math.sin(lon)).normalize()
}

export function latLonTuple(latDeg: number, lonDeg: number): [number, number, number] {
  const v = latLonToDir(latDeg, lonDeg)
  return [v.x, v.y, v.z]
}

export function surfacePosition(dir: THREE.Vector3 | [number, number, number], altitude = 0): THREE.Vector3 {
  const n = Array.isArray(dir) ? new THREE.Vector3(...dir).normalize() : dir.clone().normalize()
  return n.multiplyScalar(PLANET_RADIUS + altitude)
}

export function surfacePositionTuple(
  dir: THREE.Vector3 | [number, number, number],
  altitude = 0
): [number, number, number] {
  const p = surfacePosition(dir, altitude)
  return [p.x, p.y, p.z]
}

const WORLD_UP = new THREE.Vector3(0, 1, 0)
const FALLBACK_X = new THREE.Vector3(1, 0, 0)
const FALLBACK_Z = new THREE.Vector3(0, 0, 1)

/** Aligns local +Y to surface normal and spins around normal by headingRad. */
export function surfaceQuaternion(
  dir: THREE.Vector3 | [number, number, number],
  headingRad = 0
): THREE.Quaternion {
  const normal = Array.isArray(dir) ? new THREE.Vector3(...dir).normalize() : dir.clone().normalize()
  const q = new THREE.Quaternion()
  if (normal.y < -0.9999) {
    q.setFromAxisAngle(FALLBACK_X, Math.PI)
  } else {
    q.setFromUnitVectors(WORLD_UP, normal)
  }
  if (headingRad !== 0) {
    const spin = new THREE.Quaternion().setFromAxisAngle(normal, headingRad)
    q.premultiply(spin)
  }
  return q
}

/**
 * Right-handed quaternion where local +Y = dir normal and local +Z faces toward targetDir
 * projected onto the local tangent plane. Zero gimbal lock across poles & equator.
 */
export function facingQuaternion(
  dir: THREE.Vector3 | [number, number, number],
  targetDir: THREE.Vector3 | [number, number, number]
): THREE.Quaternion {
  const up = Array.isArray(dir) ? new THREE.Vector3(...dir).normalize() : dir.clone().normalize()
  const tgt = Array.isArray(targetDir)
    ? new THREE.Vector3(...targetDir).normalize()
    : targetDir.clone().normalize()

  const fwd = tgt.clone().addScaledVector(up, -tgt.dot(up))
  if (fwd.lengthSq() < 1e-6) {
    fwd.copy(Math.abs(up.z) < 0.9 ? FALLBACK_Z : FALLBACK_X)
    fwd.addScaledVector(up, -fwd.dot(up))
  }
  fwd.normalize()

  const right = new THREE.Vector3().crossVectors(up, fwd).normalize()
  const m = new THREE.Matrix4().makeBasis(right, up, fwd)
  return new THREE.Quaternion().setFromRotationMatrix(m)
}

export interface ContinentDef {
  id: string
  dir: THREE.Vector3
  angularRadius: number
}

// 4 primary portfolio continents + 1 secret South Pole atoll (shared between terrain, ocean shader, grass & props)
export const CONTINENT_DEFS: ContinentDef[] = [
  { id: 'mainland', dir: latLonToDir(90, 0), angularRadius: 0.72 },
  { id: 'ads', dir: latLonToDir(0, 0), angularRadius: 0.42 },
  { id: 'atelier', dir: latLonToDir(0, 180), angularRadius: 0.44 },
  { id: 'ailab', dir: latLonToDir(0, -90), angularRadius: 0.42 },
  { id: 'south-atoll', dir: latLonToDir(-90, 0), angularRadius: 0.25 },
]

export interface BridgeDef {
  id: string
  from: THREE.Vector3
  to: THREE.Vector3
  color: string
  width: number
}

// Great-circle suspension bridges connecting Mainland coastlines to the 3 equatorial continents
export const PLANET_BRIDGES: BridgeDef[] = [
  {
    id: 'east-bridge',
    from: latLonToDir(51, 0),
    to: latLonToDir(22, 0),
    color: '#34d399',
    width: 5.4,
  },
  {
    id: 'west-bridge',
    from: latLonToDir(51, 180),
    to: latLonToDir(23, 180),
    color: '#fb7185',
    width: 5.4,
  },
  {
    id: 'north-bridge',
    from: latLonToDir(51, -90),
    to: latLonToDir(22, -90),
    color: '#a78bfa',
    width: 5.4,
  },
]

export const PLANET_ROAD_PAIRS: [THREE.Vector3, THREE.Vector3][] = [
  [latLonToDir(90, 0), latLonToDir(62, -132)], // Lead Gen
  [latLonToDir(90, 0), latLonToDir(62, -48)],  // CRM
  [latLonToDir(90, 0), latLonToDir(57.5, 90)], // Contact Dock
  [latLonToDir(90, 0), latLonToDir(51, 0)],    // East Bridge approach
  [latLonToDir(90, 0), latLonToDir(51, 180)],  // West Bridge approach
  [latLonToDir(90, 0), latLonToDir(51, -90)],  // North Bridge approach
  [latLonToDir(22, 0), latLonToDir(0, 0)],     // East bridge -> Ads
  [latLonToDir(23, 180), latLonToDir(0, 180)], // West bridge -> Atelier
  [latLonToDir(22, -90), latLonToDir(0, -90)], // North bridge -> AI Lab
]

export interface BoostPadDef {
  id: string
  dir: THREE.Vector3
  targetDir: THREE.Vector3
  color: string
}

export const PLANET_BOOST_PADS: BoostPadDef[] = [
  { id: 'boost-north', dir: latLonToDir(59, -90), targetDir: latLonToDir(51, -90), color: '#a78bfa' },
  { id: 'boost-east', dir: latLonToDir(59, 0), targetDir: latLonToDir(51, 0), color: '#34d399' },
  { id: 'boost-west', dir: latLonToDir(59, 180), targetDir: latLonToDir(51, 180), color: '#fb7185' },
]

export function minAngularDistanceToSegment(dir: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3): number {
  const n = new THREE.Vector3().crossVectors(a, b)
  if (n.lengthSq() < 1e-6) return dir.angleTo(a)
  n.normalize()
  const crossA = new THREE.Vector3().crossVectors(n, a)
  const crossB = new THREE.Vector3().crossVectors(b, n)
  if (dir.dot(crossA) >= 0 && dir.dot(crossB) >= 0) {
    return Math.abs(Math.asin(THREE.MathUtils.clamp(dir.dot(n), -1, 1)))
  }
  return Math.min(dir.angleTo(a), dir.angleTo(b))
}

export function getBridgeSurfaceInfo(
  dir: THREE.Vector3
): { alt: number; bridge: BridgeDef; planeDist: number; tangentNormal: THREE.Vector3 } | null {
  for (const b of PLANET_BRIDGES) {
    const n = new THREE.Vector3().crossVectors(b.from, b.to)
    if (n.lengthSq() < 1e-6) continue
    n.normalize()
    const crossA = new THREE.Vector3().crossVectors(n, b.from)
    const crossB = new THREE.Vector3().crossVectors(b.to, n)
    if (dir.dot(crossA) >= 0 && dir.dot(crossB) >= 0) {
      const planeDist = Math.abs(Math.asin(THREE.MathUtils.clamp(dir.dot(n), -1, 1)))
      if (planeDist < 0.058) {
        const span = b.from.angleTo(b.to)
        const t = span > 1e-4 ? THREE.MathUtils.clamp(dir.angleTo(b.from) / span, 0, 1) : 0.5
        // Exact match to SphericalSuspensionBridge plank top: (0.06 + arcBoost) + 0.12 halfThickness + 0.02 flush clearance
        const alt = 0.2 + Math.sin(t * Math.PI) * 0.38
        return { alt, bridge: b, planeDist, tangentNormal: n }
      }
    }
  }
  return null
}

export function minAngularDistanceToBridge(dir: THREE.Vector3): number {
  let minRad = 99
  for (const b of PLANET_BRIDGES) {
    // Check nearest angle along great-circle segment [b.from, b.to]
    const n = new THREE.Vector3().crossVectors(b.from, b.to)
    if (n.lengthSq() < 1e-6) continue
    n.normalize()
    const crossA = new THREE.Vector3().crossVectors(n, b.from)
    const crossB = new THREE.Vector3().crossVectors(b.to, n)
    if (dir.dot(crossA) >= 0 && dir.dot(crossB) >= 0) {
      const planeDist = Math.abs(Math.asin(THREE.MathUtils.clamp(dir.dot(n), -1, 1)))
      if (planeDist < minRad) minRad = planeDist
    }
  }
  return minRad
}

/** Smooth continent signed distance in radians (negative inside land, positive in ocean). */
export function continentSignedAngle(dir: THREE.Vector3): number {
  let minEdge = 99
  for (const c of CONTINENT_DEFS) {
    const ang = dir.angleTo(c.dir)
    const edge = ang - c.angularRadius
    if (edge < minEdge) minEdge = edge
  }
  return minEdge
}

export function isOnLand(dir: THREE.Vector3, marginRad = -0.045): boolean {
  return continentSignedAngle(dir) <= marginRad
}

/** Deterministic subtle terrain displacement on land, depressed basin under ocean. */
export function planetSurfaceRadius(dir: THREE.Vector3): number {
  const edge = continentSignedAngle(dir)
  if (edge <= 0) {
    // Gentle sandy bevel near coastline (-0.06..0), flush R = 52.0 interior
    const beachBlend = THREE.MathUtils.smoothstep(edge, -0.065, 0)
    return PLANET_RADIUS - beachBlend * 0.24
  }
  // Seabed drops smoothly below OCEAN_RADIUS
  const seaDrop = THREE.MathUtils.smoothstep(edge, 0, 0.14)
  return PLANET_RADIUS - 0.24 - seaDrop * 0.55
}

export function getExactGroundAltitude(dir: THREE.Vector3): {
  alt: number
  surface: 'bridge' | 'road' | 'land' | 'water'
} {
  const bridge = getBridgeSurfaceInfo(dir)
  if (bridge) {
    return { alt: bridge.alt, surface: 'bridge' }
  }
  if (dir.angleTo(NORTH_POLE_DIR) < 0.155) {
    return { alt: 0.135, surface: 'road' }
  }
  for (const [a, b] of PLANET_ROAD_PAIRS) {
    if (minAngularDistanceToSegment(dir, a, b) < 0.032) {
      return { alt: 0.135, surface: 'road' }
    }
  }
  if (continentSignedAngle(dir) <= 0.015) {
    const rDelta = planetSurfaceRadius(dir) - PLANET_RADIUS
    return { alt: Math.max(-0.18, rDelta + 0.075), surface: 'land' }
  }
  return { alt: -0.22, surface: 'water' }
}
