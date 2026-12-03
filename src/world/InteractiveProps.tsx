import { useFrame } from '@react-three/fiber'
import { RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createBeachBallTexture, createWoodPlankTexture } from './proceduralTextures'

function createLetterTexture(letter: string, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 128, 128)
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'
    ctx.lineWidth = 6
    ctx.strokeRect(4, 4, 120, 120)
    ctx.fillStyle = fg
    ctx.font = 'bold 82px "Space Grotesk", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(letter, 64, 68)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function LetterBlock({
  letter,
  position,
  bg,
  fg,
}: {
  letter: string
  position: [number, number, number]
  bg: string
  fg: string
}) {
  const tex = useMemo(() => createLetterTexture(letter, bg, fg), [letter, bg, fg])
  useEffect(() => () => tex.dispose(), [tex])

  return (
    <RigidBody position={position} colliders="cuboid" mass={0.65} restitution={0.35} friction={0.6}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.18, 1.18, 1.18]} />
        <meshStandardMaterial map={tex} roughness={0.45} />
      </mesh>
    </RigidBody>
  )
}

function StuntRingEasterEgg({ cleared }: { cleared: boolean }) {
  const ringRef = useRef<THREE.Mesh>(null)
  useFrame(({ clock }, delta) => {
    if (!ringRef.current) return
    ringRef.current.rotation.z += delta * (cleared ? 2.2 : 0.9)
    ringRef.current.position.y = 2.8 + Math.sin(clock.getElapsedTime() * 2.1) * 0.14
  })

  return (
    <group position={[6.8, 0, 4.9]} rotation={[0, -0.65, 0]}>
      <mesh ref={ringRef} position={[0, 2.8, 0]}>
        <torusGeometry args={[1.65, 0.12, 12, 32]} />
        <meshStandardMaterial
          color={cleared ? '#34d399' : '#fbbf24'}
          emissive={cleared ? '#10b981' : '#f59e0b'}
          emissiveIntensity={cleared ? 1.65 : 1.05}
          metalness={0.5}
          roughness={0.25}
        />
      </mesh>
    </group>
  )
}

function PierEspressoEasterEgg({ found }: { found: boolean }) {
  const mugGroupRef = useRef<THREE.Group>(null)
  const steam1Ref = useRef<THREE.Mesh>(null)
  const steam2Ref = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (mugGroupRef.current) {
      mugGroupRef.current.rotation.y = t * 0.8
    }
    ;[steam1Ref.current, steam2Ref.current].forEach((s, idx) => {
      if (!s) return
      const phase = (t * 0.7 + idx * 0.5) % 1
      s.position.y = 1.08 + phase * 0.55
      s.position.x = Math.sin(t * 2 + idx) * 0.08
      s.scale.setScalar(0.6 + phase * 0.7)
      const mat = s.material as THREE.MeshBasicMaterial
      mat.opacity = (1 - phase) * 0.55
    })
  })

  return (
    <group position={[0, 0.15, 45.6]}>
      {/* Brass Trophy Pedestal */}
      <mesh castShadow receiveShadow position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.42, 0.5, 0.7, 14]} />
        <meshStandardMaterial
          color={found ? '#34d399' : '#1e293b'}
          emissive={found ? '#10b981' : '#f59e0b'}
          emissiveIntensity={found ? 0.85 : 0.25}
          roughness={0.45}
        />
      </mesh>
      {/* Floating Ceramic Espresso Mug + Rising Steam */}
      <group ref={mugGroupRef} position={[0, 0.78, 0]}>
        <mesh castShadow position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.24, 0.19, 0.34, 14]} />
          <meshStandardMaterial color="#fffbeb" roughness={0.25} />
        </mesh>
        <mesh position={[0.22, 0.18, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.1, 0.03, 8, 14, Math.PI]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.34, 0]}>
          <cylinderGeometry args={[0.21, 0.21, 0.03, 14]} />
          <meshStandardMaterial color="#451a03" roughness={0.2} />
        </mesh>
      </group>
      <mesh ref={steam1Ref} position={[0, 1.12, 0]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.5} depthWrite={false} />
      </mesh>
      <mesh ref={steam2Ref} position={[0.04, 1.25, 0]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} />
      </mesh>
    </group>
  )
}

export function InteractiveProps({
  resetKey,
  foundSecrets = [],
  onSecretFound,
}: {
  resetKey: number
  foundSecrets?: string[]
  onSecretFound?: (id: string, title: string) => void
}) {
  const letters = ['N', 'O', 'R', 'T', 'O', 'N']
  const crateTex = useMemo(() => createWoodPlankTexture(), [])
  const beachBallTex = useMemo(() => createBeachBallTexture(), [])
  const beachBallRef = useRef<RapierRigidBody>(null)
  const goalTriggeredRef = useRef(false)

  useEffect(() => {
    goalTriggeredRef.current = foundSecrets.includes('beach-goal')
  }, [foundSecrets])

  useEffect(() => {
    return () => {
      crateTex.dispose()
      beachBallTex.dispose()
    }
  }, [crateTex, beachBallTex])

  useFrame(() => {
    if (goalTriggeredRef.current || !beachBallRef.current || !onSecretFound) return
    const pos = beachBallRef.current.translation()
    if (Math.hypot(pos.x - 13.5, pos.z - 10.5) < 2.2) {
      goalTriggeredRef.current = true
      onSecretFound('beach-goal', 'Beach Ball Goal!')
    }
  })

  const goalScored = foundSecrets.includes('beach-goal')

  return (
    <group key={resetKey}>
      {/* Giant Knockable N O R T O N Letter Blocks in the Courtyard */}
      {letters.map((ch, idx) => (
        <LetterBlock
          key={`letter-${idx}`}
          letter={ch}
          position={[-3.75 + idx * 1.5, 0.72, -3.2]}
          bg={idx % 2 === 0 ? '#e7a95b' : '#1e293b'}
          fg={idx % 2 === 0 ? '#0e1418' : '#f8fafc'}
        />
      ))}

      {/* Stackable Wooden Crates near CRM Workshop */}
      {[
        [12.5, 0.55, -10.5],
        [13.6, 0.55, -10.5],
        [13.05, 1.5, -10.5],
        [18.8, 0.55, -9.8],
      ].map((pos, idx) => (
        <RigidBody
          key={`crate-${idx}`}
          position={pos as [number, number, number]}
          colliders="cuboid"
          mass={0.5}
          restitution={0.3}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.92, 0.92]} />
            <meshStandardMaterial map={crateTex} color="#e6c49f" roughness={0.82} />
          </mesh>
        </RigidBody>
      ))}

      {/* Knockable Traffic Cones with Reflective Collar Stripes near Lead Gen */}
      {[
        [-12.2, 0.45, -10.2],
        [-11.0, 0.45, -11.4],
        [-13.4, 0.45, -11.6],
      ].map((pos, idx) => (
        <RigidBody
          key={`cone-${idx}`}
          position={pos as [number, number, number]}
          colliders="hull"
          mass={0.22}
          restitution={0.4}
        >
          <group>
            <mesh castShadow position={[0, -0.22, 0]}>
              <boxGeometry args={[0.62, 0.08, 0.62]} />
              <meshStandardMaterial color="#f97316" />
            </mesh>
            <mesh castShadow position={[0, 0.14, 0]}>
              <coneGeometry args={[0.24, 0.72, 10]} />
              <meshStandardMaterial color="#f97316" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.145, 0.185, 0.14, 10]} />
              <meshStandardMaterial color="#f8fafc" emissive="#e2e8f0" emissiveIntensity={0.25} roughness={0.3} />
            </mesh>
          </group>
        </RigidBody>
      ))}

      {/* Striped Coastal Studio Beach Ball in the Courtyard */}
      <RigidBody ref={beachBallRef} position={[5.2, 0.9, 3.8]} colliders="ball" mass={0.32} restitution={0.76}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.72, 22, 22]} />
          <meshStandardMaterial map={beachBallTex} roughness={0.28} />
        </mesh>
      </RigidBody>

      {/* Easter Egg 2 Target: Mini Soccer Goal near Southeast Meadow */}
      <group position={[13.5, 0, 10.5]} rotation={[0, -0.78, 0]}>
        <mesh castShadow position={[-1.4, 0.85, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 1.7, 10]} />
          <meshStandardMaterial color={goalScored ? '#34d399' : '#f8fafc'} emissive={goalScored ? '#10b981' : '#000000'} />
        </mesh>
        <mesh castShadow position={[1.4, 0.85, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 1.7, 10]} />
          <meshStandardMaterial color={goalScored ? '#34d399' : '#f8fafc'} emissive={goalScored ? '#10b981' : '#000000'} />
        </mesh>
        <mesh castShadow position={[0, 1.7, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 2.9, 10]} />
          <meshStandardMaterial color={goalScored ? '#34d399' : '#f8fafc'} emissive={goalScored ? '#10b981' : '#000000'} />
        </mesh>
        {/* Back Support Frame & Translucent Mesh Net */}
        <mesh position={[0, 0.85, -0.62]}>
          <boxGeometry args={[2.7, 1.62, 1.1]} />
          <meshStandardMaterial color={goalScored ? '#6ee7b7' : '#e2e8f0'} wireframe transparent opacity={0.42} />
        </mesh>
      </group>

      {/* Easter Egg 1: Floating Golden Stunt Ring above the Wooden Ramp */}
      <StuntRingEasterEgg cleared={foundSecrets.includes('stunt-ring')} />

      {/* Easter Egg 3: Builder's Espresso Trophy at the Tip of the Timber Pier */}
      <PierEspressoEasterEgg found={foundSecrets.includes('pier-espresso')} />
    </group>
  )
}
