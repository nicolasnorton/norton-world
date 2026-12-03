import { Sparkles } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { TimeOfDay } from '../data/worldData'

interface PresetConfig {
  skyTop: string
  skyMid: string
  skyHorizon: string
  fogColor: string
  sunPos: [number, number, number]
  sunColor: string
  sunIntensity: number
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  waterShallow: string
  waterDeep: string
  sunDiscColor: string
}

const PRESETS: Record<TimeOfDay, PresetConfig> = {
  golden: {
    skyTop: '#244e78',
    skyMid: '#7ea8c7',
    skyHorizon: '#f8d29c',
    fogColor: '#e8cda8',
    sunPos: [44, 24, -38],
    sunColor: '#ffcf8b',
    sunIntensity: 2.35,
    hemiSky: '#a8d5f2',
    hemiGround: '#d8b786',
    hemiIntensity: 1.05,
    waterShallow: '#28a9a6',
    waterDeep: '#0d4c68',
    sunDiscColor: '#ffe9ba',
  },
  day: {
    skyTop: '#256bb8',
    skyMid: '#79beee',
    skyHorizon: '#dff2fc',
    fogColor: '#cde8f6',
    sunPos: [30, 48, 22],
    sunColor: '#fff9ea',
    sunIntensity: 2.2,
    hemiSky: '#b8e3ff',
    hemiGround: '#c9c49d',
    hemiIntensity: 1.15,
    waterShallow: '#25b5b8',
    waterDeep: '#0c597d',
    sunDiscColor: '#fffbe6',
  },
  twilight: {
    skyTop: '#0b1628',
    skyMid: '#1e3556',
    skyHorizon: '#56446b',
    fogColor: '#1b283f',
    sunPos: [-28, 30, -34],
    sunColor: '#a3c8f5',
    sunIntensity: 1.25,
    hemiSky: '#688fc4',
    hemiGround: '#24352f',
    hemiIntensity: 0.78,
    waterShallow: '#144e61',
    waterDeep: '#081c2c',
    sunDiscColor: '#e5f0ff',
  },
}

const SKY_VERT = /* glsl */ `
varying vec3 vWorldPos;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const SKY_FRAG = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uHorizon;
varying vec3 vWorldPos;
void main() {
  float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.34, h));
  col = mix(col, uTop, smoothstep(0.32, 0.92, h));
  gl_FragColor = vec4(col, 1.0);
}
`

const WATER_VERT = /* glsl */ `
uniform float uTime;
varying vec2 vWorldXZ;
varying float vWave;
void main() {
  vec3 pos = position;
  vec4 wp = modelMatrix * vec4(pos, 1.0);
  float w1 = sin(wp.x * 0.14 + uTime * 1.15) * 0.12;
  float w2 = cos(wp.z * 0.18 + uTime * 0.95) * 0.1;
  float w3 = sin((wp.x + wp.z) * 0.28 - uTime * 1.4) * 0.06;
  pos.y += w1 + w2 + w3;
  vWave = w1 + w2 + w3;
  vWorldXZ = wp.xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`

const WATER_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uSunColor;
varying vec2 vWorldXZ;
varying float vWave;
void main() {
  // Island footprint is a rounded square roughly 40 units half-extent
  vec2 q = abs(vWorldXZ) - vec2(37.5, 37.5);
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);

  float depthFactor = smoothstep(0.0, 26.0, max(0.0, dist));
  vec3 base = mix(uShallow, uDeep, depthFactor);

  // Sunlit wave crest highlight
  float crest = smoothstep(0.06, 0.24, vWave);
  base = mix(base, uSunColor, crest * 0.22);

  // Animated shoreline foam ring hugging the beach edge
  float ripple = sin(dist * 1.7 - uTime * 2.2) * 0.5 + 0.5;
  float shoreZone = 1.0 - smoothstep(0.2, 4.2, max(0.0, dist));
  float foam = shoreZone * smoothstep(0.45, 0.85, ripple + shoreZone * 0.45);
  vec3 finalColor = mix(base, vec3(0.95, 0.98, 1.0), foam * 0.72);

  gl_FragColor = vec4(finalColor, 0.96);
}
`

function DriftingClouds({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const groupRef = useRef<THREE.Group>(null)
  const cloudColor = timeOfDay === 'twilight' ? '#495a7a' : timeOfDay === 'golden' ? '#fff0db' : '#ffffff'

  const clouds = useMemo(
    () => [
      { pos: [-45, 28, -55] as [number, number, number], scale: 1.4 },
      { pos: [18, 32, -68] as [number, number, number], scale: 1.8 },
      { pos: [58, 26, -34] as [number, number, number], scale: 1.3 },
      { pos: [-62, 30, 12] as [number, number, number], scale: 1.5 },
      { pos: [48, 29, 48] as [number, number, number], scale: 1.4 },
      { pos: [-26, 33, 62] as [number, number, number], scale: 1.6 },
    ],
    []
  )

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.006
    }
  })

  return (
    <group ref={groupRef}>
      {clouds.map((c, idx) => (
        <group key={idx} position={c.pos} scale={c.scale}>
          <mesh position={[0, 0, 0]}>
            <dodecahedronGeometry args={[3.4, 0]} />
            <meshStandardMaterial color={cloudColor} roughness={0.95} />
          </mesh>
          <mesh position={[2.8, -0.4, 0.6]}>
            <dodecahedronGeometry args={[2.5, 0]} />
            <meshStandardMaterial color={cloudColor} roughness={0.95} />
          </mesh>
          <mesh position={[-2.6, -0.5, -0.4]}>
            <dodecahedronGeometry args={[2.3, 0]} />
            <meshStandardMaterial color={cloudColor} roughness={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function DistantArchipelago({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const peakColor = timeOfDay === 'twilight' ? '#172538' : timeOfDay === 'golden' ? '#6b7e8c' : '#5f8799'
  const peaks = useMemo(
    () => [
      [-85, -1, -80, 16, 14],
      [-55, -1, -95, 22, 18],
      [68, -1, -88, 19, 15],
      [96, -1, -48, 15, 11],
      [-98, -1, 35, 18, 14],
      [94, -1, 64, 21, 16],
    ],
    []
  )

  return (
    <group>
      {peaks.map(([x, y, z, r, h], idx) => (
        <mesh key={idx} position={[x, y + h * 0.35, z]}>
          <coneGeometry args={[r, h, 6]} />
          <meshStandardMaterial color={peakColor} roughness={0.95} />
        </mesh>
      ))}
    </group>
  )
}

function SoaringSeagulls({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const birdRefs = useRef<(THREE.Group | null)[]>([])
  const leftWingRefs = useRef<(THREE.Mesh | null)[]>([])
  const rightWingRefs = useRef<(THREE.Mesh | null)[]>([])

  const birds = useMemo(
    () => [
      { radius: 18, height: 15.5, speed: 0.24, phase: 0.2, flapOffset: 0.0 },
      { radius: 22, height: 17.2, speed: 0.2, phase: 1.4, flapOffset: 1.3 },
      { radius: 26, height: 14.4, speed: 0.27, phase: 2.7, flapOffset: 2.6 },
      { radius: 15, height: 18.8, speed: 0.22, phase: 4.1, flapOffset: 3.9 },
      { radius: 29, height: 16.3, speed: 0.18, phase: 5.3, flapOffset: 5.0 },
    ],
    []
  )

  const featherColor = timeOfDay === 'twilight' ? '#cbd5e1' : '#ffffff'

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    birds.forEach((b, idx) => {
      const grp = birdRefs.current[idx]
      if (!grp) return
      const angle = t * b.speed + b.phase
      const nx = Math.cos(angle) * b.radius
      const nz = Math.sin(angle) * b.radius
      const ny = b.height + Math.sin(t * 0.9 + b.phase) * 0.85
      grp.position.set(nx, ny, nz)
      // Face tangent along orbit
      grp.rotation.y = -angle
      grp.rotation.z = 0.14

      const flap = Math.sin(t * 5.6 + b.flapOffset) * 0.48
      if (leftWingRefs.current[idx]) {
        leftWingRefs.current[idx]!.rotation.z = flap
      }
      if (rightWingRefs.current[idx]) {
        rightWingRefs.current[idx]!.rotation.z = -flap
      }
    })
  })

  return (
    <group>
      {birds.map((_, idx) => (
        <group
          key={idx}
          ref={(el) => {
            birdRefs.current[idx] = el
          }}
        >
          {/* Slender body */}
          <mesh>
            <boxGeometry args={[0.16, 0.12, 0.56]} />
            <meshStandardMaterial color={featherColor} roughness={0.6} />
          </mesh>
          {/* Flapping left & right gull wings */}
          <mesh
            ref={(el) => {
              leftWingRefs.current[idx] = el
            }}
            position={[-0.36, 0.04, 0]}
          >
            <boxGeometry args={[0.68, 0.035, 0.22]} />
            <meshStandardMaterial color={featherColor} roughness={0.65} />
          </mesh>
          <mesh
            ref={(el) => {
              rightWingRefs.current[idx] = el
            }}
            position={[0.36, 0.04, 0]}
          >
            <boxGeometry args={[0.68, 0.035, 0.22]} />
            <meshStandardMaterial color={featherColor} roughness={0.65} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function createSunHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 126)
    grad.addColorStop(0, 'rgba(255, 248, 224, 0.95)')
    grad.addColorStop(0.28, 'rgba(255, 214, 145, 0.55)')
    grad.addColorStop(0.65, 'rgba(251, 191, 36, 0.16)')
    grad.addColorStop(1, 'rgba(251, 191, 36, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 256, 256)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function WorldEnvironment({
  timeOfDay,
  lowPower,
}: {
  timeOfDay: TimeOfDay
  lowPower: boolean
}) {
  const preset = PRESETS[timeOfDay]
  const sunHaloTex = useMemo(() => createSunHaloTexture(), [])
  useEffect(() => () => sunHaloTex.dispose(), [sunHaloTex])

  const skyUniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(preset.skyTop) },
      uMid: { value: new THREE.Color(preset.skyMid) },
      uHorizon: { value: new THREE.Color(preset.skyHorizon) },
    }),
    []
  )

  const waterUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uShallow: { value: new THREE.Color(preset.waterShallow) },
      uDeep: { value: new THREE.Color(preset.waterDeep) },
      uSunColor: { value: new THREE.Color(preset.sunColor) },
    }),
    []
  )

  // Keep uniforms reactive when switching Time of Day
  skyUniforms.uTop.value.set(preset.skyTop)
  skyUniforms.uMid.value.set(preset.skyMid)
  skyUniforms.uHorizon.value.set(preset.skyHorizon)

  waterUniforms.uShallow.value.set(preset.waterShallow)
  waterUniforms.uDeep.value.set(preset.waterDeep)
  waterUniforms.uSunColor.value.set(preset.sunColor)

  useFrame(({ clock }) => {
    waterUniforms.uTime.value = lowPower ? 0 : clock.getElapsedTime()
  })

  return (
    <>
      <color attach="background" args={[preset.fogColor]} />
      <fog attach="fog" args={[preset.fogColor, 62, 165]} />

      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]} />
      <directionalLight
        position={preset.sunPos}
        intensity={preset.sunIntensity}
        color={preset.sunColor}
        castShadow={!lowPower}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-44}
        shadow-camera-right={44}
        shadow-camera-top={44}
        shadow-camera-bottom={-44}
        shadow-camera-near={5}
        shadow-camera-far={130}
      />

      {/* Gradient Sky Dome */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[190, 28, 18]} />
        <shaderMaterial
          vertexShader={SKY_VERT}
          fragmentShader={SKY_FRAG}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Sun / Moon Disc + Additive Halo */}
      <group position={[preset.sunPos[0] * 2.2, preset.sunPos[1] * 2.0, preset.sunPos[2] * 2.2]}>
        <mesh>
          <sphereGeometry args={[4.8, 20, 20]} />
          <meshBasicMaterial color={preset.sunDiscColor} />
        </mesh>
        <sprite scale={[32, 32, 1]}>
          <spriteMaterial
            map={sunHaloTex}
            color={preset.sunColor}
            transparent
            opacity={timeOfDay === 'twilight' ? 0.45 : 0.78}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      </group>

      <DriftingClouds timeOfDay={timeOfDay} />
      <DistantArchipelago timeOfDay={timeOfDay} />
      {!lowPower && <SoaringSeagulls timeOfDay={timeOfDay} />}

      {/* Animated Coastal Ocean */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.78, 0]}>
        <planeGeometry args={[320, 320, lowPower ? 16 : 64, lowPower ? 16 : 64]} />
        <shaderMaterial
          vertexShader={WATER_VERT}
          fragmentShader={WATER_FRAG}
          uniforms={waterUniforms}
          transparent
        />
      </mesh>

      {/* Warm sunlit floating motes */}
      {!lowPower && (
        <Sparkles
          count={65}
          scale={[70, 12, 70]}
          size={1.8}
          speed={0.25}
          opacity={timeOfDay === 'twilight' ? 0.55 : 0.35}
          color={timeOfDay === 'twilight' ? '#f5d096' : '#fff5db'}
        />
      )}

      {/* Glowing Amber Fireflies Over the Meadow at Twilight */}
      {!lowPower && timeOfDay === 'twilight' && (
        <Sparkles
          count={85}
          position={[0, 1.5, 0]}
          scale={[58, 2.6, 58]}
          size={3.2}
          speed={0.45}
          opacity={0.85}
          color="#fde047"
        />
      )}
    </>
  )
}
