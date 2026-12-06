import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ZONES } from '../data/worldData'
import { CONTINENT_DEFS, continentSignedAngle } from '../world/planetMath'

function createParticleGlowTexture(): THREE.CanvasTexture {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const half = size / 2
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half)
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
    grad.addColorStop(0.3, 'rgba(255, 255, 255, 0.8)')
    grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.16)')
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

function MiniPlanetOrb({
  reducedMotion,
  theme,
}: {
  reducedMotion: boolean
  theme: 'light' | 'dark'
}) {
  const planetRef = useRef<THREE.Group>(null)
  const orbitRing1 = useRef<THREE.Mesh>(null)
  const orbitRing2 = useRef<THREE.Mesh>(null)
  const stardustRef = useRef<THREE.Points>(null)
  const motesRef = useRef<THREE.Points>(null)
  const pointerRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2
      pointerRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  const { terrainGeo, clouds } = useMemo(() => {
    const R = 1.68
    const geo = new THREE.SphereGeometry(R, 48, 32)
    const pos = geo.attributes.position
    const cols = new Float32Array(pos.count * 3)
    const meadow = new THREE.Color('#5a8f43')
    const meadowHi = new THREE.Color('#74b051')
    const sand = new THREE.Color('#e3c998')
    const sea = new THREE.Color('#0f5c78')
    const v = new THREE.Vector3()
    const c = new THREE.Color()

    for (let i = 0; i < pos.count; i++) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize()
      const edge = continentSignedAngle(v)
      let r = R
      if (edge <= 0) {
        r = R - THREE.MathUtils.smoothstep(edge, -0.07, 0) * 0.03
        const noise = Math.sin(v.x * 16 + v.z * 11) * Math.cos(v.y * 14) * 0.5 + 0.5
        if (edge > -0.05) {
          c.copy(meadow).lerp(sand, THREE.MathUtils.smoothstep(edge, -0.05, 0))
        } else {
          c.copy(meadow).lerp(meadowHi, noise * 0.6)
        }
      } else {
        r = R - 0.045 - THREE.MathUtils.smoothstep(edge, 0, 0.14) * 0.03
        c.copy(sea)
      }
      pos.setXYZ(i, v.x * r, v.y * r, v.z * r)
      cols[i * 3] = c.r
      cols[i * 3 + 1] = c.g
      cols[i * 3 + 2] = c.b
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3))
    geo.computeVertexNormals()

    const cloudPos: [number, number, number][] = [
      [1.75, 1.1, 0.65],
      [-1.55, 0.85, 1.15],
      [0.45, -1.65, 1.1],
    ]
    return { terrainGeo: geo, clouds: cloudPos }
  }, [])

  useEffect(() => () => terrainGeo.dispose(), [terrainGeo])

  const glowTexture = useMemo(() => createParticleGlowTexture(), [])
  useEffect(() => () => glowTexture.dispose(), [glowTexture])

  const { stardustGeo, motesGeo } = useMemo(() => {
    const dustCount = 420
    const dPos = new Float32Array(dustCount * 3)
    const dCol = new Float32Array(dustCount * 3)
    const palette =
      theme === 'light'
        ? [new THREE.Color('#1D4ED8'), new THREE.Color('#059669'), new THREE.Color('#2563EB')]
        : [new THREE.Color('#2563EB'), new THREE.Color('#10B981'), new THREE.Color('#F8FAFC')]

    for (let i = 0; i < dustCount; i++) {
      const s1 = Math.sin(i * 12.9898 + 0.5) * 43758.5453
      const s2 = Math.sin(i * 78.233 + 1.7) * 43758.5453
      const s3 = Math.sin(i * 45.164 + 3.1) * 43758.5453
      const r1 = s1 - Math.floor(s1)
      const r2 = s2 - Math.floor(s2)
      const r3 = s3 - Math.floor(s3)

      const angle = r1 * Math.PI * 2
      const radius = 1.9 + r2 * 0.62
      const yJitter = (r3 - 0.5) * 0.14
      dPos[i * 3] = Math.cos(angle) * radius
      dPos[i * 3 + 1] = yJitter
      dPos[i * 3 + 2] = Math.sin(angle) * radius

      const col = palette[i % palette.length]
      dCol[i * 3] = col.r
      dCol[i * 3 + 1] = col.g
      dCol[i * 3 + 2] = col.b
    }

    const sGeo = new THREE.BufferGeometry()
    sGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3))
    sGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3))

    const moteCount = 110
    const mPos = new Float32Array(moteCount * 3)
    const mCol = new Float32Array(moteCount * 3)
    for (let i = 0; i < moteCount; i++) {
      const s1 = Math.sin(i * 31.7 + 4.2) * 29432.11
      const s2 = Math.sin(i * 63.1 + 8.9) * 29432.11
      const s3 = Math.sin(i * 17.3 + 2.4) * 29432.11
      const r1 = s1 - Math.floor(s1)
      const r2 = s2 - Math.floor(s2)
      const r3 = s3 - Math.floor(s3)

      const theta = r1 * Math.PI * 2
      const phi = Math.acos(2 * r2 - 1)
      const radius = 1.76 + r3 * 0.44

      mPos[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
      mPos[i * 3 + 1] = radius * Math.cos(phi)
      mPos[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta)

      const col = palette[(i + 1) % palette.length]
      mCol[i * 3] = col.r
      mCol[i * 3 + 1] = col.g
      mCol[i * 3 + 2] = col.b
    }

    const mGeo = new THREE.BufferGeometry()
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3))
    mGeo.setAttribute('color', new THREE.BufferAttribute(mCol, 3))

    return { stardustGeo: sGeo, motesGeo: mGeo }
  }, [theme])

  useEffect(() => {
    return () => {
      stardustGeo.dispose()
      motesGeo.dispose()
    }
  }, [stardustGeo, motesGeo])

  const zonePins = useMemo(
    () =>
      ZONES.map((z) => ({
        id: z.id,
        color: z.color,
        pos: new THREE.Vector3(...z.dir).multiplyScalar(1.74).toArray() as [number, number, number],
      })),
    []
  )

  // Ensure tree-shake safety on shared math import
  void CONTINENT_DEFS

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = clock.getElapsedTime()
    if (planetRef.current && !reducedMotion) {
      planetRef.current.rotation.y += dt * 0.22
      planetRef.current.rotation.x = THREE.MathUtils.lerp(
        planetRef.current.rotation.x,
        0.28 - pointerRef.current.y * 0.24,
        dt * 3.5
      )
      planetRef.current.rotation.z = THREE.MathUtils.lerp(
        planetRef.current.rotation.z,
        pointerRef.current.x * 0.14,
        dt * 3.5
      )
    }
    if (orbitRing1.current && !reducedMotion) {
      orbitRing1.current.rotation.z = t * 0.26
    }
    if (orbitRing2.current && !reducedMotion) {
      orbitRing2.current.rotation.y = -t * 0.2
    }
    if (stardustRef.current && !reducedMotion) {
      stardustRef.current.rotation.y = t * 0.24
      stardustRef.current.rotation.z = 0.28 + Math.sin(t * 0.45) * 0.05
    }
    if (motesRef.current && !reducedMotion) {
      motesRef.current.rotation.y = -t * 0.14
      motesRef.current.rotation.x = Math.cos(t * 0.3) * 0.08
    }
  })

  const ringOpacity = theme === 'light' ? 0.5 : 0.42
  const atmoColor = theme === 'light' ? '#1D4ED8' : '#2563EB'
  const particleBlending = theme === 'light' ? THREE.NormalBlending : THREE.AdditiveBlending

  return (
    <>
      <ambientLight intensity={theme === 'light' ? 0.95 : 0.6} />
      <directionalLight position={[5, 7, 5]} intensity={2.2} color="#fff2d6" />
      <pointLight position={[-5, -2, 3]} intensity={1.1} color="#38bdf8" />

      <group ref={planetRef} rotation={[0.32, -0.5, 0]}>
        {/* Sculpted Green Continents & Sand Coastlines */}
        <mesh geometry={terrainGeo}>
          <meshStandardMaterial vertexColors roughness={0.78} metalness={0.05} />
        </mesh>

        {/* Translucent Ocean Shell */}
        <mesh>
          <sphereGeometry args={[1.655, 36, 24]} />
          <meshStandardMaterial
            color="#14b8a6"
            roughness={0.22}
            metalness={0.18}
            transparent
            opacity={0.78}
          />
        </mesh>

        {/* Subtle Atmospheric Limb Ring */}
        <mesh>
          <sphereGeometry args={[1.76, 32, 22]} />
          <meshBasicMaterial color={atmoColor} transparent opacity={0.12} side={THREE.BackSide} />
        </mesh>

        {/* Zone Marker Pins */}
        {zonePins.map((pin) => (
          <mesh key={pin.id} position={pin.pos}>
            <sphereGeometry args={[0.065, 10, 10]} />
            <meshStandardMaterial color={pin.color} emissive={pin.color} emissiveIntensity={1.4} />
          </mesh>
        ))}

        {/* Orbiting Puffy Low-Poly Clouds */}
        {clouds.map((cPos, idx) => (
          <mesh key={`hc-${idx}`} position={cPos} scale={0.2}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#ffffff" roughness={0.92} />
          </mesh>
        ))}

        {/* Dual Orbital Calibration Rings */}
        <mesh ref={orbitRing1} rotation={[1.15, 0.25, 0]}>
          <torusGeometry args={[1.98, 0.015, 8, 84]} />
          <meshStandardMaterial color="#2563EB" metalness={0.75} roughness={0.25} transparent opacity={ringOpacity} />
        </mesh>
        <mesh ref={orbitRing2} rotation={[-0.65, 0.5, 0.4]}>
          <torusGeometry args={[2.14, 0.012, 8, 92]} />
          <meshStandardMaterial color="#10B981" metalness={0.75} roughness={0.25} transparent opacity={ringOpacity * 0.85} />
        </mesh>

        {/* Orbital Stardust Halo */}
        <points ref={stardustRef} geometry={stardustGeo} rotation={[0.35, 0, 0.28]}>
          <pointsMaterial
            map={glowTexture}
            size={theme === 'light' ? 0.095 : 0.11}
            vertexColors
            transparent
            opacity={theme === 'light' ? 0.78 : 0.92}
            depthWrite={false}
            blending={particleBlending}
            sizeAttenuation
          />
        </points>

        {/* Atmospheric Surface Motes */}
        <points ref={motesRef} geometry={motesGeo}>
          <pointsMaterial
            map={glowTexture}
            size={theme === 'light' ? 0.08 : 0.095}
            vertexColors
            transparent
            opacity={theme === 'light' ? 0.64 : 0.82}
            depthWrite={false}
            blending={particleBlending}
            sizeAttenuation
          />
        </points>
      </group>
    </>
  )
}

export function HtmlLandingCanvas({
  reducedMotion,
  theme = 'light',
}: {
  reducedMotion: boolean
  theme?: 'light' | 'dark'
}) {
  return (
    <div aria-hidden="true" className="w-full h-full">
      <Canvas
        dpr={reducedMotion ? 1 : [1, 1.75]}
        gl={{
          antialias: true,
          alpha: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        frameloop={reducedMotion ? 'demand' : 'always'}
        camera={{ position: [0, 0.2, 6.8], fov: 40, near: 0.2, far: 40 }}
        className="w-full h-full"
      >
        <MiniPlanetOrb reducedMotion={reducedMotion} theme={theme} />
      </Canvas>
    </div>
  )
}
