import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

function BridgeLightBeam({
  start,
  end,
  color,
  phase,
}: {
  start: [number, number, number]
  end: [number, number, number]
  color: string
  phase: number
}) {
  const pulseRef = useRef<THREE.Mesh>(null)

  const { tubeGeo, curve } = useMemo(() => {
    const a = new THREE.Vector3(...start)
    const b = new THREE.Vector3(...end)
    const mid = a.clone().add(b).multiplyScalar(0.5)
    mid.y += 0.55
    const cat = new THREE.QuadraticBezierCurve3(a, mid, b)
    const geo = new THREE.TubeGeometry(cat, 24, 0.025, 6, false)
    return { tubeGeo: geo, curve: cat }
  }, [start, end])

  useFrame(({ clock }) => {
    if (!pulseRef.current) return
    const u = (clock.getElapsedTime() * 0.24 + phase) % 1
    const pt = curve.getPointAt(u)
    pulseRef.current.position.copy(pt)
  })

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.65}
          transparent
          opacity={0.72}
          roughness={0.3}
          metalness={0.5}
        />
      </mesh>
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.075, 10, 10]} />
        <meshStandardMaterial color="#fffbeb" emissive={color} emissiveIntensity={2.0} />
      </mesh>
    </group>
  )
}

function MiniatureIsland({
  position,
  radius,
  accentColor,
  bobPhase,
  reducedMotion,
  kind,
}: {
  position: [number, number, number]
  radius: number
  accentColor: string
  bobPhase: number
  reducedMotion: boolean
  kind: 'mainland' | 'atelier' | 'ads' | 'ailab'
}) {
  const islandRef = useRef<THREE.Group>(null)
  const beaconRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }, delta) => {
    if (reducedMotion) return
    const t = clock.getElapsedTime()
    if (islandRef.current) {
      islandRef.current.position.y = position[1] + Math.sin(t * 0.85 + bobPhase) * 0.11
    }
    if (beaconRef.current) {
      beaconRef.current.rotation.y += Math.min(delta, 0.05) * 0.9
    }
  })

  return (
    <group ref={islandRef} position={position}>
      {/* Emerald Turf Top Slab */}
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <cylinderGeometry args={[radius, radius * 0.92, 0.22, 6]} />
        <meshStandardMaterial color="#1f4d3a" roughness={0.72} metalness={0.12} />
      </mesh>

      {/* Sandstone Cliff Skirt */}
      <mesh position={[0, -0.14, 0]}>
        <cylinderGeometry args={[radius * 0.92, radius * 0.42, 0.34, 6]} />
        <meshStandardMaterial color="#574232" roughness={0.84} metalness={0.18} />
      </mesh>

      {/* Obsidian Underside Core */}
      <mesh position={[0, -0.38, 0]}>
        <coneGeometry args={[radius * 0.42, 0.32, 6]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.6} />
      </mesh>

      {/* Lagoon Halo Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <ringGeometry args={[radius * 1.06, radius * 1.18, 32]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.34} side={THREE.DoubleSide} />
      </mesh>

      {/* Landmark Geometry per Island */}
      {kind === 'mainland' && (
        <group position={[0, 0.35, 0]}>
          <mesh ref={beaconRef}>
            <octahedronGeometry args={[0.38, 0]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive="#d97706"
              emissiveIntensity={0.95}
              metalness={0.75}
              roughness={0.22}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.62, 0.025, 8, 36]} />
            <meshStandardMaterial color="#fde68a" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      )}

      {kind === 'atelier' && (
        <group position={[0, 0.28, 0]}>
          <mesh ref={beaconRef} rotation={[0.4, 0.4, 0]}>
            <torusKnotGeometry args={[0.24, 0.065, 48, 8]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.65} roughness={0.25} metalness={0.6} />
          </mesh>
        </group>
      )}

      {kind === 'ads' && (
        <group position={[0, 0.22, 0]} ref={beaconRef}>
          {[0.18, 0.32, 0.48].map((h, i) => (
            <mesh key={i} position={[(i - 1) * 0.22, h / 2, 0]}>
              <boxGeometry args={[0.14, h, 0.14]} />
              <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.55} roughness={0.3} />
            </mesh>
          ))}
        </group>
      )}

      {kind === 'ailab' && (
        <group position={[0, 0.32, 0]}>
          <mesh ref={beaconRef}>
            <icosahedronGeometry args={[0.32, 1]} />
            <meshStandardMaterial color={accentColor} wireframe />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.16, 0]} />
            <meshStandardMaterial color="#ddd6fe" emissive={accentColor} emissiveIntensity={1.5} />
          </mesh>
        </group>
      )}
    </group>
  )
}

function KineticArchipelagoSculpture({ reducedMotion }: { reducedMotion: boolean }) {
  const clusterRef = useRef<THREE.Group>(null)
  const astrolabeRing1 = useRef<THREE.Mesh>(null)
  const astrolabeRing2 = useRef<THREE.Mesh>(null)
  const gridRef = useRef<THREE.Mesh>(null)

  const pointerRef = useRef({ x: 0, y: 0 })
  const scrollRef = useRef(0)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2
      pointerRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2
    }
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      scrollRef.current = window.scrollY / maxScroll
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const { starPositions, baseGridY } = useMemo(() => {
    const stars = new Float32Array(380 * 3)
    let seed = 4201
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    for (let i = 0; i < 380; i++) {
      stars[i * 3] = (rand() - 0.5) * 28
      stars[i * 3 + 1] = (rand() - 0.5) * 18
      stars[i * 3 + 2] = -2 - rand() * 14
    }
    return { starPositions: stars, baseGridY: -3.1 }
  }, [])

  useFrame(({ clock, camera, size }, delta) => {
    if (reducedMotion) return
    const t = clock.getElapsedTime()
    const dt = Math.min(delta, 0.05)
    const scroll = scrollRef.current
    const isWide = size.width >= 960

    const targetClusterX = isWide ? 0.35 - scroll * 1.6 : 0 - scroll * 0.4
    const targetClusterY = 0.1 - scroll * 0.65
    if (clusterRef.current) {
      clusterRef.current.position.x = THREE.MathUtils.lerp(clusterRef.current.position.x, targetClusterX, dt * 3.5)
      clusterRef.current.position.y = THREE.MathUtils.lerp(clusterRef.current.position.y, targetClusterY, dt * 3.5)
      clusterRef.current.rotation.y = THREE.MathUtils.lerp(
        clusterRef.current.rotation.y,
        -0.38 + pointerRef.current.x * 0.25 + scroll * Math.PI * 0.9,
        dt * 3
      )
      clusterRef.current.rotation.x = THREE.MathUtils.lerp(
        clusterRef.current.rotation.x,
        0.24 - pointerRef.current.y * 0.14 + scroll * 0.18,
        dt * 3
      )
    }

    if (astrolabeRing1.current) {
      astrolabeRing1.current.rotation.z = t * 0.18
      astrolabeRing1.current.rotation.x = 1.2 + Math.sin(t * 0.3) * 0.12
    }
    if (astrolabeRing2.current) {
      astrolabeRing2.current.rotation.y = -t * 0.15
      astrolabeRing2.current.rotation.z = 0.65
    }

    if (gridRef.current) {
      gridRef.current.position.y = baseGridY + Math.sin(t * 0.6) * 0.06
    }

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointerRef.current.x * 0.48, dt * 2.8)
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.85 - pointerRef.current.y * 0.32, dt * 2.8)
    camera.lookAt(0, -0.1, 0)
  })

  return (
    <>
      <color attach="background" args={['#070b10']} />
      <fog attach="fog" args={['#070b10', 11, 28]} />

      <ambientLight intensity={0.48} />
      <directionalLight position={[6, 9, 6]} intensity={1.9} color="#fde68a" />
      <pointLight position={[-6, 1, 3]} intensity={1.3} color="#38bdf8" />
      <pointLight position={[5, 2, -2]} intensity={1.2} color="#fb7185" />
      <pointLight position={[0, -3, 2]} intensity={0.9} color="#0d9488" />

      {/* Playable Archipelago Miniature Diorama */}
      <group ref={clusterRef} position={[1.8, -0.35, -0.4]}>
        <MiniatureIsland position={[0, 0, 0]} radius={1.25} accentColor="#e7a95b" bobPhase={0} reducedMotion={reducedMotion} kind="mainland" />
        <MiniatureIsland position={[-2.9, 0.22, 0.3]} radius={0.85} accentColor="#fb7185" bobPhase={1.4} reducedMotion={reducedMotion} kind="atelier" />
        <MiniatureIsland position={[2.9, 0.14, 0.1]} radius={0.85} accentColor="#34d399" bobPhase={2.8} reducedMotion={reducedMotion} kind="ads" />
        <MiniatureIsland position={[0, 0.32, -2.9]} radius={0.9} accentColor="#a78bfa" bobPhase={4.2} reducedMotion={reducedMotion} kind="ailab" />

        {/* Luminous Suspension Bridges with Travelling Data Pulses */}
        <BridgeLightBeam start={[-1.15, 0.15, 0.1]} end={[-2.1, 0.35, 0.25]} color="#fb7185" phase={0.1} />
        <BridgeLightBeam start={[1.15, 0.15, 0.05]} end={[2.1, 0.26, 0.08]} color="#34d399" phase={0.45} />
        <BridgeLightBeam start={[0, 0.16, -1.15]} end={[0, 0.45, -2.05]} color="#a78bfa" phase={0.78} />

        {/* Outer Astrolabe Calibration Rings */}
        <mesh ref={astrolabeRing1}>
          <torusGeometry args={[3.9, 0.018, 10, 96]} />
          <meshStandardMaterial color="#e7a95b" metalness={0.85} roughness={0.22} transparent opacity={0.42} />
        </mesh>
        <mesh ref={astrolabeRing2}>
          <torusGeometry args={[4.45, 0.015, 10, 104]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.8} roughness={0.25} transparent opacity={0.26} />
        </mesh>
      </group>

      {/* Oceanic Contour Horizon Grid */}
      <mesh ref={gridRef} position={[0, baseGridY, -3]} rotation={[-Math.PI / 2 + 0.1, 0, 0]}>
        <planeGeometry args={[42, 42, 42, 42]} />
        <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.075} />
      </mesh>

      {/* Atmospheric Coastal Mist / Stars */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#fde68a" size={0.05} transparent opacity={0.5} sizeAttenuation />
      </points>
    </>
  )
}

export function HtmlLandingCanvas({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
      <Canvas
        dpr={reducedMotion ? 1 : [1, 1.5]}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        frameloop={reducedMotion ? 'demand' : 'always'}
        camera={{ position: [0, 1.35, 9.6], fov: 42, near: 0.2, far: 60 }}
        className="w-full h-full"
      >
        <KineticArchipelagoSculpture reducedMotion={reducedMotion} />
      </Canvas>
      {/* Contrast Scrim Keeping Left Editorial Typography Crisp Over 3D Diorama */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 72% 42%, rgba(7,11,16,0.12) 0%, rgba(7,11,16,0.72) 64%, rgba(7,11,16,0.94) 100%)',
        }}
      />
    </div>
  )
}
