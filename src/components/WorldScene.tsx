import { Html } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { CuboidCollider, Physics, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useEffect, useRef, useState, type FormEvent } from 'react'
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
  const keys = useRef<Record<string, boolean>>({})
  const camOffset = useRef(new THREE.Vector3(0, 7.5, 11.5))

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
      { x: teleportTarget[0], y: 1.2, z: teleportTarget[2] + 3 },
      true
    )
    bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true)
    onTeleportComplete()
  }, [teleportTarget, onTeleportComplete])

  useFrame((state, delta) => {
    const body = bodyRef.current
    if (!body) return

    if (!paused) {
      let mx = touchInputRef.current.x
      let mz = touchInputRef.current.y

      if (keys.current['KeyW'] || keys.current['ArrowUp']) mz -= 1
      if (keys.current['KeyS'] || keys.current['ArrowDown']) mz += 1
      if (keys.current['KeyA'] || keys.current['ArrowLeft']) mx -= 1
      if (keys.current['KeyD'] || keys.current['ArrowRight']) mx += 1

      const len = Math.hypot(mx, mz)
      const speed = 10
      if (len > 0.05) {
        const vx = (mx / Math.max(1, len)) * speed
        const vz = (mz / Math.max(1, len)) * speed
        const cur = body.linvel()
        body.setLinvel({ x: vx, y: cur.y, z: vz }, true)
      } else {
        const cur = body.linvel()
        body.setLinvel({ x: cur.x * 0.85, y: cur.y, z: cur.z * 0.85 }, true)
      }
    }

    const pos = body.translation()
    const desiredCam = new THREE.Vector3(
      pos.x + camOffset.current.x,
      pos.y + camOffset.current.y,
      pos.z + camOffset.current.z
    )
    state.camera.position.lerp(desiredCam, Math.min(1, delta * 5))
    state.camera.lookAt(pos.x, pos.y + 0.6, pos.z)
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
      <group>
        {/* Stylized Workshop Rover */}
        <mesh castShadow position={[0, 0.45, 0]}>
          <boxGeometry args={[1.5, 0.65, 2.2]} />
          <meshStandardMaterial color="#e7a95b" roughness={0.35} />
        </mesh>
        <mesh castShadow position={[0, 0.92, -0.15]}>
          <boxGeometry args={[1.15, 0.45, 1.1]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>
        {[
          [-0.8, 0.25, 0.75],
          [0.8, 0.25, 0.75],
          [-0.8, 0.25, -0.75],
          [0.8, 0.25, -0.75],
        ].map((p, idx) => (
          <mesh key={idx} position={p as [number, number, number]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.28, 0.28, 0.22, 14]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        ))}
      </group>
    </RigidBody>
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
    <div className="w-64 rounded-xl bg-[#0e1418]/92 border border-[#e7a95b]/50 p-3.5 text-white shadow-2xl backdrop-blur-md">
      <div className="text-[10px] uppercase tracking-wider text-[#e7a95b] font-semibold">
        Contact Dock • $50/hr
      </div>
      {sentId ? (
        <div className="mt-2 text-xs text-emerald-300">
          Sent! ID: <span className="font-mono">{sentId}</span>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-2 space-y-2">
          <input
            type="text"
            required
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg px-2.5 py-1.5 text-xs bg-black/60 border border-white/15 text-white"
          />
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg px-2.5 py-1.5 text-xs bg-black/60 border border-white/15 text-white"
          />
          <input
            type="text"
            value={need}
            onChange={(e) => setNeed(e.target.value)}
            className="w-full rounded-lg px-2.5 py-1.5 text-xs bg-black/60 border border-white/15 text-white"
          />
          <button
            type="submit"
            className="w-full py-1.5 rounded-lg bg-[#e7a95b] text-[#0e1418] font-semibold text-xs cursor-pointer"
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
      camera={{ position: [0, 8, 15], fov: 50 }}
      className="w-full h-full"
    >
      <color attach="background" args={['#101a21']} />
      <fog attach="fog" args={['#101a21', 35, 95]} />
      <ambientLight intensity={0.75} />
      <directionalLight
        position={[18, 28, 16]}
        intensity={1.4}
        castShadow={!lowPower}
        shadow-mapSize={[1024, 1024]}
      />

      <Physics gravity={[0, -20, 0]}>
        {/* Central Authored Island Collision Floor */}
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[36, 0.5, 36]} position={[0, -0.5, 0]} />
          <mesh receiveShadow position={[0, -0.5, 0]}>
            <boxGeometry args={[72, 1, 72]} />
            <meshStandardMaterial color="#1f2d28" roughness={0.9} />
          </mesh>
        </RigidBody>

        {/* Coastal water plane */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.8, 0]}>
          <planeGeometry args={[220, 220]} />
          <meshStandardMaterial color="#0b2230" roughness={0.25} />
        </mesh>

        {/* Player Rover */}
        <PlayerRover
          teleportTarget={teleportTarget}
          onTeleportComplete={onTeleportComplete}
          paused={paused}
          touchInputRef={touchInputRef}
        />
      </Physics>

      {/* Courtyard Skip-to-Work HTML Board */}
      <group position={[0, 1.8, -4]}>
        <mesh castShadow>
          <boxGeometry args={[5.2, 2.4, 0.3]} />
          <meshStandardMaterial color="#18222a" />
        </mesh>
        <Html position={[0, 0, 0.25]} transform distanceFactor={11}>
          <div className="w-64 rounded-xl bg-[#0e1418]/92 border border-[#e7a95b]/50 p-3.5 text-center text-white shadow-xl">
            <div className="text-[10px] uppercase tracking-wider text-[#e7a95b]">
              Ecuador → US SMBs
            </div>
            <div className="mt-1 font-bold text-sm">Nicolás Norton</div>
            <p className="mt-1 text-[11px] text-slate-300">
              Drive with WASD or jump via Map. In a hurry?
            </p>
            <button
              type="button"
              onClick={onOpenHtmlFallback}
              className="mt-2 px-3 py-1 rounded-full bg-[#e7a95b] text-[#0e1418] font-semibold text-[11px] cursor-pointer"
            >
              Skip to Work (HTML)
            </button>
          </div>
        </Html>
      </group>

      {/* Zone Landmarks */}
      {ZONES.map((zone) => (
        <group key={zone.id} position={zone.position}>
          <mesh position={[0, 0.08, 0]} receiveShadow>
            <cylinderGeometry args={[3.2, 3.5, 0.16, 24]} />
            <meshStandardMaterial color={zone.color} opacity={0.35} transparent />
          </mesh>
          <mesh position={[0, 1.4, -2.5]} castShadow>
            <boxGeometry args={[0.35, 2.8, 0.35]} />
            <meshStandardMaterial color={zone.color} />
          </mesh>
        </group>
      ))}

      {/* Allowed Project Pavilions with drei Html Cards */}
      {ALLOWED_PROJECTS.map((proj) => (
        <group key={proj.id} position={proj.position}>
          <mesh castShadow position={[0, -0.9, 0]}>
            <boxGeometry args={[2.6, 1.8, 0.4]} />
            <meshStandardMaterial color={proj.isDemo ? '#d97706' : '#334155'} />
          </mesh>
          <Html position={[0, 0.5, 0]} transform distanceFactor={12}>
            <div className="w-56 rounded-xl bg-[#0e1418]/92 border border-white/15 p-3 text-white shadow-xl">
              <span
                className={`inline-block text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  proj.isDemo ? 'bg-amber-500/25 text-amber-300' : 'bg-white/10 text-slate-200'
                }`}
              >
                {proj.isDemo ? 'Fictional Demo' : 'Real Project'}
              </span>
              <div className="mt-1 font-semibold text-xs">{proj.name}</div>
              <p className="mt-1 text-[10px] text-slate-300 leading-snug">{proj.description}</p>
            </div>
          </Html>
        </group>
      ))}

      {/* Contact Dock */}
      <group position={[0, 1.6, 23.5]}>
        <Html transform distanceFactor={12}>
          <ContactDockCard />
        </Html>
      </group>
    </Canvas>
  )
}
