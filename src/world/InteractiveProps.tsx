import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'
import type { RoverTelemetry } from './PlayerRover'
import {
  PLANET_BOOST_PADS,
  PLANET_RADIUS,
  facingQuaternion,
  latLonToDir,
  surfacePosition,
  surfaceQuaternion,
} from './planetMath'
import { createBeachBallTexture, createRampChevronTexture } from './proceduralTextures'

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

function RadialLetterBlock({
  letter,
  dir,
  bg,
  fg,
  telemetryRef,
}: {
  letter: string
  dir: THREE.Vector3
  bg: string
  fg: string
  telemetryRef: MutableRefObject<RoverTelemetry>
}) {
  const groupRef = useRef<THREE.Group>(null)
  const tex = useMemo(() => createLetterTexture(letter, bg, fg), [letter, bg, fg])
  useEffect(() => () => tex.dispose(), [tex])

  const stateRef = useRef({
    dir: dir.clone().normalize(),
    vel: new THREE.Vector3(),
    alt: 0.65,
    vRad: 0,
  })

  useFrame((_, delta) => {
    const st = stateRef.current
    const dt = Math.min(delta, 0.05)
    const rov = new THREE.Vector3(telemetryRef.current.x, telemetryRef.current.y, telemetryRef.current.z)
    const blockPos = st.dir.clone().multiplyScalar(PLANET_RADIUS + st.alt)

    const deltaVec = blockPos.clone().sub(rov)
    const dist = deltaVec.length()
    if (dist < 1.85 && dist > 0.001) {
      const pushDir = deltaVec.addScaledVector(st.dir, -deltaVec.dot(st.dir))
      if (pushDir.lengthSq() > 1e-6) {
        pushDir.normalize()
        st.vel.addScaledVector(pushDir, 8.5 + telemetryRef.current.speed * 0.55)
        st.vRad = Math.max(st.vRad, 3.2)
      }
    }

    if (st.vel.lengthSq() > 0.001 || st.alt > 0.65 || st.vRad > 0) {
      st.dir.addScaledVector(st.vel, dt / PLANET_RADIUS).normalize()
      st.vel.addScaledVector(st.dir, -st.vel.dot(st.dir))
      st.vel.multiplyScalar(Math.exp(-3.4 * dt))
      st.vRad -= 20 * dt
      st.alt += st.vRad * dt
      if (st.alt <= 0.65) {
        st.alt = 0.65
        if (st.vRad < -1.5) st.vRad = -st.vRad * 0.35
        else st.vRad = 0
      }
    }

    if (groupRef.current) {
      groupRef.current.position.copy(st.dir).multiplyScalar(PLANET_RADIUS + st.alt)
      groupRef.current.quaternion.copy(surfaceQuaternion(st.dir, 0))
    }
  })

  return (
    <group ref={groupRef} position={surfacePosition(dir, 0.65)} quaternion={surfaceQuaternion(dir, 0)}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.18, 1.18, 1.18]} />
        <meshStandardMaterial map={tex} roughness={0.45} />
      </mesh>
    </group>
  )
}

function RadialBeachBall({
  initialDir,
  goalDir,
  telemetryRef,
  goalScored,
  onGoal,
}: {
  initialDir: THREE.Vector3
  goalDir: THREE.Vector3
  telemetryRef: MutableRefObject<RoverTelemetry>
  goalScored: boolean
  onGoal: () => void
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  const tex = useMemo(() => createBeachBallTexture(), [])
  useEffect(() => () => tex.dispose(), [tex])

  const stRef = useRef({
    dir: initialDir.clone().normalize(),
    vel: new THREE.Vector3(),
    alt: 0.48,
    vRad: 0,
  })

  useFrame((_, delta) => {
    const st = stRef.current
    const dt = Math.min(delta, 0.05)
    const rov = new THREE.Vector3(telemetryRef.current.x, telemetryRef.current.y, telemetryRef.current.z)
    const pos = st.dir.clone().multiplyScalar(PLANET_RADIUS + st.alt)
    const deltaVec = pos.clone().sub(rov)
    const dist = deltaVec.length()
    if (dist < 1.95 && dist > 0.001) {
      const pushDir = deltaVec.addScaledVector(st.dir, -deltaVec.dot(st.dir))
      if (pushDir.lengthSq() > 1e-6) {
        pushDir.normalize()
        st.vel.addScaledVector(pushDir, 11.5 + telemetryRef.current.speed * 0.7)
        st.vRad = Math.max(st.vRad, 5.2)
      }
    }
    if (st.vel.lengthSq() > 0.001 || st.alt > 0.48 || st.vRad > 0) {
      st.dir.addScaledVector(st.vel, dt / PLANET_RADIUS).normalize()
      st.vel.addScaledVector(st.dir, -st.vel.dot(st.dir))
      st.vel.multiplyScalar(Math.exp(-1.6 * dt))
      st.vRad -= 18 * dt
      st.alt += st.vRad * dt
      if (st.alt <= 0.48) {
        st.alt = 0.48
        if (st.vRad < -1.2) st.vRad = -st.vRad * 0.65
        else st.vRad = 0
      }
    }
    if (!goalScored && st.dir.angleTo(goalDir) * PLANET_RADIUS < 2.6) {
      onGoal()
    }
    if (meshRef.current) {
      meshRef.current.position.copy(st.dir).multiplyScalar(PLANET_RADIUS + st.alt)
      meshRef.current.rotation.x += st.vel.length() * dt * 0.9
      meshRef.current.rotation.z += st.vel.length() * dt * 0.5
    }
  })

  return (
    <mesh ref={meshRef} position={surfacePosition(initialDir, 0.48)} castShadow receiveShadow>
      <sphereGeometry args={[0.48, 20, 20]} />
      <meshStandardMaterial map={tex} roughness={0.28} />
    </mesh>
  )
}

function RadialStuntRing({ dir, cleared }: { dir: THREE.Vector3; cleared: boolean }) {
  const ringRef = useRef<THREE.Mesh>(null)
  const pos = useMemo(() => surfacePosition(dir, 0), [dir])
  const quat = useMemo(() => surfaceQuaternion(dir, 0.5), [dir])

  useFrame(({ clock }, delta) => {
    if (!ringRef.current) return
    ringRef.current.rotation.z += delta * (cleared ? 2.2 : 0.9)
    ringRef.current.position.y = 2.8 + Math.sin(clock.getElapsedTime() * 2.1) * 0.14
  })

  return (
    <group position={pos} quaternion={quat}>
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

function SouthPoleEspressoEasterEgg({ dir, found }: { dir: THREE.Vector3; found: boolean }) {
  const mugRef = useRef<THREE.Group>(null)
  const pos = useMemo(() => surfacePosition(dir, 0), [dir])
  const quat = useMemo(() => surfaceQuaternion(dir, 0), [dir])

  useFrame(({ clock }) => {
    if (mugRef.current) {
      mugRef.current.rotation.y = clock.getElapsedTime() * 0.85
    }
  })

  return (
    <group position={pos} quaternion={quat}>
      <mesh castShadow receiveShadow position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.48, 0.56, 0.9, 14]} />
        <meshStandardMaterial
          color={found ? '#34d399' : '#1e293b'}
          emissive={found ? '#10b981' : '#f59e0b'}
          emissiveIntensity={found ? 0.95 : 0.3}
          roughness={0.45}
        />
      </mesh>
      <group ref={mugRef} position={[0, 1.05, 0]}>
        <mesh castShadow position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.26, 0.2, 0.36, 14]} />
          <meshStandardMaterial color="#fffbeb" roughness={0.25} />
        </mesh>
        <mesh position={[0.24, 0.18, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.11, 0.032, 8, 14, Math.PI]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
    </group>
  )
}

function TurboBoostPad({
  dir,
  targetDir,
  color,
  tex,
}: {
  dir: THREE.Vector3
  targetDir: THREE.Vector3
  color: string
  tex: THREE.CanvasTexture
}) {
  const glowRef = useRef<THREE.MeshStandardMaterial>(null)
  const pos = useMemo(() => surfacePosition(dir, 0.16), [dir])
  const quat = useMemo(() => facingQuaternion(dir, targetDir), [dir, targetDir])

  useFrame(({ clock }) => {
    if (glowRef.current) {
      glowRef.current.emissiveIntensity = 0.85 + Math.sin(clock.getElapsedTime() * 5) * 0.4
    }
  })

  return (
    <group position={pos} quaternion={quat}>
      <mesh receiveShadow>
        <boxGeometry args={[2.5, 0.1, 3.0]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.15, 2.65]} />
        <meshStandardMaterial
          ref={glowRef}
          map={tex}
          color={color}
          emissive={color}
          emissiveIntensity={1.1}
          roughness={0.35}
        />
      </mesh>
    </group>
  )
}

function RadialKnockProp({
  dir,
  kind,
  telemetryRef,
}: {
  dir: THREE.Vector3
  kind: 'pin' | 'cone'
  telemetryRef: MutableRefObject<RoverTelemetry>
}) {
  const groupRef = useRef<THREE.Group>(null)
  const stRef = useRef({
    dir: dir.clone().normalize(),
    vel: new THREE.Vector3(),
    alt: 0.08,
    vRad: 0,
    tiltX: 0,
    tiltZ: 0,
    spinRate: 0,
  })

  useFrame((_, delta) => {
    const st = stRef.current
    const dt = Math.min(delta, 0.05)
    const rov = new THREE.Vector3(telemetryRef.current.x, telemetryRef.current.y, telemetryRef.current.z)
    const pos = st.dir.clone().multiplyScalar(PLANET_RADIUS + st.alt)
    const deltaVec = pos.clone().sub(rov)
    const dist = deltaVec.length()

    if (dist < 1.55 && dist > 0.001) {
      const pushDir = deltaVec.addScaledVector(st.dir, -deltaVec.dot(st.dir))
      if (pushDir.lengthSq() > 1e-6) {
        pushDir.normalize()
        const kick = 9.5 + telemetryRef.current.speed * 0.75
        st.vel.addScaledVector(pushDir, kick)
        st.vRad = Math.max(st.vRad, 4.8 + telemetryRef.current.speed * 0.25)
        st.spinRate = 9.0
      }
    }

    if (st.vel.lengthSq() > 0.001 || st.alt > 0.08 || st.vRad > 0) {
      st.dir.addScaledVector(st.vel, dt / PLANET_RADIUS).normalize()
      st.vel.addScaledVector(st.dir, -st.vel.dot(st.dir))
      st.vel.multiplyScalar(Math.exp(-2.8 * dt))
      st.vRad -= 20 * dt
      st.alt += st.vRad * dt
      st.tiltX += st.spinRate * dt
      st.tiltZ += st.spinRate * 0.65 * dt
      if (st.alt <= 0.08) {
        st.alt = 0.08
        if (st.vRad < -1.5) {
          st.vRad = -st.vRad * 0.42
          st.spinRate *= 0.6
        } else {
          st.vRad = 0
          st.spinRate = 0
        }
      }
    }

    if (groupRef.current) {
      groupRef.current.position.copy(st.dir).multiplyScalar(PLANET_RADIUS + st.alt)
      const q = surfaceQuaternion(st.dir, 0)
      if (st.spinRate > 0.1 || Math.abs(st.tiltX) > 0.01) {
        const tumble = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(st.tiltX) * 1.1, 0, Math.cos(st.tiltZ) * 1.1))
        q.multiply(tumble)
      }
      groupRef.current.quaternion.copy(q)
    }
  })

  return (
    <group ref={groupRef} position={surfacePosition(dir, 0.08)} quaternion={surfaceQuaternion(dir, 0)}>
      {kind === 'pin' ? (
        <>
          <mesh castShadow position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.16, 0.22, 0.9, 10]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.68, 0]}>
            <cylinderGeometry args={[0.17, 0.17, 0.14, 10]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.45} />
          </mesh>
        </>
      ) : (
        <>
          <mesh castShadow position={[0, 0.06, 0]}>
            <boxGeometry args={[0.52, 0.1, 0.52]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>
          <mesh castShadow position={[0, 0.42, 0]}>
            <coneGeometry args={[0.21, 0.68, 10]} />
            <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.3} />
          </mesh>
        </>
      )}
    </group>
  )
}

export function InteractiveProps({
  resetKey,
  telemetryRef,
  foundSecrets = [],
  onSecretFound,
}: {
  resetKey: number
  telemetryRef: MutableRefObject<RoverTelemetry>
  foundSecrets?: string[]
  onSecretFound?: (id: string, title: string) => void
}) {
  const letters = ['N', 'O', 'R', 'T', 'O', 'N']

  const letterDirs = useMemo(() => {
    return letters.map((_, idx) => {
      const offsetX = -3.75 + idx * 1.5
      const offsetZ = -2.8
      return new THREE.Vector3(offsetX, PLANET_RADIUS, offsetZ).normalize()
    })
  }, [])

  const ballDir = useMemo(() => new THREE.Vector3(7.4, PLANET_RADIUS, 4.4).normalize(), [])
  const goalDir = useMemo(() => latLonToDir(74, 18), [])
  const stuntDir = useMemo(() => latLonToDir(76, 48), [])
  const espressoDir = useMemo(() => latLonToDir(43.5, 90), [])
  const boostTex = useMemo(() => createRampChevronTexture(), [])
  useEffect(() => () => boostTex.dispose(), [boostTex])

  const pinDirs = useMemo(() => {
    const base = latLonToDir(72, -138)
    const offsets: [number, number][] = [
      [0, 0],
      [-0.55, -0.75],
      [0.55, -0.75],
      [-1.1, -1.5],
      [0, -1.5],
      [1.1, -1.5],
    ]
    return offsets.map(([ox, oz]) =>
      base.clone().multiplyScalar(PLANET_RADIUS).add(new THREE.Vector3(ox, 0, oz)).normalize()
    )
  }, [])

  const coneDirs = useMemo(() => {
    const base = latLonToDir(69, -46)
    return [-1.2, -0.4, 0.4, 1.2].map((ox, i) =>
      base.clone().multiplyScalar(PLANET_RADIUS).add(new THREE.Vector3(ox, 0, i % 2 === 0 ? 0.35 : -0.35)).normalize()
    )
  }, [])

  const goalScored = foundSecrets.includes('beach-goal')

  return (
    <group key={resetKey}>
      {PLANET_BOOST_PADS.map((pad) => (
        <TurboBoostPad
          key={pad.id}
          dir={pad.dir}
          targetDir={pad.targetDir}
          color={pad.color}
          tex={boostTex}
        />
      ))}

      {pinDirs.map((pDir, idx) => (
        <RadialKnockProp key={`pin-${idx}`} dir={pDir} kind="pin" telemetryRef={telemetryRef} />
      ))}

      {coneDirs.map((cDir, idx) => (
        <RadialKnockProp key={`cone-${idx}`} dir={cDir} kind="cone" telemetryRef={telemetryRef} />
      ))}
      {letters.map((ch, idx) => (
        <RadialLetterBlock
          key={`letter-${idx}`}
          letter={ch}
          dir={letterDirs[idx]}
          bg={idx % 2 === 0 ? '#e7a95b' : '#1e293b'}
          fg={idx % 2 === 0 ? '#0e1418' : '#f8fafc'}
          telemetryRef={telemetryRef}
        />
      ))}

      <RadialBeachBall
        initialDir={ballDir}
        goalDir={goalDir}
        telemetryRef={telemetryRef}
        goalScored={goalScored}
        onGoal={() => onSecretFound?.('beach-goal', 'Beach Ball Goal!')}
      />

      {/* Mini Soccer Goal on Mainland */}
      <group position={surfacePosition(goalDir, 0)} quaternion={surfaceQuaternion(goalDir, -0.4)}>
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
        <mesh position={[0, 0.85, -0.62]}>
          <boxGeometry args={[2.7, 1.62, 1.1]} />
          <meshStandardMaterial color={goalScored ? '#6ee7b7' : '#e2e8f0'} wireframe transparent opacity={0.42} />
        </mesh>
      </group>

      <RadialStuntRing dir={stuntDir} cleared={foundSecrets.includes('stunt-ring')} />
      <SouthPoleEspressoEasterEgg dir={espressoDir} found={foundSecrets.includes('pier-espresso')} />
    </group>
  )
}
