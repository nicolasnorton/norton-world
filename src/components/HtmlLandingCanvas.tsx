import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

function KineticArchipelagoSculpture({ reducedMotion }: { reducedMotion: boolean }) {
  const clusterRef = useRef<THREE.Group>(null)
  const coreRef = useRef<THREE.Mesh>(null)
  const ring1Ref = useRef<THREE.Mesh>(null)
  const ring2Ref = useRef<THREE.Mesh>(null)
  const ring3Ref = useRef<THREE.Mesh>(null)
  const satellitesRef = useRef<THREE.Group>(null)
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
    const stars = new Float32Array(260 * 3)
    let seed = 4201
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    for (let i = 0; i < 260; i++) {
      stars[i * 3] = (rand() - 0.5) * 26
      stars[i * 3 + 1] = (rand() - 0.5) * 16
      stars[i * 3 + 2] = -2 - rand() * 14
    }
    return { starPositions: stars, baseGridY: -3.2 }
  }, [])

  const satelliteNodes = useMemo(
    () => [
      { radius: 2.35, speed: 0.7, phase: 0, color: '#e7a95b' },
      { radius: 2.95, speed: -0.5, phase: 1.6, color: '#38bdf8' },
      { radius: 3.55, speed: 0.38, phase: 3.1, color: '#fb7185' },
      { radius: 2.65, speed: -0.62, phase: 4.5, color: '#a78bfa' },
    ],
    []
  )

  useFrame(({ clock, camera, size }, delta) => {
    if (reducedMotion) return
    const t = clock.getElapsedTime()
    const dt = Math.min(delta, 0.05)
    const scroll = scrollRef.current
    const isWide = size.width >= 900

    // Scroll & parallax choreography
    const targetClusterX = isWide ? 2.5 - scroll * 3.8 : 0.4 - scroll * 0.8
    const targetClusterY = 0.25 - scroll * 0.6
    if (clusterRef.current) {
      clusterRef.current.position.x = THREE.MathUtils.lerp(clusterRef.current.position.x, targetClusterX, dt * 4)
      clusterRef.current.position.y = THREE.MathUtils.lerp(clusterRef.current.position.y, targetClusterY, dt * 4)
      clusterRef.current.rotation.y = THREE.MathUtils.lerp(
        clusterRef.current.rotation.y,
        pointerRef.current.x * 0.28 + scroll * Math.PI * 0.85,
        dt * 3.5
      )
      clusterRef.current.rotation.x = THREE.MathUtils.lerp(
        clusterRef.current.rotation.x,
        -pointerRef.current.y * 0.18 + 0.14,
        dt * 3.5
      )
    }

    if (coreRef.current) {
      coreRef.current.rotation.y += dt * 0.55
      coreRef.current.rotation.z += dt * 0.25
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.x = 0.65 + t * 0.32
      ring1Ref.current.rotation.y = t * 0.22
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y = -t * 0.28
      ring2Ref.current.rotation.z = 0.95 + t * 0.18
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.x = -0.45 + Math.sin(t * 0.4) * 0.22
      ring3Ref.current.rotation.y = t * 0.16
    }

    if (satellitesRef.current) {
      satellitesRef.current.children.forEach((child, idx) => {
        const node = satelliteNodes[idx]
        if (!node) return
        const a = t * node.speed + node.phase
        child.position.set(
          Math.cos(a) * node.radius,
          Math.sin(a * 1.3) * 0.85,
          Math.sin(a) * node.radius
        )
      })
    }

    if (gridRef.current) {
      gridRef.current.position.y = baseGridY + Math.sin(t * 0.7) * 0.08
      gridRef.current.rotation.z = Math.sin(t * 0.18) * 0.06
    }

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointerRef.current.x * 0.45, dt * 3)
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.7 - pointerRef.current.y * 0.35, dt * 3)
    camera.lookAt(0, 0, 0)
  })

  return (
    <>
      <color attach="background" args={['#080d12']} />
      <fog attach="fog" args={['#080d12', 10, 26]} />

      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 8, 5]} intensity={1.8} color="#fde68a" />
      <pointLight position={[-5, -2, 3]} intensity={1.4} color="#38bdf8" />
      <pointLight position={[4, 3, 4]} intensity={1.2} color="#f59e0b" />

      {/* Gyroscopic Archipelago Centerpiece */}
      <group ref={clusterRef} position={[2.2, 0.25, -0.5]}>
        {/* Faceted Emissive Core */}
        <mesh ref={coreRef}>
          <icosahedronGeometry args={[0.92, 0]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#d97706"
            emissiveIntensity={0.85}
            roughness={0.22}
            metalness={0.75}
          />
        </mesh>

        {/* Outer Obsidian Cage */}
        <mesh scale={1.38}>
          <icosahedronGeometry args={[0.95, 1]} />
          <meshStandardMaterial color="#e7a95b" wireframe transparent opacity={0.38} />
        </mesh>

        {/* 3 Brushed Gold & Titanium Orbital Rings */}
        <mesh ref={ring1Ref}>
          <torusGeometry args={[2.15, 0.028, 12, 72]} />
          <meshStandardMaterial color="#e7a95b" metalness={0.82} roughness={0.22} />
        </mesh>
        <mesh ref={ring2Ref}>
          <torusGeometry args={[2.75, 0.024, 12, 80]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.78} roughness={0.25} />
        </mesh>
        <mesh ref={ring3Ref}>
          <torusGeometry args={[3.38, 0.02, 12, 90]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.2} transparent opacity={0.72} />
        </mesh>

        {/* 4 Archipelago Satellite Nodes */}
        <group ref={satellitesRef}>
          {satelliteNodes.map((n, idx) => (
            <mesh key={`sat-${idx}`}>
              <octahedronGeometry args={[0.16, 0]} />
              <meshStandardMaterial
                color={n.color}
                emissive={n.color}
                emissiveIntensity={1.35}
                roughness={0.25}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* Architectural Wireframe Horizon Grid */}
      <mesh ref={gridRef} position={[0, baseGridY, -3.5]} rotation={[-Math.PI / 2 + 0.14, 0, 0]}>
        <planeGeometry args={[34, 34, 38, 38]} />
        <meshBasicMaterial color="#e7a95b" wireframe transparent opacity={0.11} />
      </mesh>

      {/* Atmospheric Floating Gold Dust */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#fde68a" size={0.055} transparent opacity={0.55} sizeAttenuation />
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
        camera={{ position: [0, 0.7, 9.2], fov: 42, near: 0.2, far: 60 }}
        className="w-full h-full"
      >
        <KineticArchipelagoSculpture reducedMotion={reducedMotion} />
      </Canvas>
      {/* Subtle Vignette for Crisp Typography Contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 70% 35%, rgba(8,13,18,0.18) 0%, rgba(8,13,18,0.68) 65%, rgba(8,13,18,0.92) 100%)',
        }}
      />
    </div>
  )
}
