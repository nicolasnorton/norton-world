import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ZONES } from '../data/worldData'
import { CONTINENT_DEFS, continentSignedAngle } from '../world/planetMath'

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
  })

  const ringOpacity = theme === 'light' ? 0.5 : 0.36
  const atmoColor = theme === 'light' ? '#38bdf8' : '#fbbf24'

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
          <meshStandardMaterial color="#e7a95b" metalness={0.75} roughness={0.25} transparent opacity={ringOpacity} />
        </mesh>
        <mesh ref={orbitRing2} rotation={[-0.65, 0.5, 0.4]}>
          <torusGeometry args={[2.14, 0.012, 8, 92]} />
          <meshStandardMaterial color="#0d9488" metalness={0.75} roughness={0.25} transparent opacity={ringOpacity * 0.85} />
        </mesh>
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
