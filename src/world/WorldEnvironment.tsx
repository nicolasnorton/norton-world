import { Sparkles } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { TimeOfDay } from '../data/worldData'
import { OCEAN_RADIUS, PLANET_RADIUS, latLonToDir, surfaceQuaternion } from './planetMath'

interface PresetConfig {
  skyZenith: string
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
  atmoColor: string
}

const PRESETS: Record<TimeOfDay, PresetConfig> = {
  golden: {
    skyZenith: '#1b4978',
    skyMid: '#4c86b8',
    skyHorizon: '#ffd39e',
    fogColor: '#1f3654',
    sunPos: [140, 88, -110],
    sunColor: '#fff0d4',
    sunIntensity: 2.6,
    hemiSky: '#a8d5f2',
    hemiGround: '#4a5568',
    hemiIntensity: 1.05,
    waterShallow: '#2dd4bf',
    waterDeep: '#0c4a6e',
    sunDiscColor: '#ffe9ba',
    atmoColor: '#fbbf24',
  },
  day: {
    skyZenith: '#174f96',
    skyMid: '#4d9de0',
    skyHorizon: '#bfe7fb',
    fogColor: '#3674ad',
    sunPos: [110, 155, 85],
    sunColor: '#fff9ea',
    sunIntensity: 2.25,
    hemiSky: '#c7e8ff',
    hemiGround: '#54665c',
    hemiIntensity: 1.15,
    waterShallow: '#25b8bc',
    waterDeep: '#0b5a82',
    sunDiscColor: '#fffbe6',
    atmoColor: '#7dd3fc',
  },
  twilight: {
    skyZenith: '#050b16',
    skyMid: '#12223d',
    skyHorizon: '#3c2e54',
    fogColor: '#0e192b',
    sunPos: [-110, 95, -135],
    sunColor: '#a3c8f5',
    sunIntensity: 1.35,
    hemiSky: '#688fc4',
    hemiGround: '#1a2733',
    hemiIntensity: 0.85,
    waterShallow: '#145369',
    waterDeep: '#061a2b',
    sunDiscColor: '#e5f0ff',
    atmoColor: '#818cf8',
  },
}

const SKY_VERT = /* glsl */ `
varying vec3 vWorldDir;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldDir = normalize(wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const SKY_FRAG = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
varying vec3 vWorldDir;
void main() {
  float elev = abs(vWorldDir.y);
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.42, elev));
  col = mix(col, uZenith, smoothstep(0.38, 0.92, elev));
  gl_FragColor = vec4(col, 1.0);
}
`

const SPHERICAL_OCEAN_VERT = /* glsl */ `
uniform float uTime;
varying vec3 vDir;
varying float vWave;
void main() {
  vec3 n = normalize(position);
  float w1 = sin(n.x * 16.0 + n.z * 12.0 + uTime * 1.45) * 0.08;
  float w2 = cos(n.y * 18.0 - n.x * 14.0 + uTime * 1.15) * 0.06;
  vec3 displaced = position + n * (w1 + w2);
  vDir = n;
  vWave = w1 + w2;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}
`

const SPHERICAL_OCEAN_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uSunColor;
varying vec3 vDir;
varying float vWave;

float sphereDist(vec3 d, vec3 center, float rad) {
  return acos(clamp(dot(d, center), -1.0, 1.0)) - rad;
}

void main() {
  // Match planetMath.ts CONTINENT_DEFS geodesic radii
  float dMain  = sphereDist(vDir, vec3(0.0, 1.0, 0.0), 0.72);
  float dAds   = sphereDist(vDir, vec3(1.0, 0.0, 0.0), 0.42);
  float dAtel  = sphereDist(vDir, vec3(-1.0, 0.0, 0.0), 0.44);
  float dAi    = sphereDist(vDir, vec3(0.0, 0.0, -1.0), 0.42);
  float dSouth = sphereDist(vDir, vec3(0.0, -1.0, 0.0), 0.25);

  float edge = min(dMain, min(dAds, min(dAtel, min(dAi, dSouth))));
  float shore = max(0.0, edge);
  float depthFactor = smoothstep(0.0, 0.42, shore);
  vec3 base = mix(uShallow, uDeep, depthFactor);

  float crest = smoothstep(0.03, 0.12, vWave);
  base = mix(base, uSunColor, crest * 0.22);

  float ripple = sin(edge * 48.0 - uTime * 2.4) * 0.5 + 0.5;
  float foamZone = 1.0 - smoothstep(0.0, 0.09, shore);
  float foam = foamZone * smoothstep(0.4, 0.85, ripple + foamZone * 0.45);
  vec3 col = mix(base, vec3(0.95, 0.98, 1.0), foam * 0.72);

  gl_FragColor = vec4(col, 0.96);
}
`

const ATMO_VERT = /* glsl */ `
varying vec3 vNormal;
varying vec3 vViewDir;
void main() {
  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPos.xyz);
  gl_Position = projectionMatrix * mvPos;
}
`

const ATMO_FRAG = /* glsl */ `
uniform vec3 uColor;
varying vec3 vNormal;
varying vec3 vViewDir;
void main() {
  float rim = pow(clamp(0.72 - dot(vNormal, vViewDir), 0.0, 1.0), 2.5);
  gl_FragColor = vec4(uColor, rim * 0.34);
}
`

function OrbitingPlanetClouds({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const groupRef = useRef<THREE.Group>(null)
  const cloudColor = timeOfDay === 'twilight' ? '#495a7a' : timeOfDay === 'golden' ? '#fff0db' : '#ffffff'

  const clouds = useMemo(() => {
    const specs: [number, number, number, number][] = [
      [68, -35, PLANET_RADIUS + 16, 0.8],
      [62, 130, PLANET_RADIUS + 18, 0.9],
      [25, -140, PLANET_RADIUS + 17, 0.85],
      [22, 48, PLANET_RADIUS + 20, 0.95],
      [18, -50, PLANET_RADIUS + 16, 0.8],
      [-28, 120, PLANET_RADIUS + 18, 0.88],
      [-22, -25, PLANET_RADIUS + 17, 0.84],
      [-45, 220, PLANET_RADIUS + 19, 0.92],
      [-65, -110, PLANET_RADIUS + 17, 0.8],
      [42, 70, PLANET_RADIUS + 18, 0.85],
    ]
    return specs.map(([lat, lon, r, scale]) => {
      const dir = latLonToDir(lat, lon)
      return {
        pos: dir.clone().multiplyScalar(r).toArray() as [number, number, number],
        quat: surfaceQuaternion(dir, (lon * Math.PI) / 180),
        scale,
      }
    })
  }, [])

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.012
      groupRef.current.rotation.z += delta * 0.004
    }
  })

  return (
    <group ref={groupRef}>
      {clouds.map((c, idx) => (
        <group key={idx} position={c.pos} quaternion={c.quat} scale={c.scale}>
          <mesh position={[0, 0, 0]}>
            <dodecahedronGeometry args={[3.2, 0]} />
            <meshStandardMaterial color={cloudColor} roughness={0.95} />
          </mesh>
          <mesh position={[2.6, -0.35, 0.5]}>
            <dodecahedronGeometry args={[2.3, 0]} />
            <meshStandardMaterial color={cloudColor} roughness={0.95} />
          </mesh>
          <mesh position={[-2.4, -0.4, -0.3]}>
            <dodecahedronGeometry args={[2.1, 0]} />
            <meshStandardMaterial color={cloudColor} roughness={0.95} />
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
      uZenith: { value: new THREE.Color(preset.skyZenith) },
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

  const atmoUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(preset.atmoColor) },
    }),
    []
  )

  skyUniforms.uZenith.value.set(preset.skyZenith)
  skyUniforms.uMid.value.set(preset.skyMid)
  skyUniforms.uHorizon.value.set(preset.skyHorizon)

  waterUniforms.uShallow.value.set(preset.waterShallow)
  waterUniforms.uDeep.value.set(preset.waterDeep)
  waterUniforms.uSunColor.value.set(preset.sunColor)
  atmoUniforms.uColor.value.set(preset.atmoColor)

  useFrame(({ clock }) => {
    waterUniforms.uTime.value = lowPower ? 0 : clock.getElapsedTime()
  })

  return (
    <>
      <color attach="background" args={[preset.fogColor]} />
      <fog attach="fog" args={[preset.fogColor, 175, 420]} />

      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]} />
      <directionalLight
        position={[preset.sunPos[0] * 1.1, preset.sunPos[1] * 1.1, preset.sunPos[2] * 1.1]}
        intensity={preset.sunIntensity}
        color={preset.sunColor}
        castShadow={!lowPower}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-66}
        shadow-camera-right={66}
        shadow-camera-top={66}
        shadow-camera-bottom={-66}
        shadow-camera-near={20}
        shadow-camera-far={340}
      />
      {/* Gentle opposite fill light so equatorial/southern hemispheres never go pitch black */}
      <directionalLight position={[-preset.sunPos[0] * 0.8, -preset.sunPos[1] * 0.8, -preset.sunPos[2] * 0.8]} intensity={0.65} color="#7dd3fc" />

      {/* 360° Atmospheric / Space Dome */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[460, 32, 22]} />
        <shaderMaterial
          vertexShader={SKY_VERT}
          fragmentShader={SKY_FRAG}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Sun / Moon Disc + Additive Halo */}
      <group position={[preset.sunPos[0] * 2.1, preset.sunPos[1] * 2.1, preset.sunPos[2] * 2.1]}>
        <mesh>
          <sphereGeometry args={[12, 20, 20]} />
          <meshBasicMaterial color={preset.sunDiscColor} />
        </mesh>
        <sprite scale={[78, 78, 1]}>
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

      {/* Spherical Ocean Shell */}
      <mesh>
        <sphereGeometry args={[OCEAN_RADIUS, lowPower ? 36 : 80, lowPower ? 24 : 56]} />
        <shaderMaterial
          vertexShader={SPHERICAL_OCEAN_VERT}
          fragmentShader={SPHERICAL_OCEAN_FRAG}
          uniforms={waterUniforms}
          transparent
        />
      </mesh>

      {/* Atmospheric Fresnel Halo Shell Around Planet */}
      <mesh>
        <sphereGeometry args={[PLANET_RADIUS + 3.0, 48, 32]} />
        <shaderMaterial
          vertexShader={ATMO_VERT}
          fragmentShader={ATMO_FRAG}
          uniforms={atmoUniforms}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.BackSide}
        />
      </mesh>

      <OrbitingPlanetClouds timeOfDay={timeOfDay} />

      {/* Starlight / Fireflies Surrounding the Small Planet */}
      {!lowPower && (
        <Sparkles
          count={220}
          scale={[155, 155, 155]}
          size={2.2}
          speed={0.22}
          opacity={timeOfDay === 'twilight' ? 0.85 : 0.4}
          color={timeOfDay === 'twilight' ? '#fde68a' : '#fff5db'}
        />
      )}
    </>
  )
}
