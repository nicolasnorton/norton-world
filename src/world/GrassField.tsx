import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ZONES, type TimeOfDay } from '../data/worldData'
import type { RoverTelemetry } from './PlayerRover'

const BLADE_COUNT = 2600

const GRASS_VERT = /* glsl */ `
uniform float uTime;
uniform vec3 uRoverPos;
varying float vHeightPct;
varying float vTint;

void main() {
  vHeightPct = clamp(position.y / 0.48, 0.0, 1.0);
  vec4 instPos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vTint = fract(sin(dot(instPos.xz, vec2(12.9898, 78.233))) * 43758.5453);

  vec3 local = position;

  // Traveling wind gust wave inspired by bruno-simon.com Wind + Grass
  float gust = sin(instPos.x * 0.22 + instPos.z * 0.16 + uTime * 2.1) * 0.14
             + cos(instPos.x * 0.45 - uTime * 1.4) * 0.06;
  local.x += gust * vHeightPct * vHeightPct;
  local.z += gust * 0.55 * vHeightPct * vHeightPct;

  // Vehicle-interactive grass bending under & around rover tires
  vec2 delta = instPos.xz - uRoverPos.xz;
  float dist = length(delta);
  float flattenRadius = 2.3;
  if (dist < flattenRadius && uRoverPos.y < 1.8) {
    float push = (1.0 - dist / flattenRadius);
    vec2 dir = dist > 0.001 ? delta / dist : vec2(1.0, 0.0);
    local.x += dir.x * push * 0.42 * vHeightPct;
    local.z += dir.y * push * 0.42 * vHeightPct;
    local.y *= mix(1.0, 0.25, push * 0.85);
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
  vec3 col = mix(uBaseColor, uTipColor, smoothstep(0.1, 0.95, vHeightPct));
  col *= 0.88 + vTint * 0.24;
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

export function GrassField({
  timeOfDay,
  lowPower,
  telemetryRef,
}: {
  timeOfDay: TimeOfDay
  lowPower: boolean
  telemetryRef: React.MutableRefObject<RoverTelemetry>
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)

  const bladeGeo = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.065, 0.48, 3)
    geo.translate(0, 0.24, 0)
    return geo
  }, [])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRoverPos: { value: new THREE.Vector3(0, 0, 4.5) },
      uBaseColor: { value: new THREE.Color('#396935') },
      uTipColor: { value: new THREE.Color('#8ec261') },
    }),
    []
  )

  if (timeOfDay === 'twilight') {
    uniforms.uBaseColor.value.set('#1a3329')
    uniforms.uTipColor.value.set('#43785a')
  } else if (timeOfDay === 'golden') {
    uniforms.uBaseColor.value.set('#44753a')
    uniforms.uTipColor.value.set('#a7cf63')
  } else {
    uniforms.uBaseColor.value.set('#3f783b')
    uniforms.uTipColor.value.set('#84c95b')
  }

  const transforms = useMemo(() => {
    const list: { x: number; z: number; rotY: number; scaleY: number; scaleXZ: number }[] = []
    let seed = 1337
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }

    let attempts = 0
    while (list.length < BLADE_COUNT && attempts < BLADE_COUNT * 4) {
      attempts += 1
      const x = (rand() - 0.5) * 67
      const z = (rand() - 0.5) * 67

      // Keep central sandstone courtyard clear
      if (Math.hypot(x, z) < 8.4) continue

      // Keep zone activation pads clear
      let inPad = false
      for (const zDef of ZONES) {
        if (Math.hypot(x - zDef.position[0], z - zDef.position[2]) < zDef.radius * 0.78) {
          inPad = true
          break
        }
      }
      if (inPad) continue

      // Keep radial sandstone roads clear
      let onRoad = false
      for (const zDef of ZONES) {
        if (zDef.id === 'courtyard') continue
        if (distToSegment(x, z, 0, 0, zDef.position[0], zDef.position[2]) < 2.2) {
          onRoad = true
          break
        }
      }
      if (onRoad) continue

      list.push({
        x,
        z,
        rotY: rand() * Math.PI * 2,
        scaleY: 0.72 + rand() * 0.75,
        scaleXZ: 0.8 + rand() * 0.55,
      })
    }
    return list
  }, [])

  useEffect(() => {
    if (lowPower || !meshRef.current) return
    const dummy = new THREE.Object3D()
    transforms.forEach((t, idx) => {
      dummy.position.set(t.x, 0, t.z)
      dummy.rotation.set(0, t.rotY, 0)
      dummy.scale.set(t.scaleXZ, t.scaleY, t.scaleXZ)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(idx, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  }, [lowPower, transforms])

  useEffect(() => () => bladeGeo.dispose(), [bladeGeo])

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
    <instancedMesh
      ref={meshRef}
      args={[bladeGeo, undefined, transforms.length]}
      frustumCulled={false}
    >
      <shaderMaterial
        vertexShader={GRASS_VERT}
        fragmentShader={GRASS_FRAG}
        uniforms={uniforms}
      />
    </instancedMesh>
  )
}
