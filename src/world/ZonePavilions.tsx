import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ZONES } from '../data/worldData'
import { PLANET_RADIUS, facingQuaternion, latLonToDir } from './planetMath'

const NORTH_POLE_DIR = latLonToDir(90, 0)
const COURTYARD_SOUTH_REF = latLonToDir(80, 90)

function createBillboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#0f171e'
    ctx.fillRect(0, 0, 512, 256)

    // Subtle border
    ctx.strokeStyle = '#34d399'
    ctx.lineWidth = 4
    ctx.strokeRect(10, 10, 492, 236)

    ctx.fillStyle = '#34d399'
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText('RIDGELINE INSIGHTS • EXAMPLE DATA', 28, 48)

    ctx.fillStyle = '#e2e8f0'
    ctx.font = 'bold 28px sans-serif'
    ctx.fillText('CPQL = Spend ÷ Qualified Leads', 28, 88)

    // Graphic comparison bars
    const bars = [
      { label: 'Google Ads', w: 280, color: '#38bdf8' },
      { label: 'Meta Ads', w: 230, color: '#34d399' },
      { label: 'GA4 Demo', w: 150, color: '#f59e0b' },
    ]
    bars.forEach((b, i) => {
      const y = 122 + i * 38
      ctx.fillStyle = '#94a3b8'
      ctx.font = '16px sans-serif'
      ctx.fillText(b.label, 28, y + 16)
      ctx.fillStyle = b.color
      ctx.fillRect(150, y, b.w, 20)
    })
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function ZoneActivationPad({
  color,
  radius,
  active,
}: {
  color: string
  radius: number
  active: boolean
}) {
  const ringRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (!ringRef.current) return
    const pulse = active
      ? 1.04 + Math.sin(clock.getElapsedTime() * 5) * 0.04
      : 1.0 + Math.sin(clock.getElapsedTime() * 1.8) * 0.02
    ringRef.current.scale.set(pulse, pulse, 1)
  })

  const theta = (radius * 0.78) / PLANET_RADIUS
  const padRadius = PLANET_RADIUS + 0.032
  const rimRadius = PLANET_RADIUS + 0.055
  const ringY = rimRadius * Math.cos(theta) - PLANET_RADIUS
  const ringMajorR = rimRadius * Math.sin(theta)

  return (
    <group>
      <mesh position={[0, -PLANET_RADIUS, 0]} receiveShadow>
        <sphereGeometry args={[padRadius, 36, 10, 0, Math.PI * 2, 0, theta]} />
        <meshStandardMaterial color={color} opacity={active ? 0.2 : 0.08} transparent roughness={0.5} />
      </mesh>
      <mesh ref={ringRef} position={[0, ringY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[ringMajorR, 0.06, 10, 48]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={active ? 1.5 : 0.7}
        />
      </mesh>
    </group>
  )
}

function LeadGenPavilion() {
  const dishRef = useRef<THREE.Group>(null)
  const signalRing1Ref = useRef<THREE.Mesh>(null)
  const signalRing2Ref = useRef<THREE.Mesh>(null)

  useFrame(({ clock }, delta) => {
    if (dishRef.current) dishRef.current.rotation.y += delta * 0.85
    const t = clock.getElapsedTime()
    ;[signalRing1Ref.current, signalRing2Ref.current].forEach((mesh, idx) => {
      if (!mesh) return
      const phase = (t * 0.65 + idx * 0.5) % 1
      const scale = 0.6 + phase * 2.1
      mesh.scale.set(scale, scale, 1)
      mesh.position.y = 3.9 + phase * 1.15
      const mat = mesh.material as THREE.MeshBasicMaterial
      mat.opacity = (1 - phase) * 0.72
    })
  })

  return (
    <group position={[0, -0.2, -4.5]}>
      {/* Dispatch Deck */}
      <mesh castShadow receiveShadow position={[0, 0.15, 0]}>
        <boxGeometry args={[5.4, 0.72, 3.6]} />
        <meshStandardMaterial color="#1f2937" roughness={0.65} />
      </mesh>
      {/* Amber Roof Canopy */}
      <mesh castShadow position={[0, 2.7, 0]}>
        <boxGeometry args={[5.8, 0.25, 4.0]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.35} />
      </mesh>
      {/* 4 Columns */}
      {[
        [-2.3, 1.45, -1.4],
        [2.3, 1.45, -1.4],
        [-2.3, 1.45, 1.4],
        [2.3, 1.45, 1.4],
      ].map((p, idx) => (
        <mesh key={idx} castShadow position={p as [number, number, number]}>
          <cylinderGeometry args={[0.14, 0.14, 2.3, 10]} />
          <meshStandardMaterial color="#e5e7eb" roughness={0.4} />
        </mesh>
      ))}
      {/* Rotating Radar Dish */}
      <group ref={dishRef} position={[0, 3.25, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.12, 0.16, 0.7, 8]} />
          <meshStandardMaterial color="#9ca3af" />
        </mesh>
        <mesh castShadow position={[0, 0.45, 0.2]} rotation={[Math.PI / 3, 0, 0]}>
          <coneGeometry args={[0.85, 0.5, 14, 1, true]} />
          <meshStandardMaterial color="#fde68a" side={THREE.DoubleSide} roughness={0.3} />
        </mesh>
      </group>
      {/* Pulsing Concentric Signal Rings */}
      <mesh ref={signalRing1Ref} position={[0, 3.9, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.68, 28]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.65} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={signalRing2Ref} position={[0, 3.9, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.68, 28]} />
        <meshBasicMaterial color="#fde68a" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  )
}

function CrmWorkshopPavilion() {
  const stageColors = ['#38bdf8', '#f59e0b', '#34d399']
  const orbRefs = useRef<(THREE.Mesh | null)[]>([])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    orbRefs.current.forEach((orb, idx) => {
      if (!orb) return
      const prog = (t * 0.28 + idx / 3) % 1
      const x = -2.6 + prog * 5.2
      const hopArc = Math.abs(Math.sin(prog * Math.PI * 3)) * 0.28
      orb.position.set(x, 1.55 + hopArc, 0)
      const mat = orb.material as THREE.MeshStandardMaterial
      const stageColor = prog < 0.34 ? '#38bdf8' : prog < 0.68 ? '#f59e0b' : '#34d399'
      mat.color.set(stageColor)
      mat.emissive.set(stageColor)
    })
  })

  return (
    <group position={[0, -0.2, -4.5]}>
      <mesh castShadow receiveShadow position={[0, 0.12, 0]}>
        <boxGeometry args={[6.8, 0.65, 3.4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} />
      </mesh>
      {/* 3 Pipeline Stage Arches: New, Qualified, Booked */}
      {[-2.1, 0, 2.1].map((x, idx) => (
        <group key={idx} position={[x, 0.4, 0]}>
          <mesh castShadow position={[-0.6, 1.3, 0]}>
            <boxGeometry args={[0.24, 2.6, 0.24]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
          <mesh castShadow position={[0.6, 1.3, 0]}>
            <boxGeometry args={[0.24, 2.6, 0.24]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
          <mesh castShadow position={[0, 2.6, 0]}>
            <boxGeometry args={[1.55, 0.28, 0.34]} />
            <meshStandardMaterial
              color={stageColors[idx]}
              emissive={stageColors[idx]}
              emissiveIntensity={0.45}
            />
          </mesh>
        </group>
      ))}
      {/* Horizontal Pipeline Conduit Rail */}
      <mesh position={[0, 1.55, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 5.4, 8]} />
        <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Flowing Lead Orbs Moving Through Stages */}
      {[0, 1, 2].map((idx) => (
        <mesh
          key={`lead-orb-${idx}`}
          ref={(el) => {
            orbRefs.current[idx] = el
          }}
          position={[-2 + idx * 2, 1.6, 0]}
        >
          <sphereGeometry args={[0.2, 14, 14]} />
          <meshStandardMaterial
            color={stageColors[idx]}
            emissive={stageColors[idx]}
            emissiveIntensity={1.25}
          />
        </mesh>
      ))}
    </group>
  )
}

function AdsBillboardPavilion() {
  const tex = useMemo(() => createBillboardTexture(), [])
  useEffect(() => () => tex.dispose(), [tex])

  return (
    <group position={[3.8, -0.22, -3.5]} rotation={[0, -Math.PI / 4, 0]}>
      {/* Twin Support Pillars */}
      <mesh castShadow position={[-2.2, 1.9, 0]}>
        <cylinderGeometry args={[0.18, 0.22, 3.8, 10]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh castShadow position={[2.2, 1.9, 0]}>
        <cylinderGeometry args={[0.18, 0.22, 3.8, 10]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      {/* Billboard Frame */}
      <mesh castShadow position={[0, 3.6, 0]}>
        <boxGeometry args={[6.4, 3.2, 0.32]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} />
      </mesh>
      {/* Canvas Chart Surface */}
      <mesh position={[0, 3.6, 0.18]}>
        <planeGeometry args={[6.0, 2.9]} />
        <meshBasicMaterial map={tex} />
      </mesh>
    </group>
  )
}

function AtelierGalleryPavilion() {
  const pedestals = [
    { x: -3.2, z: -4.2, color: '#fb7185' },
    { x: -1.1, z: -4.8, color: '#f472b6' },
    { x: 1.1, z: -4.8, color: '#fb923c' },
    { x: 3.2, z: -4.2, color: '#e7a95b' },
  ]
  return (
    <group position={[0, -0.2, 0]}>
      {/* Curved Timber & Glass Gallery Canopy */}
      <mesh castShadow receiveShadow position={[0, 0.08, -4.6]}>
        <boxGeometry args={[8.6, 0.68, 3.2]} />
        <meshStandardMaterial color="#27272a" roughness={0.65} />
      </mesh>
      <mesh castShadow position={[0, 3.3, -4.6]}>
        <boxGeometry args={[8.8, 0.22, 3.4]} />
        <meshStandardMaterial color="#d4a373" roughness={0.55} />
      </mesh>
      {[-3.9, 3.9].map((px, idx) => (
        <mesh key={idx} castShadow position={[px, 1.75, -5.8]}>
          <boxGeometry args={[0.25, 3.0, 0.25]} />
          <meshStandardMaterial color="#e4e4e7" />
        </mesh>
      ))}
      {/* Reflective Water Mirror Basin */}
      <group position={[0, 0.08, -1.65]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[2.25, 2.38, 0.14, 32]} />
          <meshStandardMaterial color="#d4d4d8" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.02, 32]} />
          <meshStandardMaterial
            color="#1e4e5f"
            metalness={0.86}
            roughness={0.08}
            emissive="#0e7490"
            emissiveIntensity={0.18}
          />
        </mesh>
      </group>
      {/* 4 Illuminated Exhibition Pedestals for Real Client Projects */}
      {pedestals.map((p, idx) => (
        <group key={idx} position={[p.x, 0.36, p.z]}>
          <mesh castShadow position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.38, 0.44, 0.9, 14]} />
            <meshStandardMaterial color="#f4f4f5" roughness={0.4} />
          </mesh>
          <mesh castShadow position={[0, 1.25, 0]} rotation={[0.4, idx * 0.8, 0.2]}>
            <octahedronGeometry args={[0.32, 0]} />
            <meshStandardMaterial color={p.color} emissive={p.color} emissiveIntensity={0.65} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function createArchSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#111827'
    ctx.fillRect(0, 0, 512, 96)
    ctx.strokeStyle = '#e7a95b'
    ctx.lineWidth = 4
    ctx.strokeRect(6, 6, 500, 84)
    ctx.fillStyle = '#fef3c7'
    ctx.font = 'bold 34px "Space Grotesk", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('NORTON  •  PLANET HUB', 256, 50)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createAiBannerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#090A0F'
    ctx.fillRect(0, 0, 512, 96)
    ctx.strokeStyle = '#10B981'
    ctx.lineWidth = 4
    ctx.strokeRect(6, 6, 500, 84)
    ctx.fillStyle = '#F8FAFC'
    ctx.font = 'bold 30px "Geist Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('AI AUTOMATION HUB', 256, 50)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function AiLabGeodesicPavilion() {
  const coreRef = useRef<THREE.Mesh>(null)
  const ring1Ref = useRef<THREE.Mesh>(null)
  const ring2Ref = useRef<THREE.Mesh>(null)
  const satellitesRef = useRef<THREE.Group>(null)
  const aiSignTex = useMemo(() => createAiBannerTexture(), [])
  useEffect(() => () => aiSignTex.dispose(), [aiSignTex])

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime()
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.9
      coreRef.current.position.y = 1.9 + Math.sin(t * 2.1) * 0.22
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.y += delta * 0.85
      ring1Ref.current.rotation.z = Math.sin(t * 0.7) * 0.28
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y -= delta * 1.15
      ring2Ref.current.rotation.x = Math.cos(t * 0.8) * 0.35
    }
    if (satellitesRef.current) {
      satellitesRef.current.rotation.y += delta * 0.65
    }
  })

  return (
    <group position={[0, -0.2, -4.6]}>
      <mesh castShadow receiveShadow position={[0, 0.1, 0]}>
        <cylinderGeometry args={[3.4, 3.7, 0.68, 24]} />
        <meshStandardMaterial color="#0f172a" roughness={0.55} />
      </mesh>
      {/* Illuminated AI Automation Sign Plaque */}
      <mesh position={[0, 0.48, 3.58]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[3.4, 0.72, 0.16]} />
        <meshStandardMaterial color="#11131C" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.49, 3.67]} rotation={[-0.25, 0, 0]}>
        <planeGeometry args={[3.2, 0.58]} />
        <meshBasicMaterial map={aiSignTex} />
      </mesh>
      {/* Translucent Wireframe Geodesic Dome */}
      <mesh position={[0, 1.8, 0]}>
        <icosahedronGeometry args={[2.6, 1]} />
        <meshStandardMaterial color="#34d399" wireframe />
      </mesh>
      <mesh position={[0, 1.8, 0]}>
        <icosahedronGeometry args={[2.52, 1]} />
        <meshStandardMaterial color="#10b981" opacity={0.14} transparent roughness={0.2} />
      </mesh>
      {/* Vertical Holographic Skybeam Spire */}
      <mesh position={[0, 5.4, 0]}>
        <cylinderGeometry args={[0.12, 0.45, 7.2, 16, 1, true]} />
        <meshBasicMaterial color="#10b981" transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* Counter-Rotating Orbiting Holographic Energy Rings */}
      <mesh ref={ring1Ref} position={[0, 1.9, 0]} rotation={[0.4, 0, 0]}>
        <torusGeometry args={[3.05, 0.045, 8, 40]} />
        <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={1.6} />
      </mesh>
      <mesh ref={ring2Ref} position={[0, 1.9, 0]} rotation={[-0.6, 0.5, 0]}>
        <torusGeometry args={[3.3, 0.04, 8, 40]} />
        <meshStandardMaterial color="#60a5fa" emissive="#2563eb" emissiveIntensity={1.5} />
      </mesh>
      {/* 4 Orbiting Workflow Satellite Nodes */}
      <group ref={satellitesRef} position={[0, 2.2, 0]}>
        {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((ang, idx) => (
          <mesh key={idx} position={[Math.cos(ang) * 3.55, (idx % 2 === 0 ? 0.35 : -0.35), Math.sin(ang) * 3.55]}>
            <octahedronGeometry args={[0.26, 0]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#10b981' : '#2563eb'}
              emissive={idx % 2 === 0 ? '#10b981' : '#3b82f6'}
              emissiveIntensity={1.8}
            />
          </mesh>
        ))}
      </group>
      {/* Floating Core */}
      <mesh ref={coreRef} position={[0, 1.9, 0]}>
        <octahedronGeometry args={[0.68, 0]} />
        <meshStandardMaterial color="#ddd6fe" emissive="#a78bfa" emissiveIntensity={1.4} />
      </mesh>
    </group>
  )
}

function ContactDockLighthouseAndBoat() {
  const beamRef = useRef<THREE.Group>(null)
  const boatRef = useRef<THREE.Group>(null)
  const wake1Ref = useRef<THREE.Mesh>(null)
  const wake2Ref = useRef<THREE.Mesh>(null)

  useFrame(({ clock }, delta) => {
    if (beamRef.current) {
      beamRef.current.rotation.y += delta * 1.05
    }
    const t = clock.getElapsedTime()
    if (boatRef.current) {
      boatRef.current.position.y = -0.52 + Math.sin(t * 1.4) * 0.08
      boatRef.current.rotation.z = Math.sin(t * 1.1) * 0.04
      boatRef.current.rotation.x = Math.cos(t * 0.9) * 0.03
    }
    ;[wake1Ref.current, wake2Ref.current].forEach((mesh, idx) => {
      if (!mesh) return
      const phase = (t * 0.42 + idx * 0.5) % 1
      const scale = 1.0 + phase * 1.65
      mesh.scale.set(scale, scale, 1)
      const mat = mesh.material as THREE.MeshBasicMaterial
      mat.opacity = (1 - phase) * 0.55
    })
  })

  return (
    <group>
      {/* Striped Coastal Lighthouse visible in Contact Dock frame */}
      <group position={[-6.8, -0.15, -6.2]}>
        <mesh castShadow receiveShadow position={[0, 0.4, 0]}>
          <cylinderGeometry args={[1.6, 1.9, 0.8, 16]} />
          <meshStandardMaterial color="#64748b" roughness={0.85} />
        </mesh>
        {/* Alternating Red & White Tower Tiers */}
        {[
          { y: 1.4, r1: 1.35, r2: 1.2, c: '#f8fafc' },
          { y: 2.6, r1: 1.2, r2: 1.05, c: '#ef4444' },
          { y: 3.8, r1: 1.05, r2: 0.92, c: '#f8fafc' },
          { y: 5.0, r1: 0.92, r2: 0.8, c: '#ef4444' },
        ].map((tier, idx) => (
          <mesh key={idx} castShadow position={[0, tier.y, 0]}>
            <cylinderGeometry args={[tier.r2, tier.r1, 1.2, 16]} />
            <meshStandardMaterial color={tier.c} roughness={0.6} />
          </mesh>
        ))}
        {/* Lantern Room & Rotating Warm Beam */}
        <mesh position={[0, 6.0, 0]}>
          <cylinderGeometry args={[0.72, 0.72, 0.9, 14]} />
          <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={1.6} />
        </mesh>
        <mesh castShadow position={[0, 6.75, 0]}>
          <coneGeometry args={[0.92, 0.75, 14]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <group ref={beamRef} position={[0, 6.0, 0]}>
          <mesh position={[0, 0, 5.5]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[1.6, 10.5, 16, 1, true]} />
            <meshBasicMaterial color="#fde68a" opacity={0.14} transparent side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>
      </group>

      {/* Bobbing Sailboat Moored Beside the Pier */}
      <group ref={boatRef} position={[7.2, -0.65, -13.5]} rotation={[0, -0.45, 0]}>
        <mesh castShadow position={[0, 0.25, 0]}>
          <boxGeometry args={[1.7, 0.7, 3.8]} />
          <meshStandardMaterial color="#b45309" roughness={0.6} />
        </mesh>
        <mesh castShadow position={[0, 0.65, 0]}>
          <boxGeometry args={[1.4, 0.14, 3.4]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.7} />
        </mesh>
        {/* Mast & White Sail */}
        <mesh castShadow position={[0, 2.3, 0.1]}>
          <cylinderGeometry args={[0.06, 0.08, 3.4, 8]} />
          <meshStandardMaterial color="#451a03" />
        </mesh>
        <mesh castShadow position={[0.08, 2.45, -0.45]} rotation={[0, Math.PI / 2, 0]}>
          <coneGeometry args={[1.15, 2.5, 3]} />
          <meshStandardMaterial color="#ffffff" roughness={0.8} />
        </mesh>
      </group>
      {/* Expanding Boat Wake Rings */}
      <mesh ref={wake1Ref} position={[7.2, -0.52, -13.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.1, 2.32, 32]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={wake2Ref} position={[7.2, -0.52, -13.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.1, 2.32, 32]} />
        <meshBasicMaterial color="#bae6fd" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  )
}

function ZoneWaypointBadge({
  zone,
  isActive,
  onSelectZone,
}: {
  zone: (typeof ZONES)[number]
  isActive: boolean
  onSelectZone: (zoneId: string) => void
}) {
  const btnRef = useRef<HTMLButtonElement>(null)
  const zoneDir = useMemo(() => new THREE.Vector3(...zone.dir).normalize(), [zone.dir])
  const zonePos = useMemo(() => new THREE.Vector3(...zone.position), [zone.position])
  const tmpCamDir = useMemo(() => new THREE.Vector3(), [])

  useFrame((state) => {
    const el = btnRef.current
    if (!el) return
    if (isActive || zone.id === 'courtyard') {
      el.style.display = 'none'
      return
    }
    tmpCamDir.copy(state.camera.position).normalize()
    const frontHemisphere = tmpCamDir.dot(zoneDir) > 0.25
    const camDist = state.camera.position.distanceTo(zonePos)
    const show = frontHemisphere && camDist > 12 && camDist < 55
    el.style.display = show ? 'flex' : 'none'
  })

  if (zone.id === 'courtyard') return null

  return (
    <Html position={[0, 4.4, -3.5]} center distanceFactor={20} zIndexRange={[10, 0]}>
      <button
        ref={btnRef}
        type="button"
        onClick={() => onSelectZone(zone.id)}
        style={{ display: 'none' }}
        className="px-3 py-1.5 rounded-full bg-[#0e1418]/88 border border-white/20 text-white text-[11px] font-medium whitespace-nowrap shadow-xl backdrop-blur-md hover:border-[#e7a95b] transition-colors cursor-pointer items-center gap-1.5"
      >
        <span className="w-2 h-2 rounded-full" style={{ background: zone.color }} />
        <span>{zone.name}</span>
      </button>
    </Html>
  )
}

export function ZonePavilions({
  activeZoneId,
  onSelectZone,
}: {
  activeZoneId: string | null
  onSelectZone: (zoneId: string) => void
}) {
  const archSignTex = useMemo(() => createArchSignTexture(), [])
  useEffect(() => () => archSignTex.dispose(), [archSignTex])

  return (
    <group>
      {ZONES.map((zone) => {
        const isActive = activeZoneId === zone.id
        const quat =
          zone.id === 'courtyard'
            ? facingQuaternion(zone.dir, COURTYARD_SOUTH_REF)
            : facingQuaternion(zone.dir, NORTH_POLE_DIR)
        return (
          <group key={zone.id} position={zone.position} quaternion={quat}>
            <ZoneActivationPad color={zone.color} radius={zone.radius} active={isActive} />

            {/* Zone-Specific Landmark */}
            {zone.id === 'courtyard' && (
              <group position={[0, 0, -6.2]}>
                <mesh castShadow position={[-3.2, 1.7, 0]}>
                  <boxGeometry args={[0.45, 3.4, 0.45]} />
                  <meshStandardMaterial color="#5c402c" roughness={0.8} />
                </mesh>
                <mesh castShadow position={[3.2, 1.7, 0]}>
                  <boxGeometry args={[0.45, 3.4, 0.45]} />
                  <meshStandardMaterial color="#5c402c" roughness={0.8} />
                </mesh>
                <mesh castShadow position={[0, 3.5, 0]}>
                  <boxGeometry args={[7.4, 0.48, 0.65]} />
                  <meshStandardMaterial color="#e7a95b" roughness={0.4} />
                </mesh>
                {/* Illuminated Courtyard Arch Marquee */}
                <mesh position={[0, 3.5, 0.34]}>
                  <planeGeometry args={[5.4, 0.38]} />
                  <meshBasicMaterial map={archSignTex} />
                </mesh>
                {/* Warm Pillar Base Lantern Bollards */}
                {[-3.2, 3.2].map((lx, lIdx) => (
                  <group key={`bollard-${lIdx}`} position={[lx, 0, 0.48]}>
                    <mesh castShadow position={[0, 0.3, 0]}>
                      <cylinderGeometry args={[0.14, 0.18, 0.6, 8]} />
                      <meshStandardMaterial color="#1e293b" roughness={0.6} />
                    </mesh>
                    <mesh position={[0, 0.65, 0]}>
                      <sphereGeometry args={[0.14, 10, 10]} />
                      <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.8} />
                    </mesh>
                  </group>
                ))}
                {/* Warm Bistro String-Light Bulbs Suspended Across the Arch */}
                {[-2.55, -1.7, -0.85, 0, 0.85, 1.7, 2.55].map((bx, bIdx) => {
                  const sag = (1 - (bx / 2.75) * (bx / 2.75)) * 0.24
                  return (
                    <group key={`arch-bulb-${bIdx}`} position={[bx, 3.16 - sag, 0.34]}>
                      <mesh position={[0, 0.14, 0]}>
                        <cylinderGeometry args={[0.015, 0.015, 0.16, 6]} />
                        <meshStandardMaterial color="#1f2937" />
                      </mesh>
                      <mesh>
                        <sphereGeometry args={[0.095, 10, 10]} />
                        <meshStandardMaterial
                          color="#fef3c7"
                          emissive="#fbbf24"
                          emissiveIntensity={1.65}
                        />
                      </mesh>
                    </group>
                  )
                })}
              </group>
            )}
            {zone.id === 'leadgen' && <LeadGenPavilion />}
            {zone.id === 'crm' && <CrmWorkshopPavilion />}
            {zone.id === 'ads' && <AdsBillboardPavilion />}
            {zone.id === 'atelier' && <AtelierGalleryPavilion />}
            {zone.id === 'ailab' && <AiLabGeodesicPavilion />}
            {zone.id === 'dock' && <ContactDockLighthouseAndBoat />}

            {/* Front-Hemisphere Culled Clickable Waypoint Badge */}
            <ZoneWaypointBadge zone={zone} isActive={isActive} onSelectZone={onSelectZone} />
          </group>
        )
      })}
    </group>
  )
}
