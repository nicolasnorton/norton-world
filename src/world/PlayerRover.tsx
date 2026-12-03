import { useFrame } from '@react-three/fiber'
import { RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { ZONES } from '../data/worldData'
import { soundEngine } from '../lib/soundEngine'

export interface TouchVector {
  x: number
  y: number
}

export interface RoverTelemetry {
  x: number
  y: number
  z: number
  yaw: number
  speed: number
}

interface PlayerRoverProps {
  teleportTarget: [number, number, number] | null
  onTeleportComplete: () => void
  paused: boolean
  lowPower: boolean
  touchInputRef: React.MutableRefObject<TouchVector>
  boostRef: React.MutableRefObject<boolean>
  telemetryRef: React.MutableRefObject<RoverTelemetry>
  onZoneChange: (zoneId: string | null) => void
}

const DUST_COUNT = 18

export function PlayerRover({
  teleportTarget,
  onTeleportComplete,
  paused,
  lowPower,
  touchInputRef,
  boostRef,
  telemetryRef,
  onZoneChange,
}: PlayerRoverProps) {
  const bodyRef = useRef<RapierRigidBody>(null)
  const chassisTiltRef = useRef<THREE.Group>(null)
  const yawGroupRef = useRef<THREE.Group>(null)
  const antennaRef = useRef<THREE.Mesh>(null)
  const brakeLightMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const leftBlinkerMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const rightBlinkerMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const exhaustLeftRef = useRef<THREE.Mesh>(null)
  const exhaustRightRef = useRef<THREE.Mesh>(null)
  const frontSteerLeftRef = useRef<THREE.Group>(null)
  const frontSteerRightRef = useRef<THREE.Group>(null)
  const wheelRefs = useRef<(THREE.Mesh | null)[]>([])
  const dustMeshRef = useRef<THREE.InstancedMesh>(null)

  const dustState = useRef(
    Array.from({ length: DUST_COUNT }, () => ({
      x: 0,
      y: -20,
      z: 0,
      life: 0,
      maxLife: 0.45,
      vx: 0,
      vz: 0,
    }))
  )
  const dustCursor = useRef(0)
  const dustCooldown = useRef(0)
  const hopCooldown = useRef(0)
  const dummy = useRef(new THREE.Object3D())

  const keys = useRef<Record<string, boolean>>({})
  const yawRef = useRef(Math.PI)
  const steerAngleRef = useRef(0)
  const lastZoneRef = useRef<string | null>('courtyard')

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keys.current[e.code] = true
      if (e.code === 'KeyR' && bodyRef.current && !paused) {
        bodyRef.current.setTranslation({ x: 0, y: 1.5, z: 4.5 }, true)
        bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true)
      }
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
  }, [paused])

  useEffect(() => {
    if (!teleportTarget || !bodyRef.current) return
    bodyRef.current.setTranslation(
      { x: teleportTarget[0], y: 1.4, z: teleportTarget[2] + 3.2 },
      true
    )
    bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true)
    yawRef.current = Math.PI
    onTeleportComplete()
  }, [teleportTarget, onTeleportComplete])

  useFrame((state, delta) => {
    const body = bodyRef.current
    if (!body) return

    const dt = Math.min(delta, 0.05)
    hopCooldown.current = Math.max(0, hopCooldown.current - dt)
    let isBoosting = false
    let isBraking = false
    let turnDelta = 0

    const pos = body.translation()
    const vel = body.linvel()

    if (!paused) {
      let mx = touchInputRef.current.x
      let mz = touchInputRef.current.y

      if (keys.current['KeyW'] || keys.current['ArrowUp']) mz -= 1
      if (keys.current['KeyS'] || keys.current['ArrowDown']) mz += 1
      if (keys.current['KeyA'] || keys.current['ArrowLeft']) mx -= 1
      if (keys.current['KeyD'] || keys.current['ArrowRight']) mx += 1

      isBoosting =
        boostRef.current ||
        Boolean(keys.current['ShiftLeft'] || keys.current['ShiftRight'])

      // Playful Hop / Jump impulse when grounded
      if (keys.current['Space'] && hopCooldown.current <= 0 && Math.abs(vel.y) < 1.2 && pos.y < 1.8) {
        hopCooldown.current = 0.55
        body.setLinvel({ x: vel.x, y: 8.6, z: vel.z }, true)
      }

      const len = Math.hypot(mx, mz)
      const maxSpeed = isBoosting ? 19.2 : 12.6

      if (len > 0.06) {
        const clampedMag = Math.min(1, len)
        const nx = mx / len
        const nz = mz / len
        const targetSpeed = maxSpeed * clampedMag
        const cur = body.linvel()
        const vx = THREE.MathUtils.lerp(cur.x, nx * targetSpeed, Math.min(1, dt * 8.5))
        const vz = THREE.MathUtils.lerp(cur.z, nz * targetSpeed, Math.min(1, dt * 8.5))
        body.setLinvel({ x: vx, y: cur.y, z: vz }, true)

        const targetYaw = Math.atan2(nx, nz)
        let diff = targetYaw - yawRef.current
        while (diff > Math.PI) diff -= Math.PI * 2
        while (diff < -Math.PI) diff += Math.PI * 2
        turnDelta = diff
        yawRef.current += diff * Math.min(1, dt * 10)
      } else {
        const cur = body.linvel()
        isBraking = Math.hypot(cur.x, cur.z) > 1.2
        body.setLinvel({ x: cur.x * 0.88, y: cur.y, z: cur.z * 0.88 }, true)
      }
    }

    const curPos = body.translation()
    const curVel = body.linvel()
    const horizSpeed = Math.hypot(curVel.x, curVel.z)

    // Auto-respawn if the rover plunges off the beach or pier
    if (curPos.y < -2.2) {
      body.setTranslation({ x: 0, y: 1.5, z: 4.5 }, true)
      body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    }

    // Update procedural audio engine
    soundEngine.updateEngine(horizSpeed / 12.6, isBoosting)

    // Front wheel steering pivot + dynamic chassis roll/pitch
    const targetSteer = THREE.MathUtils.clamp(turnDelta * 0.65, -0.45, 0.45)
    steerAngleRef.current = THREE.MathUtils.lerp(steerAngleRef.current, targetSteer, dt * 12)
    if (frontSteerLeftRef.current) frontSteerLeftRef.current.rotation.y = steerAngleRef.current
    if (frontSteerRightRef.current) frontSteerRightRef.current.rotation.y = steerAngleRef.current

    if (yawGroupRef.current) {
      yawGroupRef.current.rotation.y = yawRef.current
    }
    if (chassisTiltRef.current) {
      const targetRoll = THREE.MathUtils.clamp(-turnDelta * 0.16, -0.14, 0.14)
      const targetPitch = isBoosting ? -0.065 : isBraking ? 0.065 : -horizSpeed * 0.0025
      chassisTiltRef.current.rotation.z = THREE.MathUtils.lerp(chassisTiltRef.current.rotation.z, targetRoll, dt * 8)
      chassisTiltRef.current.rotation.x = THREE.MathUtils.lerp(chassisTiltRef.current.rotation.x, targetPitch, dt * 8)
    }
    if (antennaRef.current) {
      antennaRef.current.rotation.x = -Math.min(0.45, horizSpeed * 0.025)
    }
    if (brakeLightMatRef.current) {
      brakeLightMatRef.current.emissiveIntensity = isBraking ? 3.2 : 1.0
    }

    // Dynamic blinkers when turning sharply (Bruno Simon VisualVehicle blinkers)
    const blinkPulse = Math.sin(state.clock.elapsedTime * 18) > 0 ? 2.4 : 0.1
    if (leftBlinkerMatRef.current) {
      leftBlinkerMatRef.current.emissiveIntensity = turnDelta > 0.14 ? blinkPulse : 0.1
    }
    if (rightBlinkerMatRef.current) {
      rightBlinkerMatRef.current.emissiveIntensity = turnDelta < -0.14 ? blinkPulse : 0.1
    }

    // Twin boost exhaust plumes
    const plumeScale = isBoosting ? 1.2 + Math.sin(state.clock.elapsedTime * 28) * 0.22 : 0.01
    if (exhaustLeftRef.current) exhaustLeftRef.current.scale.setScalar(plumeScale)
    if (exhaustRightRef.current) exhaustRightRef.current.scale.setScalar(plumeScale)

    // Spin wheels proportionally to speed
    for (const w of wheelRefs.current) {
      if (w) w.rotation.x += horizSpeed * dt * 1.15
    }

    // Dust trail particles
    if (!lowPower && dustMeshRef.current) {
      dustCooldown.current -= dt
      if (horizSpeed > 3.2 && curPos.y < 1.6 && dustCooldown.current <= 0) {
        dustCooldown.current = isBoosting ? 0.026 : 0.05
        const idx = dustCursor.current % DUST_COUNT
        dustCursor.current += 1
        const p = dustState.current[idx]
        const backX = -Math.sin(yawRef.current) * 1.15
        const backZ = -Math.cos(yawRef.current) * 1.15
        p.x = curPos.x + backX + (Math.random() - 0.5) * 0.72
        p.y = Math.max(0.16, curPos.y + 0.14)
        p.z = curPos.z + backZ + (Math.random() - 0.5) * 0.72
        p.life = p.maxLife
        p.vx = (Math.random() - 0.5) * 0.9
        p.vz = (Math.random() - 0.5) * 0.9
      }

      for (let i = 0; i < DUST_COUNT; i++) {
        const p = dustState.current[i]
        if (p.life > 0) {
          p.life -= dt
          p.x += p.vx * dt
          p.z += p.vz * dt
          p.y += dt * 0.7
          const s = Math.max(0.01, (p.life / p.maxLife) * (isBoosting ? 0.45 : 0.32))
          dummy.current.position.set(p.x, p.y, p.z)
          dummy.current.scale.setScalar(s)
        } else {
          dummy.current.position.set(0, -30, 0)
          dummy.current.scale.setScalar(0.001)
        }
        dummy.current.updateMatrix()
        dustMeshRef.current.setMatrixAt(i, dummy.current.matrix)
      }
      dustMeshRef.current.instanceMatrix.needsUpdate = true
    }

    // Responsive camera follow + boost FOV punch
    const isPortrait = state.size.width < state.size.height
    const offsetY = isPortrait ? 10.2 : 8.4
    const offsetZ = isPortrait ? 15.6 : 12.6
    const desiredCam = new THREE.Vector3(curPos.x, curPos.y + offsetY, curPos.z + offsetZ)
    state.camera.position.lerp(desiredCam, Math.min(1, dt * 4.8))
    state.camera.lookAt(curPos.x, curPos.y + 0.7, curPos.z - (isPortrait ? 0.6 : 0))

    if (state.camera instanceof THREE.PerspectiveCamera) {
      const targetFov = isBoosting ? 54 : 46
      if (Math.abs(state.camera.fov - targetFov) > 0.05) {
        state.camera.fov = THREE.MathUtils.lerp(state.camera.fov, targetFov, dt * 6)
        state.camera.updateProjectionMatrix()
      }
    }

    // Update live telemetry ref for GrassField, TireTracks, and Minimap
    telemetryRef.current.x = curPos.x
    telemetryRef.current.y = curPos.y
    telemetryRef.current.z = curPos.z
    telemetryRef.current.yaw = yawRef.current
    telemetryRef.current.speed = horizSpeed

    // Zone proximity detection
    let detectedZone: string | null = null
    for (const z of ZONES) {
      const dist = Math.hypot(curPos.x - z.position[0], curPos.z - z.position[2])
      if (dist <= z.radius) {
        detectedZone = z.id
        break
      }
    }
    if (detectedZone !== lastZoneRef.current) {
      lastZoneRef.current = detectedZone
      onZoneChange(detectedZone)
      if (detectedZone) {
        soundEngine.playZoneChime()
      }
    }
  })

  return (
    <>
      <RigidBody
        ref={bodyRef}
        position={[0, 1.3, 4.5]}
        colliders="cuboid"
        mass={1.3}
        linearDamping={0.45}
        enabledRotations={[false, false, false]}
      >
        <group ref={yawGroupRef}>
          <group ref={chassisTiltRef}>
            {/* Skid Chassis Plate */}
            <mesh castShadow position={[0, 0.3, 0]}>
              <boxGeometry args={[1.5, 0.18, 2.35]} />
              <meshStandardMaterial color="#18222a" roughness={0.65} metalness={0.35} />
            </mesh>
            {/* Front & Rear Off-road Bumpers */}
            <mesh castShadow position={[0, 0.36, 1.18]}>
              <boxGeometry args={[1.6, 0.2, 0.18]} />
              <meshStandardMaterial color="#0f172a" roughness={0.6} />
            </mesh>
            <mesh castShadow position={[0, 0.36, -1.18]}>
              <boxGeometry args={[1.6, 0.2, 0.18]} />
              <meshStandardMaterial color="#0f172a" roughness={0.6} />
            </mesh>
            {/* Sculpted Terracotta-Amber Body */}
            <mesh castShadow position={[0, 0.58, 0]}>
              <boxGeometry args={[1.56, 0.44, 2.18]} />
              <meshStandardMaterial color="#e7a95b" roughness={0.32} metalness={0.14} />
            </mesh>
            {/* Tinted Cabin + Roof Rack */}
            <mesh castShadow position={[0, 0.98, -0.14]}>
              <boxGeometry args={[1.22, 0.44, 1.2]} />
              <meshStandardMaterial color="#1e293b" roughness={0.22} metalness={0.45} />
            </mesh>
            <mesh castShadow position={[0, 1.24, -0.18]}>
              <boxGeometry args={[1.05, 0.08, 0.92]} />
              <meshStandardMaterial color="#475569" roughness={0.5} />
            </mesh>
            {/* Rear Spare Wheel */}
            <mesh castShadow position={[0, 0.66, -1.18]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.3, 0.3, 0.18, 14]} />
              <meshStandardMaterial color="#0f172a" roughness={0.85} />
            </mesh>
            {/* Whip Antenna */}
            <mesh ref={antennaRef} position={[-0.58, 1.35, -0.82]}>
              <cylinderGeometry args={[0.02, 0.03, 0.95, 6]} />
              <meshStandardMaterial color="#e2e8f0" />
            </mesh>
            {/* Headlights (+Z forward) */}
            {[-0.48, 0.48].map((hx, idx) => (
              <mesh key={idx} position={[hx, 0.58, 1.12]}>
                <boxGeometry args={[0.26, 0.14, 0.06]} />
                <meshStandardMaterial color="#fffbeb" emissive="#fde68a" emissiveIntensity={1.6} />
              </mesh>
            ))}
            {/* Dynamic Brake Light Strip */}
            <mesh position={[0, 0.6, -1.12]}>
              <boxGeometry args={[1.02, 0.1, 0.05]} />
              <meshStandardMaterial
                ref={brakeLightMatRef}
                color="#ff5c58"
                emissive="#ff3b30"
                emissiveIntensity={1.0}
              />
            </mesh>
            {/* Left & Right Amber Turn Blinkers */}
            <mesh position={[-0.72, 0.6, -1.12]}>
              <boxGeometry args={[0.14, 0.1, 0.06]} />
              <meshStandardMaterial ref={leftBlinkerMatRef} color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.1} />
            </mesh>
            <mesh position={[0.72, 0.6, -1.12]}>
              <boxGeometry args={[0.14, 0.1, 0.06]} />
              <meshStandardMaterial ref={rightBlinkerMatRef} color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.1} />
            </mesh>
            {/* Twin Boost Exhaust Plumes */}
            <mesh ref={exhaustLeftRef} position={[-0.42, 0.42, -1.35]} rotation={[Math.PI / 2, 0, 0]} scale={0.01}>
              <coneGeometry args={[0.16, 0.72, 10]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.88} />
            </mesh>
            <mesh ref={exhaustRightRef} position={[0.42, 0.42, -1.35]} rotation={[Math.PI / 2, 0, 0]} scale={0.01}>
              <coneGeometry args={[0.16, 0.72, 10]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.88} />
            </mesh>

            {/* Front Steerable Tires */}
            <group ref={frontSteerLeftRef} position={[-0.88, 0.3, 0.72]}>
              <mesh
                ref={(el) => {
                  wheelRefs.current[0] = el
                }}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[0.32, 0.32, 0.28, 16]} />
                <meshStandardMaterial color="#0b1116" roughness={0.85} />
              </mesh>
            </group>
            <group ref={frontSteerRightRef} position={[0.88, 0.3, 0.72]}>
              <mesh
                ref={(el) => {
                  wheelRefs.current[1] = el
                }}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[0.32, 0.32, 0.28, 16]} />
                <meshStandardMaterial color="#0b1116" roughness={0.85} />
              </mesh>
            </group>

            {/* Rear Fixed-Axis Tires */}
            {[
              [-0.88, 0.3, -0.72],
              [0.88, 0.3, -0.72],
            ].map((p, idx) => (
              <mesh
                key={idx}
                ref={(el) => {
                  wheelRefs.current[idx + 2] = el
                }}
                position={p as [number, number, number]}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[0.32, 0.32, 0.28, 16]} />
                <meshStandardMaterial color="#0b1116" roughness={0.85} />
              </mesh>
            ))}
          </group>
        </group>
      </RigidBody>

      {/* Instanced Sand/Dust Particle Pool */}
      {!lowPower && (
        <instancedMesh ref={dustMeshRef} args={[undefined, undefined, DUST_COUNT]}>
          <dodecahedronGeometry args={[0.5, 0]} />
          <meshStandardMaterial color="#f2dfc1" roughness={0.95} transparent opacity={0.68} />
        </instancedMesh>
      )}
    </>
  )
}
