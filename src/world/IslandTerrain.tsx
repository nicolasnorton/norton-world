import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ALLOWED_PROJECTS, ZONES, type TimeOfDay } from '../data/worldData'
import {
  PLANET_BRIDGES,
  PLANET_RADIUS,
  continentSignedAngle,
  facingQuaternion,
  isOnLand,
  latLonToDir,
  minAngularDistanceToBridge,
  planetSurfaceRadius,
  surfacePosition,
  surfaceQuaternion,
} from './planetMath'

function minAngularDistanceToSegment(dir: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3): number {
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
import {
  createCompassRoseTexture,
  createMeadowTexture,
  createRampChevronTexture,
  createStonePlazaTexture,
  createWoodPlankTexture,
} from './proceduralTextures'

function createPlazaHintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.clearRect(0, 0, 512, 128)
    ctx.fillStyle = 'rgba(20, 24, 28, 0.55)'
    ctx.beginPath()
    ctx.roundRect(18, 22, 476, 84, 20)
    ctx.fill()

    ctx.fillStyle = '#f8ecd7'
    ctx.font = 'bold 25px "Space Grotesk", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('WASD DRIVE  •  SPACE JUMP  •  G SWITCH CAR', 256, 64)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function buildSculptedPlanetGeometry(timeOfDay: TimeOfDay): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(PLANET_RADIUS, 96, 64)
  const posAttr = geo.attributes.position
  const colors = new Float32Array(posAttr.count * 3)

  const meadowCol = new THREE.Color(
    timeOfDay === 'twilight' ? '#244736' : timeOfDay === 'golden' ? '#58823c' : '#4f8c42'
  )
  const meadowHi = new THREE.Color(
    timeOfDay === 'twilight' ? '#315c47' : timeOfDay === 'golden' ? '#6d9b44' : '#65a84c'
  )
  const sandCol = new THREE.Color(timeOfDay === 'twilight' ? '#70634d' : '#dec392')
  const seaCol = new THREE.Color(timeOfDay === 'twilight' ? '#132d3d' : '#1b4f61')

  const v = new THREE.Vector3()
  const c = new THREE.Color()

  for (let i = 0; i < posAttr.count; i++) {
    v.set(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i)).normalize()
    const radius = planetSurfaceRadius(v)
    posAttr.setXYZ(i, v.x * radius, v.y * radius, v.z * radius)

    const edge = continentSignedAngle(v)
    if (edge > 0.015) {
      c.copy(seaCol)
    } else if (edge > -0.055) {
      const t = THREE.MathUtils.smoothstep(edge, -0.055, 0.015)
      c.copy(meadowCol).lerp(sandCol, t)
    } else {
      const n = Math.sin(v.x * 19 + v.z * 14) * Math.cos(v.y * 17) * 0.5 + 0.5
      c.copy(meadowCol).lerp(meadowHi, n * 0.65)
    }
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

function CurvedStoneRoad({
  fromDir,
  toDir,
  stoneTex,
  isTwilight,
}: {
  fromDir: THREE.Vector3
  toDir: THREE.Vector3
  stoneTex: THREE.CanvasTexture
  isTwilight: boolean
}) {
  const segments = useMemo(() => {
    const out: { pos: THREE.Vector3; quat: THREE.Quaternion; len: number }[] = []
    const totalAngle = fromDir.angleTo(toDir)
    const steps = Math.max(4, Math.ceil((totalAngle * PLANET_RADIUS) / 4.2))
    const dirA = new THREE.Vector3()
    const dirB = new THREE.Vector3()
    for (let i = 0; i < steps; i++) {
      dirA.copy(fromDir).lerp(toDir, i / steps).normalize()
      dirB.copy(fromDir).lerp(toDir, (i + 1) / steps).normalize()
      const midDir = dirA.clone().add(dirB).normalize()
      const pA = dirA.clone().multiplyScalar(PLANET_RADIUS + 0.03)
      const pB = dirB.clone().multiplyScalar(PLANET_RADIUS + 0.03)
      out.push({
        pos: midDir.clone().multiplyScalar(PLANET_RADIUS + 0.045),
        quat: facingQuaternion(midDir, dirB),
        len: pA.distanceTo(pB) + 0.25,
      })
    }
    return out
  }, [fromDir, toDir])

  return (
    <group>
      {segments.map((seg, idx) => (
        <mesh key={idx} position={seg.pos} quaternion={seg.quat} receiveShadow>
          <boxGeometry args={[2.75, 0.09, seg.len]} />
          <meshStandardMaterial map={stoneTex} color={isTwilight ? '#8c7e6a' : '#fff5e2'} roughness={0.88} />
        </mesh>
      ))}
    </group>
  )
}

function SphericalSuspensionBridge({
  from,
  to,
  width,
  accentColor,
  woodTex,
  isTwilight,
}: {
  from: THREE.Vector3
  to: THREE.Vector3
  width: number
  accentColor: string
  woodTex: THREE.CanvasTexture
  isTwilight: boolean
}) {
  const { plankSteps, towers } = useMemo(() => {
    const totalAngle = from.angleTo(to)
    const count = Math.max(8, Math.ceil((totalAngle * PLANET_RADIUS) / 2.6))
    const planks: { pos: THREE.Vector3; quat: THREE.Quaternion; len: number; isPost: boolean }[] = []
    for (let i = 0; i < count; i++) {
      const tA = i / count
      const tB = (i + 1) / count
      const dA = from.clone().lerp(to, tA).normalize()
      const dB = from.clone().lerp(to, tB).normalize()
      const mid = dA.clone().add(dB).normalize()
      const arcBoost = Math.sin(((tA + tB) * 0.5) * Math.PI) * 0.38
      const len = dA.distanceTo(dB) * PLANET_RADIUS + 0.22
      planks.push({
        pos: mid.clone().multiplyScalar(PLANET_RADIUS + 0.06 + arcBoost),
        quat: facingQuaternion(mid, dB),
        len,
        isPost: i % 2 === 0,
      })
    }
    const tList = [0.22, 0.78].map((t) => {
      const d = from.clone().lerp(to, t).normalize()
      const next = from.clone().lerp(to, Math.min(1, t + 0.05)).normalize()
      const arcBoost = Math.sin(t * Math.PI) * 0.38
      return {
        pos: d.clone().multiplyScalar(PLANET_RADIUS + 0.06 + arcBoost),
        quat: facingQuaternion(d, next),
      }
    })
    return { plankSteps: planks, towers: tList }
  }, [from, to])

  const halfW = width / 2
  return (
    <group>
      {plankSteps.map((s, idx) => (
        <group key={`plank-${idx}`} position={s.pos} quaternion={s.quat}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[width, 0.24, s.len]} />
            <meshStandardMaterial map={woodTex} color={isTwilight ? '#8c694b' : '#ffffff'} roughness={0.84} />
          </mesh>
          <mesh position={[0, 0.13, 0]}>
            <boxGeometry args={[0.24, 0.02, s.len]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={isTwilight ? 1.1 : 0.35} />
          </mesh>
          {[-halfW + 0.18, halfW - 0.18].map((rx, rIdx) => (
            <group key={`rail-${rIdx}`} position={[rx, 0, 0]}>
              <mesh castShadow position={[0, 0.65, 0]}>
                <boxGeometry args={[0.16, 0.12, s.len]} />
                <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.45} />
              </mesh>
              {s.isPost && (
                <>
                  <mesh position={[0, 0.35, 0]}>
                    <cylinderGeometry args={[0.11, 0.12, 0.7, 8]} />
                    <meshStandardMaterial color="#1e293b" />
                  </mesh>
                  <mesh position={[0, 0.78, 0]}>
                    <sphereGeometry args={[0.12, 8, 8]} />
                    <meshStandardMaterial color="#fffbeb" emissive={accentColor} emissiveIntensity={isTwilight ? 2.1 : 0.9} />
                  </mesh>
                </>
              )}
            </group>
          ))}
        </group>
      ))}
      {towers.map((t, idx) => (
        <group key={`twr-${idx}`} position={t.pos} quaternion={t.quat}>
          {[-halfW + 0.15, halfW - 0.15].map((tx, sIdx) => (
            <group key={`leg-${sIdx}`} position={[tx, 0, 0]}>
              <mesh castShadow position={[0, 2.7, 0]}>
                <boxGeometry args={[0.34, 5.4, 0.34]} />
                <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.38} />
              </mesh>
              <mesh position={[0, 2.8, -3.5]} rotation={[0.58, 0, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 7.2, 6]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.65} />
              </mesh>
              <mesh position={[0, 2.8, 3.5]} rotation={[-0.58, 0, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 7.2, 6]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.65} />
              </mesh>
            </group>
          ))}
          <mesh castShadow position={[0, 5.2, 0]}>
            <boxGeometry args={[width + 0.5, 0.38, 0.38]} />
            <meshStandardMaterial color={accentColor} roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function RadialTree({
  dir,
  scale,
  isTwilight,
  idx,
}: {
  dir: THREE.Vector3
  scale: number
  isTwilight: boolean
  idx: number
}) {
  const canopyRef = useRef<THREE.Group>(null)
  const pos = useMemo(() => surfacePosition(dir, -0.08), [dir])
  const quat = useMemo(() => surfaceQuaternion(dir, idx * 0.9), [dir, idx])

  useFrame(({ clock }) => {
    if (!canopyRef.current) return
    const t = clock.getElapsedTime()
    canopyRef.current.rotation.z = Math.sin(t * 1.3 + idx * 0.9) * 0.035
    canopyRef.current.rotation.x = Math.cos(t * 1.1 + idx * 0.6) * 0.025
  })

  const shadeLeaf = isTwilight ? '#1b3d2d' : '#326b3b'
  const midLeaf = isTwilight ? '#25523d' : '#4a8c45'
  const sunlitLeaf = isTwilight ? '#336b50' : '#74b554'

  return (
    <group position={pos} quaternion={quat} scale={scale}>
      <mesh castShadow position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.17, 0.28, 1.5, 8]} />
        <meshStandardMaterial color="#61422c" roughness={0.9} />
      </mesh>
      <group ref={canopyRef} position={[0, 1.55, 0]}>
        <mesh castShadow position={[-0.45, 0.3, 0.25]}>
          <icosahedronGeometry args={[0.88, 1]} />
          <meshStandardMaterial color={shadeLeaf} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0.48, 0.35, -0.22]}>
          <icosahedronGeometry args={[0.84, 1]} />
          <meshStandardMaterial color={midLeaf} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0.05, 0.9, 0.1]}>
          <icosahedronGeometry args={[0.96, 1]} />
          <meshStandardMaterial color={sunlitLeaf} roughness={0.82} />
        </mesh>
        <mesh castShadow position={[-0.1, 0.2, -0.45]}>
          <icosahedronGeometry args={[0.74, 1]} />
          <meshStandardMaterial color={midLeaf} roughness={0.85} />
        </mesh>
      </group>
    </group>
  )
}

export function IslandTerrain({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const isTwilight = timeOfDay === 'twilight'
  const flameRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (!flameRef.current) return
    const t = clock.getElapsedTime()
    flameRef.current.scale.y = 0.85 + Math.sin(t * 14) * 0.22
    flameRef.current.scale.x = 0.92 + Math.cos(t * 11) * 0.14
  })

  const planetGeo = useMemo(() => buildSculptedPlanetGeometry(timeOfDay), [timeOfDay])
  useEffect(() => () => planetGeo.dispose(), [planetGeo])

  const plazaHintTex = useMemo(() => createPlazaHintTexture(), [])
  const stoneTex = useMemo(() => createStonePlazaTexture(), [])
  const woodTex = useMemo(() => createWoodPlankTexture(), [])
  const rampTex = useMemo(() => createRampChevronTexture(), [])
  const compassTex = useMemo(() => createCompassRoseTexture(), [])
  const meadowTex = useMemo(() => {
    const tex = createMeadowTexture(timeOfDay)
    tex.repeat.set(16, 16)
    return tex
  }, [timeOfDay])

  useEffect(() => {
    return () => {
      plazaHintTex.dispose()
      stoneTex.dispose()
      woodTex.dispose()
      rampTex.dispose()
      compassTex.dispose()
    }
  }, [plazaHintTex, stoneTex, woodTex, rampTex, compassTex])

  useEffect(() => () => meadowTex.dispose(), [meadowTex])

  const northPole = useMemo(() => latLonToDir(90, 0), [])
  const ramp1Dir = useMemo(() => latLonToDir(74, 42), [])
  const ramp2Dir = useMemo(() => latLonToDir(72, -162), [])
  const campfireDir = useMemo(() => latLonToDir(58, 138), [])
  const pierDir = useMemo(() => latLonToDir(47.5, 90), [])

  const roadPairs = useMemo(() => {
    const pole = latLonToDir(90, 0)
    const pairs: [THREE.Vector3, THREE.Vector3][] = [
      [pole, latLonToDir(62, -132)], // Lead Gen
      [pole, latLonToDir(62, -48)],  // CRM
      [pole, latLonToDir(57.5, 90)], // Contact Dock
      [pole, latLonToDir(51, 0)],    // East Bridge approach
      [pole, latLonToDir(51, 180)],  // West Bridge approach
      [pole, latLonToDir(51, -90)],  // North Bridge approach
      [latLonToDir(22, 0), latLonToDir(0, 0)],     // East bridge -> Ads
      [latLonToDir(23, 180), latLonToDir(0, 180)], // West bridge -> Atelier
      [latLonToDir(22, -90), latLonToDir(0, -90)], // North bridge -> AI Lab
    ]
    return pairs
  }, [])

  // Deterministic trees & boulders across Mainland + 3 Equatorial Continents (cleared from roads, billboards & landmarks)
  const { trees, rocks, bushes } = useMemo(() => {
    let seed = 9001
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }

    const landmarkDirs = [pierDir, ramp1Dir, ramp2Dir, campfireDir]
    const billboardDirs = ALLOWED_PROJECTS.map((p) => new THREE.Vector3(...p.billboardDir).normalize())
    const zoneDirs = ZONES.map((z) => new THREE.Vector3(...z.dir).normalize())

    const isClearOfPathsAndFeatures = (dir: THREE.Vector3, minZoneRad: number) => {
      if (zoneDirs.some((zd) => dir.angleTo(zd) < minZoneRad)) return false
      if (billboardDirs.some((bd) => dir.angleTo(bd) < 0.26)) return false
      if (landmarkDirs.some((ld) => dir.angleTo(ld) < 0.14)) return false
      if (minAngularDistanceToBridge(dir) < 0.1) return false
      if (roadPairs.some(([a, b]) => minAngularDistanceToSegment(dir, a, b) < 0.085)) return false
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

    return { trees: tOut, rocks: rOut, bushes: bOut }
  }, [roadPairs, pierDir, ramp1Dir, ramp2Dir, campfireDir])

  return (
    <group>
      {/* Sculpted Continuous Continent & Beach Sphere Core */}
      <mesh geometry={planetGeo} receiveShadow castShadow>
        <meshStandardMaterial map={meadowTex} vertexColors roughness={0.82} metalness={0.03} />
      </mesh>

      {/* North Pole Courtyard Curved Spherical-Cap Plaza */}
      <group>
        <mesh receiveShadow>
          <sphereGeometry args={[PLANET_RADIUS + 0.045, 48, 12, 0, Math.PI * 2, 0, 0.15]} />
          <meshStandardMaterial map={stoneTex} color={isTwilight ? '#9b8e7a' : '#fff8eb'} roughness={0.85} />
        </mesh>
        <mesh
          position={[0, (PLANET_RADIUS + 0.055) * Math.cos(0.15), 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[(PLANET_RADIUS + 0.055) * Math.sin(0.15), 0.11, 10, 48]} />
          <meshStandardMaterial color="#e7a95b" emissive="#e7a95b" emissiveIntensity={isTwilight ? 0.95 : 0.35} />
        </mesh>
        <mesh position={[0, PLANET_RADIUS + 0.055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.6, 3.6]} />
          <meshBasicMaterial map={compassTex} transparent opacity={0.84} depthWrite={false} />
        </mesh>
        <group
          position={surfacePosition(latLonToDir(87, 90), 0.065)}
          quaternion={surfaceQuaternion(latLonToDir(87, 90), 0)}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.6, 0.9]} />
            <meshBasicMaterial map={plazaHintTex} transparent depthWrite={false} />
          </mesh>
        </group>
      </group>

      {/* Curved Great-Circle Stone Roads */}
      {roadPairs.map(([fromDir, toDir], idx) => (
        <CurvedStoneRoad
          key={`road-${idx}`}
          fromDir={fromDir}
          toDir={toDir}
          stoneTex={stoneTex}
          isTwilight={isTwilight}
        />
      ))}

      {/* 3 Curved Suspension Bridges Across Ocean Straits */}
      {PLANET_BRIDGES.map((b) => (
        <SphericalSuspensionBridge
          key={b.id}
          from={b.from}
          to={b.to}
          width={b.width}
          accentColor={b.color}
          woodTex={woodTex}
          isTwilight={isTwilight}
        />
      ))}

      {/* Timber Pier jutting into the ocean past Contact Dock */}
      <group position={surfacePosition(pierDir, 0.08)} quaternion={facingQuaternion(pierDir, latLonToDir(40, 90))}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[4.6, 0.22, 11]} />
          <meshStandardMaterial map={woodTex} color={isTwilight ? '#8c694b' : '#ffffff'} roughness={0.86} />
        </mesh>
        {[-4.2, 0, 4.2].map((pz, idx) => (
          <group key={`pp-${idx}`}>
            <mesh position={[-2.05, 0.36, pz]}>
              <cylinderGeometry args={[0.14, 0.16, 0.7, 8]} />
              <meshStandardMaterial color="#3b2619" />
            </mesh>
            <mesh position={[2.05, 0.36, pz]}>
              <cylinderGeometry args={[0.14, 0.16, 0.7, 8]} />
              <meshStandardMaterial color="#3b2619" />
            </mesh>
            <mesh position={[-2.05, 0.74, pz]}>
              <sphereGeometry args={[0.12, 8, 8]} />
              <meshStandardMaterial color="#fff4d6" emissive="#f59e0b" emissiveIntensity={isTwilight ? 2.1 : 0.9} />
            </mesh>
            <mesh position={[2.05, 0.74, pz]}>
              <sphereGeometry args={[0.12, 8, 8]} />
              <meshStandardMaterial color="#fff4d6" emissive="#f59e0b" emissiveIntensity={isTwilight ? 2.1 : 0.9} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Playable Radial Stunt Ramps */}
      {[
        { dir: ramp1Dir, target: northPole },
        { dir: ramp2Dir, target: northPole },
      ].map((r, idx) => (
        <group
          key={`ramp-${idx}`}
          position={surfacePosition(r.dir, 0.34)}
          quaternion={facingQuaternion(r.dir, r.target)}
        >
          <mesh castShadow receiveShadow rotation={[-0.24, 0, 0]}>
            <boxGeometry args={[3.2, 0.28, 4.2]} />
            <meshStandardMaterial map={rampTex} roughness={0.72} />
          </mesh>
        </group>
      ))}

      {/* Painterly Trees Growing Radially Across Continents */}
      {trees.map((t, idx) => (
        <RadialTree key={`tree-${idx}`} dir={t.dir} scale={t.s} isTwilight={isTwilight} idx={idx} />
      ))}

      {/* Flowering Bushes */}
      {bushes.map((b, idx) => (
        <group
          key={`bush-${idx}`}
          position={surfacePosition(b.dir, -0.02)}
          quaternion={surfaceQuaternion(b.dir, idx * 0.7)}
        >
          <mesh castShadow position={[0, 0.35, 0]}>
            <icosahedronGeometry args={[0.52, 1]} />
            <meshStandardMaterial color={isTwilight ? '#1f4433' : '#3d7d40'} roughness={0.88} />
          </mesh>
          <mesh position={[0.2, 0.55, 0.18]}>
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshStandardMaterial color={b.bloom} roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Coastal Granite Boulders */}
      {rocks.map((r, idx) => (
        <mesh
          key={`rock-${idx}`}
          position={surfacePosition(r.dir, -0.2)}
          quaternion={surfaceQuaternion(r.dir, r.rot)}
          scale={[r.s, r.s * 0.72, r.s * 0.9]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[1.15, 0]} />
          <meshStandardMaterial color={isTwilight ? '#3a464b' : '#768287'} roughness={0.94} />
        </mesh>
      ))}

      {/* Beachfront Campfire & Striped Umbrella Nook */}
      <group position={surfacePosition(campfireDir, 0)} quaternion={surfaceQuaternion(campfireDir, 0.4)}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i / 8) * Math.PI * 2
          return (
            <mesh key={`stone-${i}`} castShadow position={[Math.cos(a) * 0.72, 0.14, Math.sin(a) * 0.72]}>
              <dodecahedronGeometry args={[0.2, 0]} />
              <meshStandardMaterial color="#64748b" roughness={0.92} />
            </mesh>
          )
        })}
        <mesh ref={flameRef} position={[0, 0.44, 0]}>
          <coneGeometry args={[0.24, 0.62, 8]} />
          <meshStandardMaterial color="#fb923c" emissive="#f97316" emissiveIntensity={isTwilight ? 2.4 : 1.5} />
        </mesh>
        <group position={[1.6, 0, -1.3]}>
          <mesh castShadow position={[0, 1.35, 0]}>
            <cylinderGeometry args={[0.05, 0.06, 2.7, 8]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.6} />
          </mesh>
          <mesh castShadow position={[0, 2.58, 0]} rotation={[0.12, 0, 0.08]}>
            <coneGeometry args={[1.65, 0.62, 8]} />
            <meshStandardMaterial color="#ef4444" roughness={0.7} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
