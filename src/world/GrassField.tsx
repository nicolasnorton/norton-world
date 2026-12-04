import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ZONES, type TimeOfDay } from '../data/worldData'
import type { RoverTelemetry } from './PlayerRover'

const TUFT_COUNT = 5400
const FLOWER_COUNT = 600

const GRASS_VERT = /* glsl */ `
uniform float uTime;
uniform vec3 uRoverPos;
varying float vHeightPct;
varying float vTint;

void main() {
  vHeightPct = clamp(position.y / 0.52, 0.0, 1.0);
  vec4 instPos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vTint = fract(sin(dot(instPos.xz, vec2(12.9898, 78.233))) * 43758.5453);

  vec3 local = position;

  // Traveling wind gust wave inspired by bruno-simon.com Wind + Grass
  float gust = sin(instPos.x * 0.22 + instPos.z * 0.16 + uTime * 2.15) * 0.15
             + cos(instPos.x * 0.45 - uTime * 1.45) * 0.06;
  local.x += gust * vHeightPct * vHeightPct;
  local.z += gust * 0.55 * vHeightPct * vHeightPct;

  // Vehicle-interactive grass bending under & around rover tires
  vec2 delta = instPos.xz - uRoverPos.xz;
  float dist = length(delta);
  float flattenRadius = 2.4;
  if (dist < flattenRadius && uRoverPos.y < 1.8) {
    float push = 1.0 - dist / flattenRadius;
    vec2 dir = dist > 0.001 ? delta / dist : vec2(1.0, 0.0);
    local.x += dir.x * push * 0.46 * vHeightPct;
    local.z += dir.y * push * 0.46 * vHeightPct;
    local.y *= mix(1.0, 0.22, push * 0.85);
  }

  vec4 worldPos = instanceMatrix * vec4(local, 1.0);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`

const GRASS_FRAG = /* glsl */ `
uniform vec3 uBaseColor;
uniform vec3 uTipColor;
varying float vHeightPct;
varying float vTint;

void main() {
  vec3 col = mix(uBaseColor, uTipColor, smoothstep(0.08, 0.95, vHeightPct));
  col *= 0.86 + vTint * 0.28;
  gl_FragColor = vec4(col, 1.0);
}
`

const FLOWER_VERT = /* glsl */ `
uniform float uTime;
uniform vec3 uRoverPos;
attribute vec3 aColor;
varying vec3 vColor;
varying float vHash;
varying float vHeightPct;

void main() {
  vColor = aColor;
  vHeightPct = clamp(position.y / 0.54, 0.0, 1.0);
  vec4 instPos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vHash = fract(sin(dot(instPos.xz, vec2(41.13, 97.41))) * 29431.73);

  vec3 local = position;
  float sway = sin(instPos.x * 0.25 + instPos.z * 0.18 + uTime * 2.3 + vHash * 6.28) * 0.13;
  local.x += sway * vHeightPct * vHeightPct;
  local.z += sway * 0.5 * vHeightPct * vHeightPct;

  vec2 delta = instPos.xz - uRoverPos.xz;
  float dist = length(delta);
  float flattenRadius = 2.4;
  if (dist < flattenRadius && uRoverPos.y < 1.8) {
    float push = 1.0 - dist / flattenRadius;
    vec2 dir = dist > 0.001 ? delta / dist : vec2(1.0, 0.0);
    local.x += dir.x * push * 0.42 * vHeightPct;
    local.z += dir.y * push * 0.42 * vHeightPct;
    local.y *= mix(1.0, 0.28, push * 0.82);
  }

  vec4 worldPos = instanceMatrix * vec4(local, 1.0);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`

const FLOWER_FRAG = /* glsl */ `
uniform vec3 uPetalA;
uniform vec3 uPetalB;
uniform vec3 uPetalC;
uniform float uNightDim;
varying vec3 vColor;
varying float vHash;
varying float vHeightPct;

void main() {
  vec3 petalTint = vHash < 0.34 ? uPetalA : (vHash < 0.68 ? uPetalB : uPetalC);
  // White vertices represent blossom petals; green vertices represent stem
  float isPetal = smoothstep(0.65, 0.9, vColor.r);
  vec3 col = mix(vColor, petalTint, isPetal) * uNightDim;
  gl_FragColor = vec4(col, 1.0);
}
`

function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const vx = bx - ax
  const vz = bz - az
  const wx = px - ax
  const wz = pz - az
  const lenSq = vx * vx + vz * vz
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0
  const cx = ax + t * vx
  const cz = az + t * vz
  return Math.hypot(px - cx, pz - cz)
}

function buildGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = []
  const blades = [
    { ox: 0, oz: 0, rotY: 0.15, h: 0.5, w: 0.068, lean: 0.08 },
    { ox: -0.055, oz: 0.035, rotY: 2.15, h: 0.42, w: 0.058, lean: 0.11 },
    { ox: 0.055, oz: -0.03, rotY: -1.85, h: 0.45, w: 0.06, lean: 0.1 },
  ]

  const addTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
  }

  for (const blade of blades) {
    const cosR = Math.cos(blade.rotY)
    const sinR = Math.sin(blade.rotY)
    const toWorld = (lx: number, ly: number, lz: number) =>
      new THREE.Vector3(
        blade.ox + lx * cosR - lz * sinR,
        ly,
        blade.oz + lx * sinR + lz * cosR
      )

    const y0 = 0
    const y1 = blade.h * 0.45
    const y2 = blade.h * 0.82
    const y3 = blade.h

    const hw0 = blade.w * 0.5
    const hw1 = blade.w * 0.34
    const hw2 = blade.w * 0.16

    const z1 = blade.lean * 0.25
    const z2 = blade.lean * 0.65
    const z3 = blade.lean

    const l0 = toWorld(-hw0, y0, 0)
    const r0 = toWorld(hw0, y0, 0)
    const l1 = toWorld(-hw1, y1, z1)
    const r1 = toWorld(hw1, y1, z1)
    const l2 = toWorld(-hw2, y2, z2)
    const r2 = toWorld(hw2, y2, z2)
    const tip = toWorld(0, y3, z3)

    addTri(l0, r0, r1)
    addTri(l0, r1, l1)
    addTri(l1, r1, r2)
    addTri(l1, r2, l2)
    addTri(l2, r2, tip)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.computeVertexNormals()
  return geo
}

function buildWildflowerGeometry(): THREE.BufferGeometry {
  const positions: number[] = []
  const colors: number[] = []

  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    col: [number, number, number]
  ) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz)
    colors.push(...col, ...col, ...col)
  }

  const stemCol: [number, number, number] = [0.24, 0.52, 0.23]
  const petalCol: [number, number, number] = [1, 1, 1]
  const centerCol: [number, number, number] = [0.96, 0.72, 0.16]

  // Slender crossed green stem
  pushTri(-0.022, 0, 0, 0.022, 0, 0, 0.01, 0.44, 0.02, stemCol)
  pushTri(-0.022, 0, 0, 0.01, 0.44, 0.02, -0.01, 0.44, 0.02, stemCol)

  // 4-petal tilted blossom crown around y = 0.44..0.52
  const cy = 0.46
  const cz = 0.02
  const r = 0.095
  for (let i = 0; i < 4; i++) {
    const a0 = (i * Math.PI) / 2
    const a1 = a0 + 0.55
    const a2 = a0 - 0.55
    pushTri(
      0,
      cy,
      cz,
      Math.cos(a1) * r,
      cy + 0.035,
      cz + Math.sin(a1) * r,
      Math.cos(a2) * r,
      cy + 0.035,
      cz + Math.sin(a2) * r,
      petalCol
    )
  }

  // Warm pollen center
  pushTri(-0.028, cy + 0.04, cz, 0.028, cy + 0.04, cz, 0, cy + 0.04, cz + 0.032, centerCol)
  pushTri(-0.028, cy + 0.04, cz, 0, cy + 0.04, cz - 0.032, 0.028, cy + 0.04, cz, centerCol)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

const ROAD_SEGMENTS: [number, number, number, number][] = [
  [0, 0, -48, -44],
  [0, 0, 48, -44],
  [0, 0, 0, 66],
  [0, 0, 90, 8],
  [0, 0, -90, 16],
  [0, 0, 0, -90],
  [130, 8, 178, 8],
  [-130, 16, -178, 16],
  [0, -130, 0, -178],
]

function isClearMeadowPoint(x: number, z: number) {
  if (Math.hypot(x, z) < 8.4) return false
  for (const zDef of ZONES) {
    if (Math.hypot(x - zDef.position[0], z - zDef.position[2]) < zDef.radius * 0.78) {
      return false
    }
  }
  for (const [ax, az, bx, bz] of ROAD_SEGMENTS) {
    if (distToSegment(x, z, ax, az, bx, bz) < 2.4) {
      return false
    }
  }
  return true
}

function sampleArchipelagoPoint(rand: () => number): [number, number] {
  const r = rand()
  if (r < 0.52) {
    // Central Mainland (-86..86)
    return [(rand() - 0.5) * 172, (rand() - 0.5) * 172]
  }
  if (r < 0.68) {
    // East Island (178, 8) ±44
    return [178 + (rand() - 0.5) * 88, 8 + (rand() - 0.5) * 88]
  }
  if (r < 0.84) {
    // West Island (-178, 16) ±44
    return [-178 + (rand() - 0.5) * 88, 16 + (rand() - 0.5) * 88]
  }
  // North Island (0, -178) ±44
  return [(rand() - 0.5) * 88, -178 + (rand() - 0.5) * 88]
}

export function GrassField({
  timeOfDay,
  lowPower,
  telemetryRef,
}: {
  timeOfDay: TimeOfDay
  lowPower: boolean
  telemetryRef: React.MutableRefObject<RoverTelemetry>
}) {
  const tuftRef = useRef<THREE.InstancedMesh>(null)
  const flowerRef = useRef<THREE.InstancedMesh>(null)

  const tuftGeo = useMemo(() => buildGrassTuftGeometry(), [])
  const flowerGeo = useMemo(() => buildWildflowerGeometry(), [])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRoverPos: { value: new THREE.Vector3(0, 0, 4.5) },
      uBaseColor: { value: new THREE.Color('#396935') },
      uTipColor: { value: new THREE.Color('#8ec261') },
      uPetalA: { value: new THREE.Color('#fffbeb') },
      uPetalB: { value: new THREE.Color('#fbbf24') },
      uPetalC: { value: new THREE.Color('#fda4af') },
      uNightDim: { value: 1.0 },
    }),
    []
  )

  if (timeOfDay === 'twilight') {
    uniforms.uBaseColor.value.set('#1a3329')
    uniforms.uTipColor.value.set('#43785a')
    uniforms.uNightDim.value = 0.72
  } else if (timeOfDay === 'golden') {
    uniforms.uBaseColor.value.set('#44753a')
    uniforms.uTipColor.value.set('#a7cf63')
    uniforms.uNightDim.value = 1.0
  } else {
    uniforms.uBaseColor.value.set('#3f783b')
    uniforms.uTipColor.value.set('#84c95b')
    uniforms.uNightDim.value = 1.0
  }

  const { tuftTransforms, flowerTransforms } = useMemo(() => {
    const tufts: { x: number; z: number; rotY: number; scaleY: number; scaleXZ: number }[] = []
    const flowers: { x: number; z: number; rotY: number; scale: number }[] = []
    let seed = 1337
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }

    let attempts = 0
    while (tufts.length < TUFT_COUNT && attempts < TUFT_COUNT * 4) {
      attempts += 1
      const [x, z] = sampleArchipelagoPoint(rand)
      if (!isClearMeadowPoint(x, z)) continue
      tufts.push({
        x,
        z,
        rotY: rand() * Math.PI * 2,
        scaleY: 0.72 + rand() * 0.78,
        scaleXZ: 0.82 + rand() * 0.55,
      })
    }

    attempts = 0
    while (flowers.length < FLOWER_COUNT && attempts < FLOWER_COUNT * 6) {
      attempts += 1
      const [x, z] = sampleArchipelagoPoint(rand)
      if (!isClearMeadowPoint(x, z)) continue
      flowers.push({
        x,
        z,
        rotY: rand() * Math.PI * 2,
        scale: 0.85 + rand() * 0.45,
      })
    }

    return { tuftTransforms: tufts, flowerTransforms: flowers }
  }, [])

  useEffect(() => {
    if (lowPower) return
    const dummy = new THREE.Object3D()
    if (tuftRef.current) {
      tuftTransforms.forEach((t, idx) => {
        dummy.position.set(t.x, 0, t.z)
        dummy.rotation.set(0, t.rotY, 0)
        dummy.scale.set(t.scaleXZ, t.scaleY, t.scaleXZ)
        dummy.updateMatrix()
        tuftRef.current!.setMatrixAt(idx, dummy.matrix)
      })
      tuftRef.current.instanceMatrix.needsUpdate = true
    }
    if (flowerRef.current) {
      flowerTransforms.forEach((f, idx) => {
        dummy.position.set(f.x, 0, f.z)
        dummy.rotation.set(0, f.rotY, 0)
        dummy.scale.setScalar(f.scale)
        dummy.updateMatrix()
        flowerRef.current!.setMatrixAt(idx, dummy.matrix)
      })
      flowerRef.current.instanceMatrix.needsUpdate = true
    }
  }, [lowPower, tuftTransforms, flowerTransforms])

  useEffect(() => {
    return () => {
      tuftGeo.dispose()
      flowerGeo.dispose()
    }
  }, [tuftGeo, flowerGeo])

  useFrame(({ clock }) => {
    if (lowPower) return
    uniforms.uTime.value = clock.getElapsedTime()
    uniforms.uRoverPos.value.set(
      telemetryRef.current.x,
      telemetryRef.current.y,
      telemetryRef.current.z
    )
  })

  if (lowPower) return null

  return (
    <group>
      <instancedMesh
        ref={tuftRef}
        args={[tuftGeo, undefined, tuftTransforms.length]}
        frustumCulled={false}
      >
        <shaderMaterial
          vertexShader={GRASS_VERT}
          fragmentShader={GRASS_FRAG}
          uniforms={uniforms}
          side={THREE.DoubleSide}
        />
      </instancedMesh>
      <instancedMesh
        ref={flowerRef}
        args={[flowerGeo, undefined, flowerTransforms.length]}
        frustumCulled={false}
      >
        <shaderMaterial
          vertexShader={FLOWER_VERT}
          fragmentShader={FLOWER_FRAG}
          uniforms={uniforms}
          side={THREE.DoubleSide}
        />
      </instancedMesh>
    </group>
  )
}
