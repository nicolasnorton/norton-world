import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ZONES, type TimeOfDay } from '../data/worldData'
import type { RoverTelemetry } from './PlayerRover'
import { isOnLand, surfacePosition, surfaceQuaternion } from './planetMath'

const TUFT_COUNT = 3600
const FLOWER_COUNT = 480

const GRASS_VERT = /* glsl */ `
uniform float uTime;
uniform vec3 uRoverPos;
varying float vHeightPct;
varying float vTint;

void main() {
  vHeightPct = clamp(position.y / 0.52, 0.0, 1.0);
  vec4 instOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vTint = fract(sin(dot(instOrigin.xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453);

  vec3 n = normalize(instOrigin.xyz);
  vec3 t1 = normalize(cross(abs(n.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), n));
  vec3 t2 = cross(n, t1);

  float gust = sin(instOrigin.x * 0.28 + instOrigin.z * 0.22 + uTime * 2.2) * 0.14
             + cos(instOrigin.y * 0.35 - uTime * 1.5) * 0.06;

  vec4 worldPos = instanceMatrix * vec4(position, 1.0);
  worldPos.xyz += (t1 * gust + t2 * gust * 0.55) * (vHeightPct * vHeightPct);

  // Spherical radial push away from rover anywhere on the globe
  vec3 delta = worldPos.xyz - uRoverPos;
  float dist = length(delta);
  if (dist < 2.5 && dist > 0.001) {
    float push = 1.0 - dist / 2.5;
    vec3 radialOut = normalize(delta - n * dot(delta, n));
    worldPos.xyz += radialOut * push * 0.45 * vHeightPct;
    worldPos.xyz -= n * (push * 0.22 * vHeightPct);
  }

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
  vec4 instOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vHash = fract(sin(dot(instOrigin.xyz, vec3(41.13, 97.41, 19.7))) * 29431.73);

  vec3 n = normalize(instOrigin.xyz);
  vec3 t1 = normalize(cross(abs(n.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), n));

  float sway = sin(instOrigin.x * 0.3 + instOrigin.z * 0.2 + uTime * 2.3 + vHash * 6.28) * 0.12;
  vec4 worldPos = instanceMatrix * vec4(position, 1.0);
  worldPos.xyz += t1 * sway * (vHeightPct * vHeightPct);

  vec3 delta = worldPos.xyz - uRoverPos;
  float dist = length(delta);
  if (dist < 2.5 && dist > 0.001) {
    float push = 1.0 - dist / 2.5;
    vec3 radialOut = normalize(delta - n * dot(delta, n));
    worldPos.xyz += radialOut * push * 0.4 * vHeightPct;
    worldPos.xyz -= n * (push * 0.18 * vHeightPct);
  }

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

void main() {
  vec3 petalTint = vHash < 0.34 ? uPetalA : (vHash < 0.68 ? uPetalB : uPetalC);
  float isPetal = smoothstep(0.65, 0.9, vColor.r);
  vec3 col = mix(vColor, petalTint, isPetal) * uNightDim;
  gl_FragColor = vec4(col, 1.0);
}
`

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
      new THREE.Vector3(blade.ox + lx * cosR - lz * sinR, ly, blade.oz + lx * sinR + lz * cosR)
    const y0 = 0
    const y1 = blade.h * 0.45
    const y2 = blade.h * 0.82
    const y3 = blade.h
    const hw0 = blade.w * 0.5
    const hw1 = blade.w * 0.34
    const hw2 = blade.w * 0.16
    const l0 = toWorld(-hw0, y0, 0)
    const r0 = toWorld(hw0, y0, 0)
    const l1 = toWorld(-hw1, y1, blade.lean * 0.25)
    const r1 = toWorld(hw1, y1, blade.lean * 0.25)
    const l2 = toWorld(-hw2, y2, blade.lean * 0.65)
    const r2 = toWorld(hw2, y2, blade.lean * 0.65)
    const tip = toWorld(0, y3, blade.lean)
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
  pushTri(-0.022, 0, 0, 0.022, 0, 0, 0.01, 0.44, 0.02, stemCol)
  pushTri(-0.022, 0, 0, 0.01, 0.44, 0.02, -0.01, 0.44, 0.02, stemCol)
  const cy = 0.46
  const cz = 0.02
  const r = 0.095
  for (let i = 0; i < 4; i++) {
    const a0 = (i * Math.PI) / 2
    pushTri(
      0,
      cy,
      cz,
      Math.cos(a0 + 0.55) * r,
      cy + 0.035,
      cz + Math.sin(a0 + 0.55) * r,
      Math.cos(a0 - 0.55) * r,
      cy + 0.035,
      cz + Math.sin(a0 - 0.55) * r,
      petalCol
    )
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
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
      uRoverPos: { value: new THREE.Vector3(0, 58, 4) },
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
    const tufts: { pos: THREE.Vector3; quat: THREE.Quaternion; sy: number; sxz: number }[] = []
    const flowers: { pos: THREE.Vector3; quat: THREE.Quaternion; s: number }[] = []
    let seed = 1337
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }

    const zoneDirs = ZONES.map((z) => ({ dir: new THREE.Vector3(...z.dir), rad: z.radius / 58 }))

    const sampleClear = (): THREE.Vector3 | null => {
      const u = rand() * 2 - 1
      const theta = rand() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const dir = new THREE.Vector3(s * Math.cos(theta), u, s * Math.sin(theta)).normalize()
      if (!isOnLand(dir, -0.065)) return null
      for (const z of zoneDirs) {
        if (dir.angleTo(z.dir) < z.rad * 0.85) return null
      }
      return dir
    }

    let attempts = 0
    while (tufts.length < TUFT_COUNT && attempts < TUFT_COUNT * 7) {
      attempts++
      const dir = sampleClear()
      if (!dir) continue
      tufts.push({
        pos: surfacePosition(dir, -0.04),
        quat: surfaceQuaternion(dir, rand() * Math.PI * 2),
        sy: 0.72 + rand() * 0.75,
        sxz: 0.85 + rand() * 0.55,
      })
    }

    attempts = 0
    while (flowers.length < FLOWER_COUNT && attempts < FLOWER_COUNT * 9) {
      attempts++
      const dir = sampleClear()
      if (!dir) continue
      flowers.push({
        pos: surfacePosition(dir, -0.02),
        quat: surfaceQuaternion(dir, rand() * Math.PI * 2),
        s: 0.85 + rand() * 0.45,
      })
    }

    return { tuftTransforms: tufts, flowerTransforms: flowers }
  }, [])

  useEffect(() => {
    if (lowPower) return
    const dummy = new THREE.Object3D()
    if (tuftRef.current) {
      tuftTransforms.forEach((t, idx) => {
        dummy.position.copy(t.pos)
        dummy.quaternion.copy(t.quat)
        dummy.scale.set(t.sxz, t.sy, t.sxz)
        dummy.updateMatrix()
        tuftRef.current!.setMatrixAt(idx, dummy.matrix)
      })
      tuftRef.current.instanceMatrix.needsUpdate = true
    }
    if (flowerRef.current) {
      flowerTransforms.forEach((f, idx) => {
        dummy.position.copy(f.pos)
        dummy.quaternion.copy(f.quat)
        dummy.scale.setScalar(f.s)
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
    uniforms.uRoverPos.value.set(telemetryRef.current.x, telemetryRef.current.y, telemetryRef.current.z)
  })

  if (lowPower) return null

  return (
    <group>
      <instancedMesh ref={tuftRef} args={[tuftGeo, undefined, tuftTransforms.length]} frustumCulled={false}>
        <shaderMaterial vertexShader={GRASS_VERT} fragmentShader={GRASS_FRAG} uniforms={uniforms} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={flowerRef} args={[flowerGeo, undefined, flowerTransforms.length]} frustumCulled={false}>
        <shaderMaterial vertexShader={FLOWER_VERT} fragmentShader={FLOWER_FRAG} uniforms={uniforms} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  )
}
