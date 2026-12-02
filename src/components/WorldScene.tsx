import { Html, Sparkles } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { CuboidCollider, Physics, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import * as THREE from 'three'
import { ALLOWED_PROJECTS, ZONES } from '../data/worldData'
import { submitWorldContact } from '../lib/worldContactApi'

export interface TouchVector {
  x: number
  y: number
}

interface WorldSceneProps {
  teleportTarget: [number, number, number] | null
  onTeleportComplete: () => void
  lowPower: boolean
  paused: boolean
  touchInputRef: React.MutableRefObject<TouchVector>
  onOpenHtmlFallback: () => void
}

function PlayerRover({
  teleportTarget,
  onTeleportComplete,
  paused,
  touchInputRef,
}: {
  teleportTarget: [number, number, number] | null
  onTeleportComplete: () => void
  paused: boolean
  touchInputRef: React.MutableRefObject<TouchVector>
}) {
  const bodyRef = useRef<RapierRigidBody>(null)
  const chassisRef = useRef<THREE.Group>(null)
  const wheelRefs = useRef<(THREE.Mesh | null)[]>([])
  const keys = useRef<Record<string, boolean>>({})
  const camOffset = useRef(new THREE.Vector3(0, 8.2, 12.6))
  const yawRef = useRef(Math.PI)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keys.current[e.code] = true
    }
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  useEffect(() => {
    if (!teleportTarget || !bodyRef.current) return
    bodyRef.current.setTranslation(
      { x: teleportTarget[0], y: 1.2, z: teleportTarget[2] + 3.5 },
      true
    )
    bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true)
    onTeleportComplete()
  }, [teleportTarget, onTeleportComplete])

  useFrame((state, delta) => {
    const body = bodyRef.current
    if (!body) return

    let speedMag = 0
    if (!paused) {
      let mx = touchInputRef.current.x
      let mz = touchInputRef.current.y

      if (keys.current['KeyW'] || keys.current['ArrowUp']) mz -= 1
      if (keys.current['KeyS'] || keys.current['ArrowDown']) mz += 1
      if (keys.current['KeyA'] || keys.current['ArrowLeft']) mx -= 1
      if (keys.current['KeyD'] || keys.current['ArrowRight']) mx += 1

      const len = Math.hypot(mx, mz)
      const speed = 11.2
      if (len > 0.05) {
        const nx = mx / Math.max(1, len)
        const nz = mz / Math.max(1, len)
        const vx = nx * speed
        const vz = nz * speed
        const cur = body.linvel()
        body.setLinvel({ x: vx, y: cur.y, z: vz }, true)
        speedMag = speed

        // Smoothly steer rover toward velocity heading
        const targetYaw = Math.atan2(nx, nz)
        let diff = targetYaw - yawRef.current
        while (diff > Math.PI) diff -= Math.PI * 2
        while (diff < -Math.PI) diff += Math.PI * 2
        yawRef.current += diff * Math.min(1, delta * 9)
      } else {
        const cur = body.linvel()
        body.setLinvel({ x: cur.x * 0.84, y: cur.y, z: cur.z * 0.84 }, true)
        speedMag = Math.hypot(cur.x, cur.z)
      }
    }

    if (chassisRef.current) {
      chassisRef.current.rotation.y = yawRef.current
      chassisRef.current.rotation.z = THREE.MathUtils.lerp(
        chassisRef.current.rotation.z,
        0,
        Math.min(1, delta * 8)
      )
    }

    for (const w of wheelRefs.current) {
      if (w) {
        w.rotation.x += speedMag * delta * 0.9
      }
    }

    const pos = body.translation()
    const desiredCam = new THREE.Vector3(
      pos.x + camOffset.current.x,
      pos.y + camOffset.current.y,
      pos.z + camOffset.current.z
    )
    state.camera.position.lerp(desiredCam, Math.min(1, delta * 4.5))
    state.camera.lookAt(pos.x, pos.y + 0.65, pos.z)
  })

  return (
    <RigidBody
      ref={bodyRef}
      position={[0, 1.2, 4]}
      colliders="cuboid"
      mass={1}
      linearDamping={0.5}
      enabledRotations={[false, false, false]}
    >
      <group ref={chassisRef}>
        {/* Lower Skid Plate */}
        <mesh castShadow position={[0, 0.28, 0]}>
          <boxGeometry args={[1.45, 0.2, 2.25]} />
          <meshStandardMaterial color="#18222a" roughness={0.65} metalness={0.35} />
        </mesh>
        {/* Warm Amber Workshop Body */}
        <mesh castShadow position={[0, 0.56, 0]}>
          <boxGeometry args={[1.55, 0.48, 2.15]} />
          <meshStandardMaterial color="#e7a95b" roughness={0.32} metalness={0.18} />
        </mesh>
        {/* Cabin */}
        <mesh castShadow position={[0, 0.98, -0.15]}>
          <boxGeometry args={[1.18, 0.44, 1.15]} />
          <meshStandardMaterial color="#1b2631" roughness={0.28} metalness={0.3} />
        </mesh>
        {/* Amber Headlights (+Z forward in local rover space) */}
        {[-0.45, 0.45].map((hx, idx) => (
          <mesh key={idx} position={[hx, 0.56, 1.1]}>
            <boxGeometry args={[0.26, 0.14, 0.06]} />
            <meshStandardMaterial color="#fff3d6" emissive="#f59e0b" emissiveIntensity={1.6} />
          </mesh>
        ))}
        {/* Rear Crimson Taillight Strip */}
        <mesh position={[0, 0.58, -1.1]}>
          <boxGeometry args={[1.05, 0.1, 0.05]} />
          <meshStandardMaterial color="#ff5c58" emissive="#ff3b30" emissiveIntensity={1.2} />
        </mesh>
        {/* Articulated Wheels */}
        {[
          [-0.86, 0.28, 0.72],
          [0.86, 0.28, 0.72],
          [-0.86, 0.28, -0.72],
          [0.86, 0.28, -0.72],
        ].map((p, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              wheelRefs.current[idx] = el
            }}
            position={p as [number, number, number]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.3, 0.3, 0.24, 16]} />
            <meshStandardMaterial color="#0b1116" roughness={0.85} />
          </mesh>
        ))}
      </group>
    </RigidBody>
  )
}

function ShimmeringWater({ lowPower }: { lowPower: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (lowPower || !meshRef.current) return
    meshRef.current.position.y = -0.82 + Math.sin(clock.getElapsedTime() * 0.85) * 0.05
  })

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.82, 0]} receiveShadow>
      <planeGeometry args={[260, 260]} />
      <meshStandardMaterial color="#091f2c" roughness={0.22} metalness={0.35} />
    </mesh>
  )
}

function RotatingZoneTotem({ color, position }: { color: string; position: [number, number, number] }) {
  const totemRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }, delta) => {
    if (!totemRef.current) return
    totemRef.current.rotation.y += delta * 0.75
    totemRef.current.position.y = 2.6 + Math.sin(clock.getElapsedTime() * 1.6 + position[0]) * 0.14
  })

  return (
    <group position={position}>
      {/* Glowing Beacon Ring */}
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[3.3, 3.6, 0.14, 28]} />
        <meshStandardMaterial color={color} opacity={0.26} transparent roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.1, 3.35, 32]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.85} />
      </mesh>
      {/* Stone Plinth */}
      <mesh position={[0, 0.8, -2.6]} castShadow>
        <boxGeometry args={[0.7, 1.6, 0.7]} />
        <meshStandardMaterial color="#18222a" roughness={0.6} />
      </mesh>
      {/* Floating Geometric Totem */}
      <mesh ref={totemRef} position={[0, 2.6, -2.6]} castShadow>
        <octahedronGeometry args={[0.52, 0]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.75} roughness={0.25} />
      </mesh>
    </group>
  )
}

function IslandScenery() {
  const trees = useMemo(
    () => [
      [-31, -28],
      [-28, -31],
      [-32, -8],
      [-31, 18],
      [-28, 29],
      [29, -29],
      [32, -16],
      [31, 16],
      [28, 28],
      [-8, -31],
      [10, -31],
      [22, -26],
      [-22, 29],
      [18, 30],
    ],
    []
  )

  const boulders = useMemo(
    () => [
      [-34, -22, 1.3],
      [34, -20, 1.5],
      [34, 18, 1.2],
      [-34, 22, 1.4],
      [-10, 34, 1.1],
      [12, 34, 1.3],
    ],
    []
  )

  return (
    <group>
      {/* Beveled Outer Island Stone Shelf */}
      <mesh receiveShadow position={[0, -0.58, 0]}>
        <boxGeometry args={[74.8, 0.85, 74.8]} />
        <meshStandardMaterial color="#34403a" roughness={0.95} />
      </mesh>

      {/* Warm Central Courtyard Medallion */}
      <mesh receiveShadow position={[0, 0.02, 0]}>
        <cylinderGeometry args={[6.4, 6.8, 0.06, 36]} />
        <meshStandardMaterial color="#3d4c45" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[6.0, 6.25, 40]} />
        <meshStandardMaterial color="#e7a95b" emissive="#e7a95b" emissiveIntensity={0.55} />
      </mesh>

      {/* Radial Stone Walkways from Courtyard toward Zones */}
      {ZONES.filter((z) => z.id !== 'courtyard').map((z) => {
        const dx = z.position[0]
        const dz = z.position[2]
        const dist = Math.hypot(dx, dz)
        const angle = Math.atan2(dx, dz)
        return (
          <mesh
            key={`path-${z.id}`}
            position={[dx * 0.5, 0.015, dz * 0.5]}
            rotation={[0, angle, 0]}
            receiveShadow
          >
            <boxGeometry args={[1.6, 0.03, Math.max(2, dist - 5)]} />
            <meshStandardMaterial color="#3d4c45" roughness={0.9} />
          </mesh>
        )
      })}

      {/* Stylized Cypress / Pine Trees */}
      {trees.map(([tx, tz], idx) => (
        <group key={`tree-${idx}`} position={[tx, 0, tz]}>
          <mesh castShadow position={[0, 0.65, 0]}>
            <cylinderGeometry args={[0.18, 0.26, 1.3, 8]} />
            <meshStandardMaterial color="#4a3728" roughness={0.9} />
          </mesh>
          <mesh castShadow position={[0, 2.0, 0]}>
            <coneGeometry args={[1.15, 2.4, 7]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#1e3f2d' : '#254a35'} roughness={0.85} />
          </mesh>
          <mesh castShadow position={[0, 3.1, 0]}>
            <coneGeometry args={[0.8, 1.8, 7]} />
            <meshStandardMaterial color="#2a553d" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Shoreline Granite Boulders */}
      {boulders.map(([bx, bz, s], idx) => (
        <mesh key={`rock-${idx}`} position={[bx, 0.4 * s, bz]} scale={[s, s * 0.72, s]} castShadow receiveShadow>
          <dodecahedronGeometry args={[1.1, 0]} />
          <meshStandardMaterial color="#3c4648" roughness={0.95} />
        </mesh>
      ))}
    </group>
  )
}

function ContactDockCard() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [need, setNeed] = useState('CRM & Lead Gen')
  const [sentId, setSentId] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || !email.trim()) return
    const res = await submitWorldContact({
      name: name.trim(),
      email: email.trim(),
      company: '3D World Visitor',
      need,
      source: 'norton_world',
    })
    if (res.ok) setSentId(res.ghl_contact_id ?? 'sent')
  }

  return (
    <div className="w-68 rounded-2xl world-glass p-4 text-white">
      <div className="text-[10px] uppercase tracking-[0.16em] text-[#e7a95b] font-semibold">
        Contact Dock • $50/hr
      </div>
      {sentId ? (
        <div className="mt-2 text-xs text-emerald-300">
          Sent! ID: <span className="font-mono">{sentId}</span>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-2.5 space-y-2">
          <input
            type="text"
            autoComplete="name"
            required
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg px-2.5 py-1.5 text-xs bg-black/60 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b] focus-visible:outline-offset-2 focus:border-[#e7a95b]"
          />
          <input
            type="email"
            autoComplete="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg px-2.5 py-1.5 text-xs bg-black/60 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b] focus-visible:outline-offset-2 focus:border-[#e7a95b]"
          />
          <input
            type="text"
            value={need}
            onChange={(e) => setNeed(e.target.value)}
            className="w-full rounded-lg px-2.5 py-1.5 text-xs bg-black/60 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b] focus-visible:outline-offset-2 focus:border-[#e7a95b]"
          />
          <button
            type="submit"
            className="w-full py-1.5 rounded-lg bg-[#e7a95b] text-[#0e1418] font-semibold text-xs cursor-pointer hover:brightness-105"
          >
            Send to GHL
          </button>
        </form>
      )}
    </div>
  )
}

export function WorldScene({
  teleportTarget,
  onTeleportComplete,
  lowPower,
  paused,
  touchInputRef,
  onOpenHtmlFallback,
}: WorldSceneProps) {
  return (
    <Canvas
      shadows={!lowPower}
      dpr={lowPower ? 1 : [1, 1.5]}
      camera={{ position: [0, 8.5, 16], fov: 48 }}
      className="w-full h-full"
    >
      <color attach="background" args={['#0c161d']} />
      <fog attach="fog" args={['#0c161d', 38, 108]} />
      <hemisphereLight args={['#c5ddef', '#283b32', 0.85]} />
      <directionalLight
        position={[22, 32, 18]}
        intensity={1.55}
        color="#fff0d4"
        castShadow={!lowPower}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
      />
      <pointLight position={[0, 4.5, 0]} intensity={1.2} distance={18} color="#e7a95b" />

      {!lowPower && (
        <Sparkles count={70} scale={[68, 12, 68]} size={1.6} speed={0.25} opacity={0.45} color="#f5d096" />
      )}

      <Physics gravity={[0, -20, 0]}>
        {/* Central Authored Island Collision Floor */}
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[36, 0.5, 36]} position={[0, -0.5, 0]} />
          <mesh receiveShadow position={[0, -0.5, 0]}>
            <boxGeometry args={[72, 1, 72]} />
            <meshStandardMaterial color="#2b3d35" roughness={0.92} />
          </mesh>
        </RigidBody>

        <ShimmeringWater lowPower={lowPower} />

        <PlayerRover
          teleportTarget={teleportTarget}
          onTeleportComplete={onTeleportComplete}
          paused={paused}
          touchInputRef={touchInputRef}
        />
      </Physics>

      <IslandScenery />

      {/* Courtyard Welcome & Skip-to-Work HTML Board */}
      <group position={[0, 1.9, -4.5]}>
        <mesh castShadow>
          <boxGeometry args={[5.6, 2.6, 0.3]} />
          <meshStandardMaterial color="#141e25" roughness={0.5} />
        </mesh>
        <Html position={[0, 0, 0.25]} transform distanceFactor={11} zIndexRange={[10, 0]}>
          <div className="w-68 rounded-2xl world-glass p-4 text-center text-white">
            <div className="text-[10px] uppercase tracking-[0.18em] text-[#e7a95b] font-medium">
              Ecuador → US SMBs • $50/hr
            </div>
            <div className="mt-1 font-bold text-base">Nicolás Norton</div>
            <p className="mt-1 text-[11px] text-slate-300 leading-snug">
              Drive with WASD or click a Zone pill below. Want the plain page?
            </p>
            <button
              type="button"
              onClick={onOpenHtmlFallback}
              className="mt-2.5 px-3.5 py-1.5 rounded-full bg-[#e7a95b] text-[#0e1418] font-semibold text-[11px] cursor-pointer hover:brightness-105"
            >
              Skip to Work (HTML)
            </button>
          </div>
        </Html>
      </group>

      {/* Zone Landmarks */}
      {ZONES.map((zone) => (
        <RotatingZoneTotem key={zone.id} color={zone.color} position={zone.position} />
      ))}

      {/* Allowed Project Pavilions with drei Html Cards */}
      {ALLOWED_PROJECTS.map((proj) => (
        <group key={proj.id} position={proj.position}>
          <mesh castShadow position={[0, -0.95, 0]}>
            <boxGeometry args={[2.8, 1.8, 0.38]} />
            <meshStandardMaterial color={proj.isDemo ? '#b45309' : '#1e293b'} roughness={0.55} />
          </mesh>
          <Html position={[0, 0.55, 0]} transform distanceFactor={12} zIndexRange={[10, 0]}>
            <div className="w-58 rounded-2xl world-glass p-3.5 text-white">
              <span
                className={`inline-block text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  proj.isDemo ? 'bg-amber-500/25 text-amber-300 border border-amber-400/30' : 'bg-white/10 text-slate-200'
                }`}
              >
                {proj.isDemo ? 'Fictional Demo' : 'Real Project'}
              </span>
              <div className="mt-1.5 font-semibold text-xs">{proj.name}</div>
              <p className="mt-1 text-[10.5px] text-slate-300 leading-snug">{proj.description}</p>
              {proj.external && (
                <a
                  href={proj.href}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-[10px] font-medium text-[#e7a95b] hover:underline"
                >
                  Open Live Demo ↗
                </a>
              )}
            </div>
          </Html>
        </group>
      ))}

      {/* Contact Dock */}
      <group position={[0, 1.75, 24]}>
        <Html transform distanceFactor={12} zIndexRange={[10, 0]}>
          <ContactDockCard />
        </Html>
      </group>
    </Canvas>
  )
}
