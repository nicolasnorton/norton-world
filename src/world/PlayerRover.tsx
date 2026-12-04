import { useFrame, useThree } from '@react-three/fiber'
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ZONES, type CameraMode, type TimeOfDay } from '../data/worldData'
import { soundEngine } from '../lib/soundEngine'
import { createRacingStripeTexture } from './proceduralTextures'

function lerpAngle(from: number, to: number, t: number) {
  let diff = to - from
  while (diff > Math.PI) diff -= Math.PI * 2
  while (diff < -Math.PI) diff += Math.PI * 2
  let next = from + diff * t
  while (next > Math.PI) next -= Math.PI * 2
  while (next < -Math.PI) next += Math.PI * 2
  return next
}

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
  timeOfDay: TimeOfDay
  cameraMode: CameraMode
  touchInputRef: React.MutableRefObject<TouchVector>
  boostRef: React.MutableRefObject<boolean>
  hopTriggerRef?: React.MutableRefObject<boolean>
  telemetryRef: React.MutableRefObject<RoverTelemetry>
  onZoneChange: (zoneId: string | null) => void
  onCycleCameraMode?: () => void
  onSecretFound?: (id: string, title: string) => void
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 62)
    grad.addColorStop(0, 'rgba(10, 14, 18, 0.85)')
    grad.addColorStop(0.55, 'rgba(10, 14, 18, 0.42)')
    grad.addColorStop(1, 'rgba(10, 14, 18, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createLicensePlateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 48
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#fef3c7'
    ctx.fillRect(0, 0, 128, 48)
    ctx.strokeStyle = '#92400e'
    ctx.lineWidth = 4
    ctx.strokeRect(3, 3, 122, 42)
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 22px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('NORTON', 64, 25)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const TREAD_ANGLES = Array.from({ length: 8 }, (_, i) => (i * Math.PI * 2) / 8)
const SPOKE_ANGLES = Array.from({ length: 5 }, (_, i) => (i * Math.PI * 2) / 5)

function OffRoadWheelAssembly({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      {/* Chunky Off-Road Rubber Tire */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.3, 18]} />
        <meshStandardMaterial color="#0b1116" roughness={0.86} />
      </mesh>
      {/* 8 Radial Tread Lug Blocks (visible wheel spin) */}
      {TREAD_ANGLES.map((angle, idx) => (
        <mesh
          key={`lug-${idx}`}
          position={[0, Math.cos(angle) * 0.345, Math.sin(angle) * 0.345]}
          rotation={[angle, 0, 0]}
        >
          <boxGeometry args={[0.26, 0.036, 0.075]} />
          <meshStandardMaterial color="#18212b" roughness={0.92} />
        </mesh>
      ))}
      {/* Inner Brake Rotor + Red Caliper Glimpse */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.2, 0.2, 0.305, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.08, 0.06]}>
        <boxGeometry args={[0.28, 0.1, 0.09]} />
        <meshStandardMaterial color="#dc2626" roughness={0.35} metalness={0.25} />
      </mesh>
      {/* Deep-Dish Brushed Alloy 5-Spoke Star Rim (both sides) */}
      {[-0.145, 0.145].map((sideX, sIdx) => (
        <group key={`rim-${sIdx}`} position={[sideX, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <torusGeometry args={[0.195, 0.022, 8, 18]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.78} roughness={0.22} />
          </mesh>
          {SPOKE_ANGLES.map((a, idx) => (
            <mesh
              key={`spoke-${idx}`}
              position={[Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0]}
              rotation={[0, 0, a]}
            >
              <boxGeometry args={[0.17, 0.038, 0.024]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.78} roughness={0.24} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Center Hub & Bronze Axle Nut */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.072, 0.072, 0.325, 12]} />
        <meshStandardMaterial color="#d97706" metalness={0.7} roughness={0.28} />
      </mesh>
    </group>
  )
}

const DUST_COUNT = 22

export function PlayerRover({
  teleportTarget,
  onTeleportComplete,
  paused,
  lowPower,
  timeOfDay,
  cameraMode,
  touchInputRef,
  boostRef,
  hopTriggerRef,
  telemetryRef,
  onZoneChange,
  onCycleCameraMode,
  onSecretFound,
}: PlayerRoverProps) {
  const { gl } = useThree()
  const bodyRef = useRef<RapierRigidBody>(null)
  const chassisTiltRef = useRef<THREE.Group>(null)
  const yawGroupRef = useRef<THREE.Group>(null)
  const contactShadowRef = useRef<THREE.Mesh>(null)
  const hornRingRef = useRef<THREE.Mesh>(null)
  const antennaRef = useRef<THREE.Group>(null)
  const flagRef = useRef<THREE.Mesh>(null)
  const brakeLightMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const leftBlinkerMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const rightBlinkerMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const exhaustLeftRef = useRef<THREE.Mesh>(null)
  const exhaustRightRef = useRef<THREE.Mesh>(null)
  const frontSteerLeftRef = useRef<THREE.Group>(null)
  const frontSteerRightRef = useRef<THREE.Group>(null)
  const wheelRefs = useRef<(THREE.Group | null)[]>([])
  const dustMeshRef = useRef<THREE.InstancedMesh>(null)

  const contactShadowTex = useMemo(() => createContactShadowTexture(), [])
  const plateTex = useMemo(() => createLicensePlateTexture(), [])
  const stripeTex = useMemo(() => createRacingStripeTexture(), [])
  useEffect(() => {
    return () => {
      contactShadowTex.dispose()
      plateTex.dispose()
      stripeTex.dispose()
    }
  }, [contactShadowTex, plateTex, stripeTex])

  const dustState = useRef(
    Array.from({ length: DUST_COUNT }, () => ({
      x: 0,
      y: -20,
      z: 0,
      life: 0,
      maxLife: 0.48,
      vx: 0,
      vz: 0,
    }))
  )
  const dustCursor = useRef(0)
  const dustCooldown = useRef(0)
  const hopCooldown = useRef(0)
  const coyoteTimerRef = useRef(0)
  const jumpBufferedRef = useRef(0)
  const jumpSustainRef = useRef(0)
  const jumpCutAppliedRef = useRef(false)
  const prevStepVelYRef = useRef(0)
  const prevHopHeldRef = useRef(false)
  const dummy = useRef(new THREE.Object3D())

  const keys = useRef<Record<string, boolean>>({})
  const yawRef = useRef(Math.PI)
  const steerAngleRef = useRef(0)
  const lastZoneRef = useRef<string | null>('courtyard')
  const discoveredRef = useRef<Set<string>>(new Set())

  // Vertical landing bounce & horn pulse refs
  const prevVelYRef = useRef(0)
  const bounceYRef = useRef(0)
  const bounceVelRef = useRef(0)
  const hornPulseRef = useRef(0)

  // Spherical Chase + Temporary Mouse Orbit/Zoom State
  const followYawRef = useRef(0)
  const orbitYawOffsetRef = useRef(0)
  const orbitPitchOffsetRef = useRef(0)
  const zoomOffsetRef = useRef(0)
  const isPointerDownRef = useRef(false)
  const isDraggingRef = useRef(false)
  const dragDistanceRef = useRef(0)
  const orbitIdleTimerRef = useRef(0)
  const lastPointerRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const dom = gl.domElement
    const onPointerDown = (e: PointerEvent) => {
      if (paused) return
      isPointerDownRef.current = true
      isDraggingRef.current = false
      dragDistanceRef.current = 0
      lastPointerRef.current = { x: e.clientX, y: e.clientY }
    }
    const onPointerMove = (e: PointerEvent) => {
      if (!isPointerDownRef.current || paused) return
      const dx = e.clientX - lastPointerRef.current.x
      const dy = e.clientY - lastPointerRef.current.y
      lastPointerRef.current = { x: e.clientX, y: e.clientY }
      dragDistanceRef.current += Math.hypot(dx, dy)
      if (dragDistanceRef.current < 4 && !isDraggingRef.current) return
      isDraggingRef.current = true
      orbitIdleTimerRef.current = 0
      orbitYawOffsetRef.current -= dx * 0.0058
      while (orbitYawOffsetRef.current > Math.PI) orbitYawOffsetRef.current -= Math.PI * 2
      while (orbitYawOffsetRef.current < -Math.PI) orbitYawOffsetRef.current += Math.PI * 2
      orbitPitchOffsetRef.current = THREE.MathUtils.clamp(
        orbitPitchOffsetRef.current + dy * 0.0045,
        -0.35,
        0.55
      )
    }
    const onPointerUp = () => {
      isPointerDownRef.current = false
      isDraggingRef.current = false
    }
    const onWheel = (e: WheelEvent) => {
      if (paused) return
      e.preventDefault()
      orbitIdleTimerRef.current = 0
      zoomOffsetRef.current = THREE.MathUtils.clamp(zoomOffsetRef.current + e.deltaY * 0.012, -5.5, 11)
    }
    const onDblClick = () => {
      orbitYawOffsetRef.current = 0
      orbitPitchOffsetRef.current = 0
      zoomOffsetRef.current = 0
    }
    const onContextMenu = (e: MouseEvent) => e.preventDefault()

    dom.addEventListener('pointerdown', onPointerDown)
    dom.addEventListener('wheel', onWheel, { passive: false })
    dom.addEventListener('dblclick', onDblClick)
    dom.addEventListener('contextmenu', onContextMenu)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown)
      dom.removeEventListener('wheel', onWheel)
      dom.removeEventListener('dblclick', onDblClick)
      dom.removeEventListener('contextmenu', onContextMenu)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
    }
  }, [gl, paused])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return
      }
      if (e.code === 'Space' && !paused) {
        e.preventDefault()
        if (!e.repeat) {
          jumpBufferedRef.current = 0.14
        }
      }
      keys.current[e.code] = true
      if (e.code === 'KeyR' && bodyRef.current && !paused) {
        bodyRef.current.setTranslation({ x: 0, y: 1.5, z: 4.5 }, true)
        bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true)
      }
      if (e.code === 'KeyC' && !paused) {
        orbitYawOffsetRef.current = 0
        orbitPitchOffsetRef.current = 0
        zoomOffsetRef.current = 0
      }
      if (e.code === 'KeyV' && !e.repeat && !paused) {
        onCycleCameraMode?.()
      }
      if (e.code === 'KeyH' && !e.repeat && !paused) {
        soundEngine.playHorn()
        hornPulseRef.current = 1
        bounceVelRef.current = 1.9
      }
    }
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false
    }
    const clearKeys = () => {
      keys.current = {}
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clearKeys)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clearKeys)
    }
  }, [paused, onCycleCameraMode])

  useEffect(() => {
    if (!teleportTarget || !bodyRef.current) return
    bodyRef.current.setTranslation(
      { x: teleportTarget[0], y: 1.4, z: teleportTarget[2] + 3.2 },
      true
    )
    bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true)
    yawRef.current = Math.PI
    followYawRef.current = 0
    orbitYawOffsetRef.current = 0
    orbitPitchOffsetRef.current = 0
    zoomOffsetRef.current = 0
    onTeleportComplete()
  }, [teleportTarget, onTeleportComplete])

  useFrame((state, delta) => {
    const body = bodyRef.current
    if (!body) return

    const dt = Math.min(delta, 0.05)
    hopCooldown.current = Math.max(0, hopCooldown.current - dt)
    coyoteTimerRef.current = Math.max(0, coyoteTimerRef.current - dt)
    jumpBufferedRef.current = Math.max(0, jumpBufferedRef.current - dt)
    let isBoosting = false
    let isBraking = false
    let isDriving = false
    let turnDelta = 0

    const vel = body.linvel()
    const accelY = dt > 0.0005 ? (vel.y - prevStepVelYRef.current) / dt : 0
    prevStepVelYRef.current = vel.y

    // Grounded if vertical acceleration shows normal-force support (works on hills, bridges, ramps)
    if (hopCooldown.current <= 0 && Math.abs(vel.y) < 3.2 && accelY > -10.5) {
      coyoteTimerRef.current = 0.12
    }

    if (!paused) {
      const touchX = touchInputRef.current.x
      const touchY = touchInputRef.current.y
      const touchLen = Math.hypot(touchX, touchY)

      const kbUp = keys.current['KeyW'] || keys.current['ArrowUp']
      const kbDown = keys.current['KeyS'] || keys.current['ArrowDown']
      const kbLeft = keys.current['KeyA'] || keys.current['ArrowLeft']
      const kbRight = keys.current['KeyD'] || keys.current['ArrowRight']
      const kbThrottle = (kbUp ? 1 : 0) - (kbDown ? 1 : 0)
      const kbSteer = (kbLeft ? 1 : 0) - (kbRight ? 1 : 0)

      isBoosting =
        boostRef.current ||
        Boolean(keys.current['ShiftLeft'] || keys.current['ShiftRight'])

      const hopHeld = Boolean(keys.current['Space'] || hopTriggerRef?.current)
      const hopJustPressed = hopHeld && !prevHopHeldRef.current
      const hopJustReleased = !hopHeld && prevHopHeldRef.current
      prevHopHeldRef.current = hopHeld

      if (hopJustPressed) {
        jumpBufferedRef.current = 0.14
      }

      // Compute variable-height jump vertical velocity first so horizontal updates preserve nextVelY
      let nextVelY = vel.y

      if (jumpBufferedRef.current > 0 && coyoteTimerRef.current > 0 && hopCooldown.current <= 0) {
        hopCooldown.current = 0.25
        coyoteTimerRef.current = 0
        jumpBufferedRef.current = 0
        jumpSustainRef.current = 0.34
        jumpCutAppliedRef.current = false
        bounceVelRef.current = 2.2
        nextVelY = 12.8
      } else if (hopHeld && jumpSustainRef.current > 0 && nextVelY > 0) {
        // Long press extends upward hang-time & peak height (~6m vs ~2m short tap)
        const sustainSlice = Math.min(dt, jumpSustainRef.current)
        jumpSustainRef.current -= sustainSlice
        nextVelY += 13.5 * sustainSlice
      } else if (hopJustReleased && nextVelY > 4.4 && !jumpCutAppliedRef.current) {
        // Short press cuts residual upward momentum immediately upon Space release
        jumpSustainRef.current = 0
        jumpCutAppliedRef.current = true
        nextVelY = Math.min(nextVelY * 0.48, 5.4)
      }

      const maxSpeed = isBoosting ? 29.0 : 18.0
      const horizNow = Math.hypot(vel.x, vel.z)
      let nextVx = vel.x
      let nextVz = vel.z

      if (cameraMode === 'isometric' || touchLen > 0.08) {
        // Screen/camera-relative directional controls for Isometric diorama & Mobile thumbstick
        let mx = touchX
        let mz = touchY
        if (cameraMode === 'isometric') {
          if (kbUp) mz -= 1
          if (kbDown) mz += 1
          if (kbLeft) mx -= 1
          if (kbRight) mx += 1
        }
        const len = Math.hypot(mx, mz)
        if (len > 0.06) {
          isDriving = true
          const clampedMag = Math.min(1, len)
          const inX = mx / len
          const inZ = mz / len
          const activeYaw =
            cameraMode === 'isometric'
              ? orbitYawOffsetRef.current
              : followYawRef.current + orbitYawOffsetRef.current
          const cosY = Math.cos(activeYaw)
          const sinY = Math.sin(activeYaw)
          const nx = inX * cosY + inZ * sinY
          const nz = -inX * sinY + inZ * cosY

          const targetSpeed = maxSpeed * clampedMag
          nextVx = THREE.MathUtils.lerp(vel.x, nx * targetSpeed, Math.min(1, dt * 8.5))
          nextVz = THREE.MathUtils.lerp(vel.z, nz * targetSpeed, Math.min(1, dt * 8.5))

          const targetYaw = Math.atan2(nx, nz)
          let diff = targetYaw - yawRef.current
          while (diff > Math.PI) diff -= Math.PI * 2
          while (diff < -Math.PI) diff += Math.PI * 2
          turnDelta = diff
          yawRef.current = lerpAngle(yawRef.current, targetYaw, Math.min(1, dt * 10))
        } else {
          isBraking = horizNow > 1.2
          const damp = Math.exp(-6.5 * dt)
          nextVx = vel.x * damp
          nextVz = vel.z * damp
        }
      } else {
        // Natural car steering in Chase, Hood, and Cinematic modes
        const speedRatio = Math.min(1, horizNow / maxSpeed)
        if (kbSteer !== 0) {
          const steerDir = kbThrottle < 0 ? -1 : 1
          const turnRate = 2.55 * Math.max(0.58, 0.58 + 0.42 * speedRatio)
          yawRef.current += kbSteer * steerDir * turnRate * dt
          while (yawRef.current > Math.PI) yawRef.current -= Math.PI * 2
          while (yawRef.current < -Math.PI) yawRef.current += Math.PI * 2
          turnDelta = kbSteer * 0.68
        }

        const fwdX = Math.sin(yawRef.current)
        const fwdZ = Math.cos(yawRef.current)
        if (kbThrottle !== 0 || kbSteer !== 0) {
          isDriving = true
          const signedTarget =
            kbThrottle > 0
              ? maxSpeed
              : kbThrottle < 0
                ? -maxSpeed * 0.62
                : maxSpeed * 0.46
          nextVx = THREE.MathUtils.lerp(vel.x, fwdX * signedTarget, Math.min(1, dt * 7.6))
          nextVz = THREE.MathUtils.lerp(vel.z, fwdZ * signedTarget, Math.min(1, dt * 7.6))
          if (kbThrottle < 0 && vel.x * fwdX + vel.z * fwdZ > 1.2) {
            isBraking = true
          }
        } else {
          isBraking = horizNow > 1.2
          const damp = Math.exp(-6.5 * dt)
          nextVx = vel.x * damp
          nextVz = vel.z * damp
        }
      }

      body.setLinvel({ x: nextVx, y: nextVelY, z: nextVz }, true)
    }

    const curPos = body.translation()
    const curVel = body.linvel()
    const horizSpeed = Math.hypot(curVel.x, curVel.z)

    // Landing suspension squash/bounce (works on ground and bridges)
    if (curVel.y - prevVelYRef.current > 4.2 && Math.abs(curVel.y) < 3.5) {
      bounceVelRef.current = -2.6
    }
    prevVelYRef.current = curVel.y
    bounceVelRef.current += -bounceYRef.current * 42 * dt
    bounceVelRef.current *= Math.exp(-8.5 * dt)
    bounceYRef.current = THREE.MathUtils.clamp(bounceYRef.current + bounceVelRef.current * dt, -0.14, 0.14)

    // Auto-respawn if the rover plunges off the beach or pier
    if (curPos.y < -2.2) {
      body.setTranslation({ x: 0, y: 1.5, z: 4.5 }, true)
      body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    }

    soundEngine.updateEngine(horizSpeed / 18.0, isBoosting)

    // Front wheel steering pivot + dynamic chassis roll/pitch/suspension bounce
    const targetSteer = THREE.MathUtils.clamp(turnDelta * 0.65, -0.45, 0.45)
    steerAngleRef.current = THREE.MathUtils.lerp(steerAngleRef.current, targetSteer, dt * 12)
    if (frontSteerLeftRef.current) frontSteerLeftRef.current.rotation.y = steerAngleRef.current
    if (frontSteerRightRef.current) frontSteerRightRef.current.rotation.y = steerAngleRef.current

    if (yawGroupRef.current) {
      yawGroupRef.current.rotation.y = yawRef.current
    }
    if (chassisTiltRef.current) {
      const targetRoll = THREE.MathUtils.clamp(-turnDelta * 0.16, -0.14, 0.14)
      const targetPitch = isBoosting ? -0.072 : isBraking ? 0.068 : -horizSpeed * 0.0028
      chassisTiltRef.current.rotation.z = THREE.MathUtils.lerp(chassisTiltRef.current.rotation.z, targetRoll, dt * 8)
      chassisTiltRef.current.rotation.x = THREE.MathUtils.lerp(chassisTiltRef.current.rotation.x, targetPitch, dt * 8)
      chassisTiltRef.current.position.y = bounceYRef.current
    }
    if (antennaRef.current) {
      antennaRef.current.rotation.x = -Math.min(0.48, horizSpeed * 0.026)
    }
    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(state.clock.elapsedTime * (8 + horizSpeed * 0.8)) * 0.35
    }
    if (brakeLightMatRef.current) {
      brakeLightMatRef.current.emissiveIntensity = isBraking ? 3.2 : 1.0
    }

    // Dynamic blinkers when turning sharply
    const blinkPulse = Math.sin(state.clock.elapsedTime * 18) > 0 ? 2.4 : 0.1
    if (leftBlinkerMatRef.current) {
      leftBlinkerMatRef.current.emissiveIntensity = turnDelta > 0.14 ? blinkPulse : 0.1
    }
    if (rightBlinkerMatRef.current) {
      rightBlinkerMatRef.current.emissiveIntensity = turnDelta < -0.14 ? blinkPulse : 0.1
    }

    // Horn acoustic pulse ring
    if (hornRingRef.current) {
      if (hornPulseRef.current > 0.01) {
        hornPulseRef.current = Math.max(0, hornPulseRef.current - dt * 2.1)
        const prog = 1 - hornPulseRef.current
        const ringScale = 1 + prog * 3.8
        hornRingRef.current.visible = true
        hornRingRef.current.position.set(curPos.x, 0.16, curPos.z)
        hornRingRef.current.scale.set(ringScale, ringScale, 1)
        const mat = hornRingRef.current.material as THREE.MeshBasicMaterial
        mat.opacity = hornPulseRef.current * 0.85
      } else {
        hornRingRef.current.visible = false
      }
    }

    // Twin boost exhaust plumes
    const plumeScale = isBoosting ? 1.25 + Math.sin(state.clock.elapsedTime * 28) * 0.24 : 0.01
    if (exhaustLeftRef.current) exhaustLeftRef.current.scale.setScalar(plumeScale)
    if (exhaustRightRef.current) exhaustRightRef.current.scale.setScalar(plumeScale)

    // Spin wheels proportionally to speed
    for (const w of wheelRefs.current) {
      if (w) w.rotation.x += horizSpeed * dt * 1.15
    }

    // Grounded soft contact shadow tracks X/Z under rover and shrinks/fades during hops
    if (contactShadowRef.current) {
      const altitude = Math.max(0, curPos.y - 0.35)
      contactShadowRef.current.position.set(curPos.x, 0.08, curPos.z)
      contactShadowRef.current.rotation.set(-Math.PI / 2, 0, yawRef.current)
      const spread = 1 + altitude * 0.2
      contactShadowRef.current.scale.set(spread, spread, 1)
      const mat = contactShadowRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = THREE.MathUtils.clamp(0.48 - altitude * 0.15, 0.08, 0.48)
    }

    // Dust trail particles
    if (!lowPower && dustMeshRef.current) {
      dustCooldown.current -= dt
      if (horizSpeed > 3.2 && curPos.y < 1.6 && dustCooldown.current <= 0) {
        dustCooldown.current = isBoosting ? 0.024 : 0.048
        const idx = dustCursor.current % DUST_COUNT
        dustCursor.current += 1
        const p = dustState.current[idx]
        const backX = -Math.sin(yawRef.current) * 1.25
        const backZ = -Math.cos(yawRef.current) * 1.25
        p.x = curPos.x + backX + (Math.random() - 0.5) * 0.78
        p.y = Math.max(0.16, curPos.y + 0.14)
        p.z = curPos.z + backZ + (Math.random() - 0.5) * 0.78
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
          const s = Math.max(0.01, (p.life / p.maxLife) * (isBoosting ? 0.46 : 0.32))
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

    // Smooth chase follow yaw + auto-return temporary mouse orbit offsets after inactivity
    followYawRef.current = lerpAngle(followYawRef.current, yawRef.current + Math.PI, Math.min(1, dt * 4.8))
    if (!isPointerDownRef.current) {
      orbitIdleTimerRef.current += dt
      const shouldReturn =
        (isDriving && orbitIdleTimerRef.current > 0.55) ||
        orbitIdleTimerRef.current > 2.4
      if (shouldReturn) {
        orbitYawOffsetRef.current = lerpAngle(orbitYawOffsetRef.current, 0, Math.min(1, dt * 2.4))
        orbitPitchOffsetRef.current = THREE.MathUtils.lerp(orbitPitchOffsetRef.current, 0, Math.min(1, dt * 2.4))
        zoomOffsetRef.current = THREE.MathUtils.lerp(zoomOffsetRef.current, 0, Math.min(1, dt * 2.0))
      }
    }

    // 4-Mode Camera Follow + Temporary Mouse Orbit/Zoom + Boost FOV Punch
    const isPortrait = state.size.width < state.size.height
    const fwdX = Math.sin(yawRef.current)
    const fwdZ = Math.cos(yawRef.current)
    const targetLook = new THREE.Vector3(curPos.x, curPos.y + 0.9, curPos.z)
    const desiredCam = new THREE.Vector3()
    let camLerp = isDraggingRef.current ? 1 : Math.min(1, dt * 6.5)

    if (cameraMode === 'hood') {
      desiredCam.set(
        curPos.x + fwdX * 0.48,
        curPos.y + 1.56,
        curPos.z + fwdZ * 0.48
      )
      const lookYaw = yawRef.current + THREE.MathUtils.clamp(orbitYawOffsetRef.current, -1.35, 1.35)
      const lookPitch = THREE.MathUtils.clamp(orbitPitchOffsetRef.current, -0.32, 0.32)
      targetLook.set(
        desiredCam.x + Math.sin(lookYaw) * 14,
        desiredCam.y - 1.15 - lookPitch * 6,
        desiredCam.z + Math.cos(lookYaw) * 14
      )
      camLerp = 0.88
    } else if (cameraMode === 'isometric') {
      const camYaw = orbitYawOffsetRef.current
      const pitch = THREE.MathUtils.clamp(0.62 + orbitPitchOffsetRef.current, 0.32, 1.05)
      const dist = THREE.MathUtils.clamp((isPortrait ? 21.0 : 18.2) + zoomOffsetRef.current, 9.0, 32.0)
      const horizDist = Math.cos(pitch) * dist
      const vertHeight = Math.sin(pitch) * dist
      desiredCam.set(
        targetLook.x + Math.sin(camYaw) * horizDist,
        targetLook.y + vertHeight,
        targetLook.z + Math.cos(camYaw) * horizDist
      )
    } else if (cameraMode === 'cinematic') {
      const sweep = Math.sin(state.clock.elapsedTime * 0.35) * 0.58
      const camYaw = followYawRef.current + sweep + orbitYawOffsetRef.current
      const pitch = THREE.MathUtils.clamp(0.24 + orbitPitchOffsetRef.current, 0.14, 0.72)
      const dist = THREE.MathUtils.clamp((isPortrait ? 12.6 : 10.6) + zoomOffsetRef.current, 6.2, 22.0)
      const horizDist = Math.cos(pitch) * dist
      const vertHeight = Math.sin(pitch) * dist
      targetLook.set(curPos.x + fwdX * 2.0, curPos.y + 1.05, curPos.z + fwdZ * 2.0)
      desiredCam.set(
        targetLook.x + Math.sin(camYaw) * horizDist,
        targetLook.y + vertHeight,
        targetLook.z + Math.cos(camYaw) * horizDist
      )
      if (!isDraggingRef.current) camLerp = Math.min(1, dt * 4.5)
    } else {
      // Default 'chase': smoothly follows behind the car with a gentle ~14° horizon angle
      const camYaw = followYawRef.current + orbitYawOffsetRef.current
      const pitch = THREE.MathUtils.clamp(0.24 + orbitPitchOffsetRef.current, 0.14, 0.96)
      const dist = THREE.MathUtils.clamp((isPortrait ? 15.6 : 13.6) + zoomOffsetRef.current, 6.5, 26.0)
      const horizDist = Math.cos(pitch) * dist
      const vertHeight = Math.sin(pitch) * dist
      targetLook.set(curPos.x + fwdX * 0.6, curPos.y + 1.15, curPos.z + fwdZ * 0.6)
      desiredCam.set(
        targetLook.x + Math.sin(camYaw) * horizDist,
        targetLook.y + vertHeight,
        targetLook.z + Math.cos(camYaw) * horizDist
      )
    }

    state.camera.position.lerp(desiredCam, camLerp)
    state.camera.lookAt(targetLook)

    if (state.camera instanceof THREE.PerspectiveCamera) {
      const baseFov = cameraMode === 'hood' ? 58 : cameraMode === 'cinematic' ? 50 : 46
      const targetFov = isBoosting ? baseFov + 8 : baseFov
      if (Math.abs(state.camera.fov - targetFov) > 0.05) {
        state.camera.fov = THREE.MathUtils.lerp(state.camera.fov, targetFov, dt * 6)
        state.camera.updateProjectionMatrix()
      }
    }

    // Update live telemetry ref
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

    // Easter egg proximity detection
    if (onSecretFound) {
      if (
        !discoveredRef.current.has('stunt-ring') &&
        curPos.y > 1.35 &&
        Math.hypot(curPos.x - 13.4, curPos.y - 2.8, curPos.z - 9.6) < 2.8
      ) {
        discoveredRef.current.add('stunt-ring')
        onSecretFound('stunt-ring', 'Stunt Ring Cleared!')
      }
      if (
        !discoveredRef.current.has('pier-espresso') &&
        Math.hypot(curPos.x - 0, curPos.z - 110.5) < 3.0
      ) {
        discoveredRef.current.add('pier-espresso')
        onSecretFound('pier-espresso', 'Pier Espresso Found!')
      }
    }
  })

  const beamOpacity = timeOfDay === 'twilight' ? 0.18 : 0.05

  return (
    <>
      <RigidBody
        ref={bodyRef}
        position={[0, 1.3, 4.5]}
        colliders={false}
        mass={1.35}
        linearDamping={0.45}
        enabledRotations={[false, false, false]}
      >
        <CuboidCollider args={[0.92, 0.56, 1.28]} position={[0, 0.62, 0]} />
        <group ref={yawGroupRef}>
          <group ref={chassisTiltRef}>
            {/* Armored Skid Chassis & Angled Front Bash-Plate */}
            <mesh castShadow position={[0, 0.3, 0]}>
              <boxGeometry args={[1.52, 0.18, 2.42]} />
              <meshStandardMaterial color="#141c24" roughness={0.62} metalness={0.38} />
            </mesh>
            <mesh castShadow position={[0, 0.28, 1.24]} rotation={[-0.42, 0, 0]}>
              <boxGeometry args={[1.18, 0.08, 0.38]} />
              <meshStandardMaterial color="#475569" roughness={0.42} metalness={0.65} />
            </mesh>

            {/* Side Rock-Slider Running Boards */}
            {[-0.84, 0.84].map((rx, idx) => (
              <mesh key={`slider-${idx}`} castShadow position={[rx, 0.25, 0]}>
                <boxGeometry args={[0.16, 0.08, 1.1]} />
                <meshStandardMaterial color="#0f172a" roughness={0.55} metalness={0.4} />
              </mesh>
            ))}

            {/* 4 Visible Coil-Spring Suspension Struts */}
            {[
              [-0.7, 0.45, 0.72],
              [0.7, 0.45, 0.72],
              [-0.7, 0.45, -0.72],
              [0.7, 0.45, -0.72],
            ].map(([sx, sy, sz], idx) => (
              <group key={`strut-${idx}`} position={[sx, sy, sz]}>
                <mesh rotation={[0, 0, sx < 0 ? 0.22 : -0.22]}>
                  <cylinderGeometry args={[0.05, 0.05, 0.36, 8]} />
                  <meshStandardMaterial color="#dc2626" roughness={0.35} metalness={0.3} />
                </mesh>
                <mesh position={[0, 0.08, 0]}>
                  <cylinderGeometry args={[0.072, 0.072, 0.08, 8]} />
                  <meshStandardMaterial color="#fbbf24" metalness={0.65} roughness={0.3} />
                </mesh>
              </group>
            ))}

            {/* 4 Matte-Black Flared Wheel Fender Arches */}
            {[
              [-0.84, 0.62, 0.72],
              [0.84, 0.62, 0.72],
              [-0.84, 0.62, -0.72],
              [0.84, 0.62, -0.72],
            ].map((fp, idx) => (
              <mesh key={`fender-${idx}`} castShadow position={fp as [number, number, number]}>
                <boxGeometry args={[0.24, 0.12, 0.78]} />
                <meshStandardMaterial color="#111827" roughness={0.78} />
              </mesh>
            ))}

            {/* Sculpted Main Safari Body with Cream Retro Racing Stripes */}
            <mesh castShadow position={[0, 0.58, 0]}>
              <boxGeometry args={[1.56, 0.42, 2.24]} />
              <meshStandardMaterial map={stripeTex} roughness={0.26} metalness={0.16} />
            </mesh>
            {/* Raised Hood Power-Dome + Louvers + Silver Latches */}
            <mesh castShadow position={[0, 0.81, 0.76]}>
              <boxGeometry args={[1.02, 0.08, 0.72]} />
              <meshStandardMaterial color="#e7a95b" roughness={0.26} metalness={0.18} />
            </mesh>
            <mesh position={[0, 0.855, 0.72]}>
              <boxGeometry args={[0.58, 0.02, 0.3]} />
              <meshStandardMaterial color="#18222a" roughness={0.6} />
            </mesh>
            {[-0.46, 0.46].map((lx, idx) => (
              <mesh key={`latch-${idx}`} position={[lx, 0.79, 1.04]}>
                <boxGeometry args={[0.08, 0.04, 0.1]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
              </mesh>
            ))}
            {/* Door Handles */}
            {[-0.79, 0.79].map((dx, idx) => (
              <mesh key={`handle-${idx}`} position={[dx, 0.66, 0.02]}>
                <boxGeometry args={[0.03, 0.04, 0.18]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
              </mesh>
            ))}

            {/* Front Heavy Tubular Bullbar + Crimson Recovery Hooks + Winch */}
            <mesh castShadow position={[0, 0.36, 1.2]}>
              <boxGeometry args={[1.64, 0.18, 0.18]} />
              <meshStandardMaterial color="#0f172a" roughness={0.55} />
            </mesh>
            <group position={[0, 0.52, 1.28]}>
              <mesh castShadow position={[0, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.042, 0.042, 1.12, 8]} />
                <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.3} />
              </mesh>
              <mesh castShadow position={[0, -0.02, -0.02]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.09, 0.09, 0.36, 10]} />
                <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
              </mesh>
              {[-0.42, 0.42].map((bx, bIdx) => (
                <group key={bIdx} position={[bx, -0.04, -0.04]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[0.036, 0.036, 0.28, 8]} />
                    <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.3} />
                  </mesh>
                  <mesh position={[0, -0.14, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.06, 0.02, 6, 12]} />
                    <meshStandardMaterial color="#ef4444" roughness={0.35} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* Front Slatted Off-Road Grille + Twin LED Halo Headlights + Amber Markers */}
            <mesh position={[0, 0.58, 1.13]}>
              <boxGeometry args={[0.74, 0.24, 0.04]} />
              <meshStandardMaterial color="#0f172a" roughness={0.75} />
            </mesh>
            {[-0.22, -0.07, 0.07, 0.22].map((gx, idx) => (
              <mesh key={`slat-${idx}`} position={[gx, 0.58, 1.155]}>
                <boxGeometry args={[0.04, 0.2, 0.02]} />
                <meshStandardMaterial color="#334155" metalness={0.5} />
              </mesh>
            ))}
            {[-0.52, 0.52].map((hx, idx) => (
              <group key={`hl-${idx}`} position={[hx, 0.59, 1.14]}>
                <mesh>
                  <torusGeometry args={[0.11, 0.022, 8, 16]} />
                  <meshStandardMaterial color="#ffffff" emissive="#fef3c7" emissiveIntensity={1.6} />
                </mesh>
                <mesh>
                  <cylinderGeometry args={[0.095, 0.095, 0.04, 12]} />
                  <meshStandardMaterial color="#fffbeb" emissive="#fde68a" emissiveIntensity={1.35} />
                </mesh>
                {/* Headlight Beam Cone */}
                <mesh position={[0, -0.16, 1.65]} rotation={[-Math.PI / 2 - 0.1, 0, 0]}>
                  <coneGeometry args={[0.68, 3.2, 14, 1, true]} />
                  <meshBasicMaterial
                    color="#fef3c7"
                    transparent
                    opacity={beamOpacity}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
            ))}
            {[-0.72, 0.72].map((mx, idx) => (
              <mesh key={`marker-${idx}`} position={[mx, 0.59, 1.13]}>
                <boxGeometry args={[0.08, 0.14, 0.04]} />
                <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.85} />
              </mesh>
            ))}

            {/* Visible Interior Cabin: Bucket Seats, Dashboard, Steering Wheel, Roll Cage */}
            <group position={[0, 0.8, -0.16]}>
              {/* Twin Bucket Seats */}
              {[-0.3, 0.3].map((sx, idx) => (
                <group key={`seat-${idx}`} position={[sx, 0.14, -0.14]}>
                  <mesh>
                    <boxGeometry args={[0.36, 0.34, 0.1]} />
                    <meshStandardMaterial color="#1e293b" roughness={0.75} />
                  </mesh>
                  <mesh position={[0, 0.22, -0.02]}>
                    <boxGeometry args={[0.24, 0.14, 0.09]} />
                    <meshStandardMaterial color="#b45309" roughness={0.65} />
                  </mesh>
                </group>
              ))}
              {/* Dashboard & Steering Wheel */}
              <mesh position={[0, 0.12, 0.42]}>
                <boxGeometry args={[1.12, 0.18, 0.22]} />
                <meshStandardMaterial color="#0f172a" roughness={0.65} />
              </mesh>
              <mesh position={[-0.3, 0.22, 0.3]} rotation={[0.5, 0, 0]}>
                <torusGeometry args={[0.1, 0.022, 6, 12]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.5} />
              </mesh>
              {/* Internal Roll-Cage Posts + Roof Panel */}
              {[
                [-0.58, 0.22, 0.46],
                [0.58, 0.22, 0.46],
                [-0.58, 0.22, -0.58],
                [0.58, 0.22, -0.58],
              ].map((cp, idx) => (
                <mesh key={`pillar-${idx}`} castShadow position={cp as [number, number, number]}>
                  <cylinderGeometry args={[0.045, 0.05, 0.48, 8]} />
                  <meshStandardMaterial color="#18222a" roughness={0.4} metalness={0.4} />
                </mesh>
              ))}
              <mesh castShadow position={[0, 0.46, -0.06]}>
                <boxGeometry args={[1.24, 0.07, 1.18]} />
                <meshStandardMaterial color="#18222a" roughness={0.35} metalness={0.45} />
              </mesh>
              {/* Translucent Tinted Windshield & Side/Rear Windows */}
              <mesh position={[0, 0.24, 0.49]} rotation={[-0.14, 0, 0]}>
                <boxGeometry args={[1.08, 0.34, 0.025]} />
                <meshStandardMaterial
                  color="#38bdf8"
                  transparent
                  opacity={0.42}
                  metalness={0.75}
                  roughness={0.1}
                />
              </mesh>
              {[-0.59, 0.59].map((wx, idx) => (
                <mesh key={`swin-${idx}`} position={[wx, 0.24, -0.06]}>
                  <boxGeometry args={[0.02, 0.3, 0.94]} />
                  <meshStandardMaterial
                    color="#0f172a"
                    transparent
                    opacity={0.48}
                    metalness={0.75}
                    roughness={0.12}
                  />
                </mesh>
              ))}
              <mesh position={[0, 0.24, -0.6]}>
                <boxGeometry args={[1.04, 0.28, 0.025]} />
                <meshStandardMaterial color="#0f172a" transparent opacity={0.5} metalness={0.7} />
              </mesh>
              {/* Dual Windshield Wipers */}
              {[-0.24, 0.24].map((wx, idx) => (
                <mesh key={`wiper-${idx}`} position={[wx, 0.12, 0.52]} rotation={[0, 0, 0.45]}>
                  <boxGeometry args={[0.26, 0.02, 0.02]} />
                  <meshStandardMaterial color="#0f172a" />
                </mesh>
              ))}
            </group>

            {/* Side Wing Mirrors & Matte-Black Safari Snorkel */}
            {[-0.74, 0.74].map((mx, mIdx) => (
              <mesh key={`mir-${mIdx}`} castShadow position={[mx, 0.88, 0.34]}>
                <boxGeometry args={[0.16, 0.1, 0.12]} />
                <meshStandardMaterial color="#334155" roughness={0.45} />
              </mesh>
            ))}
            <group position={[0.68, 0.96, 0.32]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.04, 0.04, 0.58, 8]} />
                <meshStandardMaterial color="#111827" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.29, -0.05]}>
                <boxGeometry args={[0.1, 0.1, 0.14]} />
                <meshStandardMaterial color="#111827" roughness={0.65} />
              </mesh>
            </group>

            {/* Expedition Roof Rack + Traction Boards + Rolled Awning + Jerry-Can + 4-Pod LED Lightbar */}
            <group position={[0, 1.32, -0.22]}>
              {/* Tubular Steel Rack Frame */}
              <mesh castShadow>
                <boxGeometry args={[1.1, 0.06, 0.98]} />
                <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.55} />
              </mesh>
              {/* Twin Bright Orange Sand Recovery Traction Boards */}
              {[-0.36, -0.14].map((tx, idx) => (
                <mesh key={`board-${idx}`} castShadow position={[tx, 0.06, -0.08]}>
                  <boxGeometry args={[0.18, 0.04, 0.72]} />
                  <meshStandardMaterial color="#f97316" roughness={0.5} />
                </mesh>
              ))}
              {/* Red Expedition Jerry-Can */}
              <mesh castShadow position={[0.32, 0.12, -0.24]}>
                <boxGeometry args={[0.22, 0.18, 0.28]} />
                <meshStandardMaterial color="#dc2626" roughness={0.45} />
              </mesh>
              {/* Rolled Teal/Cream Canvas Side Awning */}
              <mesh castShadow position={[-0.58, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.08, 0.08, 0.98, 10]} />
                <meshStandardMaterial color="#0d9488" roughness={0.75} />
              </mesh>
              {/* 4-Pod Roof LED Lightbar */}
              <mesh castShadow position={[0, 0.08, 0.42]}>
                <boxGeometry args={[0.98, 0.09, 0.12]} />
                <meshStandardMaterial color="#0f172a" roughness={0.5} />
              </mesh>
              {[-0.34, -0.11, 0.11, 0.34].map((lx, lIdx) => (
                <mesh key={`pod-${lIdx}`} position={[lx, 0.08, 0.49]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.055, 0.055, 0.04, 10]} />
                  <meshStandardMaterial color="#fffbeb" emissive="#fde68a" emissiveIntensity={1.7} />
                </mesh>
              ))}
            </group>

            {/* Rear Bumper + Off-Center 5-Spoke Spare Tire + NORTON Plate + LED Taillights */}
            <mesh castShadow position={[0, 0.36, -1.2]}>
              <boxGeometry args={[1.64, 0.18, 0.18]} />
              <meshStandardMaterial color="#0f172a" roughness={0.55} />
            </mesh>
            <group position={[0.22, 0.72, -1.22]} rotation={[0, Math.PI / 2, 0]}>
              <OffRoadWheelAssembly scale={0.86} />
            </group>
            <mesh position={[-0.36, 0.56, -1.14]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.44, 0.17]} />
              <meshBasicMaterial map={plateTex} />
            </mesh>

            {/* Whip Antenna + Fluttering Orange Safety Pennant Flag */}
            <group ref={antennaRef} position={[-0.64, 1.32, -0.88]}>
              <mesh position={[0, 0.48, 0]}>
                <cylinderGeometry args={[0.018, 0.028, 0.96, 6]} />
                <meshStandardMaterial color="#e2e8f0" />
              </mesh>
              <mesh ref={flagRef} position={[0, 0.88, -0.15]}>
                <boxGeometry args={[0.02, 0.16, 0.3]} />
                <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.35} />
              </mesh>
            </group>

            {/* Dynamic Brake Light Bar & Vertical Side Taillights */}
            <mesh position={[0, 0.74, -1.13]}>
              <boxGeometry args={[0.92, 0.07, 0.05]} />
              <meshStandardMaterial
                ref={brakeLightMatRef}
                color="#ff5c58"
                emissive="#ff3b30"
                emissiveIntensity={1.0}
              />
            </mesh>
            {/* Left & Right Amber Turn Blinkers */}
            <mesh position={[0.72, 0.62, -1.14]}>
              <boxGeometry args={[0.14, 0.12, 0.06]} />
              <meshStandardMaterial ref={leftBlinkerMatRef} color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.1} />
            </mesh>
            <mesh position={[-0.72, 0.62, -1.14]}>
              <boxGeometry args={[0.14, 0.12, 0.06]} />
              <meshStandardMaterial ref={rightBlinkerMatRef} color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.1} />
            </mesh>

            {/* Twin Chrome Exhaust Pipes + Boost Exhaust Plumes */}
            {[-0.44, 0.44].map((ex, idx) => (
              <mesh key={`pipe-${idx}`} position={[ex, 0.36, -1.32]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.06, 0.07, 0.18, 10]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
              </mesh>
            ))}
            <mesh ref={exhaustLeftRef} position={[-0.44, 0.36, -1.44]} rotation={[Math.PI / 2, 0, 0]} scale={0.01}>
              <coneGeometry args={[0.16, 0.72, 10]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.9} />
            </mesh>
            <mesh ref={exhaustRightRef} position={[0.44, 0.36, -1.44]} rotation={[Math.PI / 2, 0, 0]} scale={0.01}>
              <coneGeometry args={[0.16, 0.72, 10]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.9} />
            </mesh>

            {/* Front Steerable 5-Spoke Off-Road Tires */}
            <group ref={frontSteerLeftRef} position={[-0.89, 0.34, 0.72]}>
              <group
                ref={(el) => {
                  wheelRefs.current[0] = el
                }}
              >
                <OffRoadWheelAssembly />
              </group>
            </group>
            <group ref={frontSteerRightRef} position={[0.89, 0.34, 0.72]}>
              <group
                ref={(el) => {
                  wheelRefs.current[1] = el
                }}
              >
                <OffRoadWheelAssembly />
              </group>
            </group>

            {/* Rear Fixed-Axis 5-Spoke Off-Road Tires */}
            {[
              [-0.89, 0.34, -0.72],
              [0.89, 0.34, -0.72],
            ].map((p, idx) => (
              <group
                key={idx}
                ref={(el) => {
                  wheelRefs.current[idx + 2] = el
                }}
                position={p as [number, number, number]}
              >
                <OffRoadWheelAssembly />
              </group>
            ))}
          </group>
        </group>
      </RigidBody>

      {/* Dynamic Soft Grounded Contact Shadow */}
      <mesh ref={contactShadowRef} position={[0, 0.08, 4.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.7, 3.4]} />
        <meshBasicMaterial
          map={contactShadowTex}
          transparent
          opacity={0.48}
          depthWrite={false}
        />
      </mesh>

      {/* Expanding Horn Acoustic Ring */}
      <mesh ref={hornRingRef} visible={false} position={[0, 0.16, 4.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.9, 1.12, 32]} />
        <meshBasicMaterial color="#fde047" transparent opacity={0.8} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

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
