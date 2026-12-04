import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { ZONES, type CameraMode, type CarModelId, type TimeOfDay } from '../data/worldData'
import { soundEngine } from '../lib/soundEngine'
import { CarModelView } from './CarModels'
import {
  PLANET_BOOST_PADS,
  PLANET_RADIUS,
  getBridgeSurfaceInfo,
  getExactGroundAltitude,
  latLonToDir,
} from './planetMath'
import { createRacingStripeTexture } from './proceduralTextures'
import { getWorldColliders } from './worldColliders'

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
  upX?: number
  upY?: number
  upZ?: number
  fwdX?: number
  fwdY?: number
  fwdZ?: number
}

interface PlayerRoverProps {
  paused: boolean
  timeOfDay: TimeOfDay
  cameraMode: CameraMode
  carModel: CarModelId
  teleportTarget: [number, number, number] | null
  onTeleportComplete: () => void
  touchInputRef: MutableRefObject<TouchVector>
  boostRef: MutableRefObject<boolean>
  hopTriggerRef: MutableRefObject<boolean>
  telemetryRef: MutableRefObject<RoverTelemetry>
  onZoneChange: (zoneId: string | null) => void
  onCycleCameraMode?: () => void
  onCycleCarModel?: () => void
  onSecretFound?: (id: string, title: string) => void
}

function createLicensePlateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, 256, 96)
    ctx.strokeStyle = '#e7a95b'
    ctx.lineWidth = 6
    ctx.strokeRect(4, 4, 248, 88)
    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 40px "Space Grotesk", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('NORTON', 128, 52)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124)
    grad.addColorStop(0, 'rgba(6, 10, 16, 0.7)')
    grad.addColorStop(0.55, 'rgba(6, 10, 16, 0.34)')
    grad.addColorStop(1, 'rgba(6, 10, 16, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 256, 256)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function PlayerRover({
  paused,
  timeOfDay,
  cameraMode,
  carModel,
  teleportTarget,
  onTeleportComplete,
  touchInputRef,
  boostRef,
  hopTriggerRef,
  telemetryRef,
  onZoneChange,
  onCycleCameraMode,
  onCycleCarModel,
  onSecretFound,
}: PlayerRoverProps) {
  const { camera, gl } = useThree()

  const rootGroupRef = useRef<THREE.Group>(null)
  const chassisRef = useRef<THREE.Group>(null)
  const contactShadowRef = useRef<THREE.Mesh>(null)
  const frontSteerLeftRef = useRef<THREE.Group>(null)
  const frontSteerRightRef = useRef<THREE.Group>(null)
  const wheelRefs = useRef<(THREE.Group | null)[]>([])
  const antennaRef = useRef<THREE.Group>(null)
  const flagRef = useRef<THREE.Mesh>(null)
  const brakeLightMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const leftBlinkerMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const rightBlinkerMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const exhaustLeftRef = useRef<THREE.Mesh>(null)
  const exhaustRightRef = useRef<THREE.Mesh>(null)

  const plateTex = useMemo(() => createLicensePlateTexture(), [])
  const stripeTex = useMemo(() => createRacingStripeTexture(), [])
  const contactShadowTex = useMemo(() => createContactShadowTexture(), [])

  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    boost: false,
    brake: false,
  })

  // Jump state (variable short-press vs long-press height along radial planet normal)
  const jumpHeldRef = useRef(false)
  const jumpBufferRef = useRef(0)
  const coyoteTimerRef = useRef(0)
  const jumpSustainRef = useRef(0)
  const hopWasDownRef = useRef(false)
  const prevAltitudeRef = useRef(0)

  // Spherical planet kinematics
  const upRef = useRef(latLonToDir(85.5, 90))
  const fwdRef = useRef(new THREE.Vector3(0, 0, -1))
  const velRef = useRef(new THREE.Vector3())
  const altitudeRef = useRef(0)
  const radialVelRef = useRef(0)
  const speedScalarRef = useRef(0)

  // Suspension, steering & camera state
  const currentSteerRef = useRef(0)
  const suspensionBounceRef = useRef(0)
  const suspensionPitchRef = useRef(0)
  const suspensionRollRef = useRef(0)
  const prevSteerRef = useRef(0)
  const wheelSpinRef = useRef(0)
  const activeZoneRef = useRef<string | null>('courtyard')
  const stuntClearedRef = useRef(false)
  const espressoFoundRef = useRef(false)
  const turboTimerRef = useRef(0)
  const turboCooldownRef = useRef(0)
  const lastBumpTimeRef = useRef(0)
  const particleBurstRef = useRef(0)
  const colliders = useMemo(() => getWorldColliders(), [])

  // Dust & turbo spark particles
  const particleMeshRef = useRef<THREE.InstancedMesh>(null)
  const particlesRef = useRef(
    Array.from({ length: 48 }, () => ({
      active: false,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      age: 0,
      life: 0.5,
      size: 0.14,
      color: new THREE.Color('#e7d3b0'),
    }))
  )
  const particleIdxRef = useRef(0)
  const particleEmitTimerRef = useRef(0)
  const particleDummy = useMemo(() => new THREE.Object3D(), [])

  // Mouse-drag orbit + scroll zoom + idle auto-return
  const isDraggingRef = useRef(false)
  const lastPointerRef = useRef({ x: 0, y: 0 })
  const orbitYawOffsetRef = useRef(0)
  const orbitPitchOffsetRef = useRef(0)
  const orbitZoomRef = useRef(1.0)
  const orbitIdleTimerRef = useRef(0)

  // Smooth camera vectors
  const smoothedCamPosRef = useRef(new THREE.Vector3(0, PLANET_RADIUS + 8, 15))
  const smoothedLookAtRef = useRef(new THREE.Vector3(0, PLANET_RADIUS, 0))
  const smoothedCamUpRef = useRef(new THREE.Vector3(0, 1, 0))
  const camInitRef = useRef(false)

  // Scratch vectors to avoid GC churn inside useFrame
  const tmpBasisMatrix = useMemo(() => new THREE.Matrix4(), [])
  const tmpRight = useMemo(() => new THREE.Vector3(), [])
  const tmpPrevUp = useMemo(() => new THREE.Vector3(), [])
  const tmpDq = useMemo(() => new THREE.Quaternion(), [])
  const tmpCarPos = useMemo(() => new THREE.Vector3(), [])
  const tmpRotQ = useMemo(() => new THREE.Quaternion(), [])
  const tmpOrbitFwd = useMemo(() => new THREE.Vector3(), [])
  const tmpOrbitRight = useMemo(() => new THREE.Vector3(), [])
  const tmpDesiredCam = useMemo(() => new THREE.Vector3(), [])
  const tmpDesiredLook = useMemo(() => new THREE.Vector3(), [])

  const stuntRingCenter = useMemo(
    () => latLonToDir(76, 48).multiplyScalar(PLANET_RADIUS + 2.1),
    []
  )
  const espressoCenter = useMemo(
    () => latLonToDir(43.5, 90).multiplyScalar(PLANET_RADIUS + 0.7),
    []
  )
  const rampDirs = useMemo(() => [latLonToDir(72, -132), latLonToDir(-26, -14)], [])
  const zoneCenters = useMemo(
    () => ZONES.map((z) => ({ id: z.id, radius: z.radius, pos: new THREE.Vector3(...z.position) })),
    []
  )

  useEffect(() => {
    return () => {
      plateTex.dispose()
      stripeTex.dispose()
      contactShadowTex.dispose()
    }
  }, [plateTex, stripeTex, contactShadowTex])

  // Keyboard listeners
  useEffect(() => {
    const isTyping = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      return (
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT'
      )
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e)) return
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          keysRef.current.forward = true
          break
        case 'KeyS':
        case 'ArrowDown':
          keysRef.current.backward = true
          break
        case 'KeyA':
        case 'ArrowLeft':
          keysRef.current.left = true
          break
        case 'KeyD':
        case 'ArrowRight':
          keysRef.current.right = true
          break
        case 'ShiftLeft':
        case 'ShiftRight':
          keysRef.current.boost = true
          break
        case 'Space':
          e.preventDefault()
          keysRef.current.brake = true
          jumpHeldRef.current = true
          if (!e.repeat) {
            jumpBufferRef.current = 0.14
          }
          break
        case 'KeyH':
          if (!e.repeat) soundEngine.playHorn()
          break
        case 'KeyV':
        case 'KeyC':
          if (!e.repeat) onCycleCameraMode?.()
          break
        case 'KeyG':
          if (!e.repeat) onCycleCarModel?.()
          break
        case 'KeyR':
          if (!e.repeat) {
            upRef.current.copy(latLonToDir(85.5, 90))
            fwdRef.current.set(0, 0, -1)
            fwdRef.current.addScaledVector(upRef.current, -fwdRef.current.dot(upRef.current)).normalize()
            velRef.current.set(0, 0, 0)
            altitudeRef.current = 0
            radialVelRef.current = 0
            orbitYawOffsetRef.current = 0
            orbitPitchOffsetRef.current = 0
          }
          break
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          keysRef.current.forward = false
          break
        case 'KeyS':
        case 'ArrowDown':
          keysRef.current.backward = false
          break
        case 'KeyA':
        case 'ArrowLeft':
          keysRef.current.left = false
          break
        case 'KeyD':
        case 'ArrowRight':
          keysRef.current.right = false
          break
        case 'ShiftLeft':
        case 'ShiftRight':
          keysRef.current.boost = false
          break
        case 'Space':
          keysRef.current.brake = false
          jumpHeldRef.current = false
          break
      }
    }

    const clearKeys = () => {
      keysRef.current = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        boost: false,
        brake: false,
      }
      jumpHeldRef.current = false
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', clearKeys)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearKeys)
    }
  }, [onCycleCameraMode, onCycleCarModel])

  // Mouse drag orbit + wheel zoom
  useEffect(() => {
    const dom = gl.domElement

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return
      isDraggingRef.current = true
      lastPointerRef.current = { x: e.clientX, y: e.clientY }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return
      const dx = e.clientX - lastPointerRef.current.x
      const dy = e.clientY - lastPointerRef.current.y
      lastPointerRef.current = { x: e.clientX, y: e.clientY }
      orbitYawOffsetRef.current -= dx * 0.0055
      orbitPitchOffsetRef.current = THREE.MathUtils.clamp(
        orbitPitchOffsetRef.current + dy * 0.004,
        -0.35,
        0.55
      )
      orbitIdleTimerRef.current = 0
    }

    const onPointerUp = () => {
      isDraggingRef.current = false
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      orbitZoomRef.current = THREE.MathUtils.clamp(
        orbitZoomRef.current + e.deltaY * 0.0008,
        0.55,
        2.4
      )
    }

    const onContextMenu = (e: MouseEvent) => e.preventDefault()

    dom.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    dom.addEventListener('wheel', onWheel, { passive: false })
    dom.addEventListener('contextmenu', onContextMenu)
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      dom.removeEventListener('wheel', onWheel)
      dom.removeEventListener('contextmenu', onContextMenu)
    }
  }, [gl.domElement])

  // Teleport handler (lands slightly on the Courtyard approach side facing INTO the open pavilion front)
  useEffect(() => {
    if (!teleportTarget) return
    const targetDir = new THREE.Vector3(...teleportTarget).normalize()
    const north = new THREE.Vector3(0, 1, 0)
    const isCourtyard = targetDir.y > 0.98

    if (isCourtyard) {
      upRef.current.copy(latLonToDir(85.5, 90))
      fwdRef.current.set(0, 0, -1)
      fwdRef.current.addScaledVector(upRef.current, -fwdRef.current.dot(upRef.current)).normalize()
    } else {
      // Spawn slightly inland toward North Pole (+Z local open front) and face South toward the pavilion landmark
      upRef.current.copy(targetDir).lerp(north, 0.1).normalize()
      const tangent = north.clone().addScaledVector(upRef.current, -north.dot(upRef.current))
      if (tangent.lengthSq() < 1e-4) tangent.set(0, 0, -1)
      fwdRef.current.copy(tangent).negate().normalize()
    }
    velRef.current.set(0, 0, 0)
    altitudeRef.current = 0.25
    radialVelRef.current = 0
    orbitYawOffsetRef.current = 0
    orbitPitchOffsetRef.current = 0
    onTeleportComplete()
  }, [teleportTarget, onTeleportComplete])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)

    // Ensure local tangent basis is orthogonal
    const up = upRef.current.normalize()
    const fwd = fwdRef.current
    fwd.addScaledVector(up, -fwd.dot(up))
    if (fwd.lengthSq() < 1e-6) {
      fwd.set(0, 0, -1).addScaledVector(up, up.z)
    }
    fwd.normalize()

    const k = keysRef.current
    const touchX = touchInputRef.current.x
    const touchY = touchInputRef.current.y
    const boosting = k.boost || boostRef.current

    // Hop button edge trigger (mobile HUD)
    const hopDown = hopTriggerRef.current
    if (hopDown && !hopWasDownRef.current) {
      jumpBufferRef.current = 0.14
    }
    hopWasDownRef.current = hopDown

    // Determine exact surface height under rover (bridge arch, Courtyard cap, road, land, or shallow ocean)
    const groundInfo = getExactGroundAltitude(up)
    const groundAlt = groundInfo.alt
    const inWater = groundInfo.surface === 'water' && altitudeRef.current < 0.05

    if (turboTimerRef.current > 0) turboTimerRef.current = Math.max(0, turboTimerRef.current - dt)
    if (turboCooldownRef.current > 0) turboCooldownRef.current = Math.max(0, turboCooldownRef.current - dt)
    const activeBoosting = boosting || turboTimerRef.current > 0

    const throttle = (k.forward ? 1 : 0) - (k.backward ? 1 : 0) + touchY
    const steerInput = (k.left ? 1 : 0) - (k.right ? 1 : 0) - touchX

    if (!paused) {
      // Steering with smooth speed-sensitive turn-rate scaling
      const targetSteer = steerInput * 0.56
      currentSteerRef.current = THREE.MathUtils.lerp(
        currentSteerRef.current,
        targetSteer,
        1 - Math.exp(-12 * dt)
      )

      const forwardSpeed = velRef.current.dot(fwd)
      const speedFactor = THREE.MathUtils.clamp(Math.abs(forwardSpeed) / 3.5, 0.4, 1.0)
      const sign = forwardSpeed >= -0.6 ? 1 : -1
      const yawDelta = currentSteerRef.current * 2.65 * dt * speedFactor * sign
      if (Math.abs(yawDelta) > 1e-5) {
        tmpDq.setFromAxisAngle(up, yawDelta)
        fwd.applyQuaternion(tmpDq).normalize()
      }

      // Forward / reverse acceleration & car-model flavor handling
      const baseMax = activeBoosting ? 26 : 16
      const modelMul = carModel === 'gt' ? 1.15 : carModel === 'cyber' ? 1.08 : carModel === 'retro' ? 0.94 : 1.0
      const maxSpeed = (inWater ? baseMax * 0.58 : baseMax) * modelMul
      const accel = activeBoosting ? 42 : 26

      if (Math.abs(throttle) > 0.05) {
        velRef.current.addScaledVector(fwd, throttle * accel * dt)
      }

      // Ramp air-kick when driving across stunt ramps
      for (const rampDir of rampDirs) {
        if (up.angleTo(rampDir) < 0.05 && altitudeRef.current <= groundAlt + 0.25 && Math.abs(forwardSpeed) > 6.5) {
          radialVelRef.current = Math.max(radialVelRef.current, 10.5)
        }
      }

      // Turbo Boost Pads
      for (const pad of PLANET_BOOST_PADS) {
        if (
          altitudeRef.current <= groundAlt + 0.35 &&
          turboCooldownRef.current <= 0 &&
          up.angleTo(pad.dir) * PLANET_RADIUS < 1.9
        ) {
          turboTimerRef.current = 0.85
          turboCooldownRef.current = 0.7
          velRef.current.addScaledVector(fwd, 12)
          soundEngine.playBoostPad()
          particleBurstRef.current = Math.max(particleBurstRef.current, 14)
          break
        }
      }

      // Strong lateral tire grip (project velocity onto fwd and damp sideways slip)
      const fwdComp = velRef.current.dot(fwd)
      tmpRight.crossVectors(up, fwd).normalize()
      const latComp = velRef.current.dot(tmpRight)
      const latGrip = Math.exp(-11 * dt)
      const longDrag = Math.abs(throttle) < 0.05 ? Math.exp(-5.4 * dt) : Math.exp(-0.9 * dt)
      const nextFwdComp = THREE.MathUtils.clamp(fwdComp * longDrag, -maxSpeed * 0.6, maxSpeed)
      velRef.current.copy(fwd).multiplyScalar(nextFwdComp).addScaledVector(tmpRight, latComp * latGrip)

      // Clamp total tangent speed
      const speedNow = velRef.current.length()
      if (speedNow > maxSpeed) {
        velRef.current.multiplyScalar(maxSpeed / speedNow)
      }
      speedScalarRef.current = velRef.current.length()

      // Advance position around the sphere with parallel transport so forward never drifts at poles
      if (speedScalarRef.current > 1e-4) {
        tmpPrevUp.copy(up)
        up.addScaledVector(velRef.current, dt / PLANET_RADIUS).normalize()
        tmpDq.setFromUnitVectors(tmpPrevUp, up)
        fwd.applyQuaternion(tmpDq)
        fwd.addScaledVector(up, -fwd.dot(up)).normalize()
        velRef.current.applyQuaternion(tmpDq)
        velRef.current.addScaledVector(up, -velRef.current.dot(up))
      }

      // Bridge guardrail constraint so wheels track inside railings cleanly
      const bridgeAfter = getBridgeSurfaceInfo(up)
      if (bridgeAfter && bridgeAfter.planeDist > 0.042 && altitudeRef.current < bridgeAfter.alt + 0.9) {
        const dotN = up.dot(bridgeAfter.tangentNormal)
        const sgn = dotN >= 0 ? 1 : -1
        const excess = bridgeAfter.planeDist - 0.042
        up.addScaledVector(bridgeAfter.tangentNormal, -sgn * excess).normalize()
        fwd.addScaledVector(up, -fwd.dot(up)).normalize()
        const velSide = velRef.current.dot(bridgeAfter.tangentNormal)
        if (velSide * sgn > 0) {
          velRef.current.addScaledVector(bridgeAfter.tangentNormal, -velSide * 1.15)
        }
        velRef.current.addScaledVector(up, -velRef.current.dot(up))
      }

      // Solid obstacle collision (trees, rocks, arch pillars, billboard stanchions, zone pavilions & lighthouse)
      const CAR_RADIUS = 1.15
      for (const col of colliders) {
        if (altitudeRef.current >= col.maxHeight) continue
        const ang = up.angleTo(col.dir)
        const arcDist = ang * PLANET_RADIUS
        const minDist = col.radius + CAR_RADIUS
        if (arcDist < minDist && arcDist > 1e-4) {
          // Tangent vector on sphere pointing away from collider center toward rover
          tmpRight.copy(up).multiplyScalar(up.dot(col.dir)).sub(col.dir)
          if (tmpRight.lengthSq() < 1e-8) continue
          tmpRight.normalize()

          const penAngle = (minDist - arcDist) / PLANET_RADIUS
          up.addScaledVector(tmpRight, penAngle).normalize()
          fwd.addScaledVector(up, -fwd.dot(up)).normalize()
          velRef.current.addScaledVector(up, -velRef.current.dot(up))

          const inward = velRef.current.dot(tmpRight)
          if (inward < 0) {
            velRef.current.addScaledVector(tmpRight, -inward * 1.35)
            velRef.current.multiplyScalar(0.84)
            suspensionBounceRef.current = -0.1
            const nowSec = state.clock.elapsedTime
            if (Math.abs(inward) > 2.2 && nowSec - lastBumpTimeRef.current > 0.22) {
              lastBumpTimeRef.current = nowSec
              soundEngine.playBump(Math.min(1, Math.abs(inward) / 10))
            }
          }
          speedScalarRef.current = velRef.current.length()
        }
      }

      // Jump timers + radial jump / gravity
      if (jumpBufferRef.current > 0) jumpBufferRef.current = Math.max(0, jumpBufferRef.current - dt)
      if (coyoteTimerRef.current > 0) coyoteTimerRef.current = Math.max(0, coyoteTimerRef.current - dt)

      const grounded = altitudeRef.current <= groundAlt + 0.05 && radialVelRef.current <= 0.4
      if (grounded) {
        coyoteTimerRef.current = 0.12
      }

      if (jumpBufferRef.current > 0 && coyoteTimerRef.current > 0) {
        radialVelRef.current = 12.8
        jumpSustainRef.current = 0.34
        jumpBufferRef.current = 0
        coyoteTimerRef.current = 0
        suspensionBounceRef.current = -0.14
        particleBurstRef.current = Math.max(particleBurstRef.current, 8)
      }

      if (radialVelRef.current > 0) {
        if ((jumpHeldRef.current || hopDown) && jumpSustainRef.current > 0) {
          radialVelRef.current += 13.5 * dt
          jumpSustainRef.current -= dt
        } else if (!jumpHeldRef.current && !hopDown && jumpSustainRef.current > 0) {
          radialVelRef.current = Math.min(radialVelRef.current * 0.48, 5.4)
          jumpSustainRef.current = 0
        }
      }

      radialVelRef.current -= 22 * dt
      altitudeRef.current += radialVelRef.current * dt

      if (altitudeRef.current <= groundAlt) {
        if (prevAltitudeRef.current > groundAlt + 0.35 && radialVelRef.current < -3.5) {
          suspensionBounceRef.current = -Math.min(0.24, Math.abs(radialVelRef.current) * 0.018)
          particleBurstRef.current = Math.max(particleBurstRef.current, 10)
        }
        altitudeRef.current = groundAlt
        radialVelRef.current = 0
      }
      prevAltitudeRef.current = altitudeRef.current
    }

    // Update rover world transform (right = up × fwd, Y = up, Z = fwd)
    tmpRight.crossVectors(up, fwd).normalize()
    tmpBasisMatrix.makeBasis(tmpRight, up, fwd)
    tmpCarPos.copy(up).multiplyScalar(PLANET_RADIUS + altitudeRef.current)

    if (rootGroupRef.current) {
      rootGroupRef.current.position.copy(tmpCarPos)
      rootGroupRef.current.quaternion.setFromRotationMatrix(tmpBasisMatrix)
    }

    // Contact shadow sits at surface beneath jump height
    if (contactShadowRef.current) {
      const airHeight = Math.max(0, altitudeRef.current - groundAlt)
      contactShadowRef.current.position.y = -airHeight + 0.035
      const shadowScale = Math.max(0.42, 1 - airHeight * 0.14)
      contactShadowRef.current.scale.set(shadowScale, shadowScale, 1)
      const mat = contactShadowRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = Math.max(0.18, 0.85 - airHeight * 0.16)
    }

    // Secondary suspension & wheel animation
    const spd = speedScalarRef.current
    const forwardVelSign = velRef.current.dot(fwd) >= 0 ? 1 : -1
    wheelSpinRef.current += (spd / 0.34) * dt * forwardVelSign

    suspensionBounceRef.current = THREE.MathUtils.lerp(
      suspensionBounceRef.current,
      0,
      1 - Math.exp(-11 * dt)
    )
    const targetPitch = -throttle * 0.045 + (inWater ? Math.sin(state.clock.elapsedTime * 5) * 0.025 : 0)
    suspensionPitchRef.current = THREE.MathUtils.lerp(
      suspensionPitchRef.current,
      targetPitch,
      1 - Math.exp(-9 * dt)
    )
    const steerDelta = currentSteerRef.current - prevSteerRef.current
    prevSteerRef.current = currentSteerRef.current
    const targetRoll = THREE.MathUtils.clamp(-steerInput * spd * 0.008 - steerDelta * 0.15, -0.14, 0.14)
    suspensionRollRef.current = THREE.MathUtils.lerp(
      suspensionRollRef.current,
      targetRoll,
      1 - Math.exp(-10 * dt)
    )

    if (chassisRef.current) {
      chassisRef.current.position.y = suspensionBounceRef.current
      chassisRef.current.rotation.x = suspensionPitchRef.current
      chassisRef.current.rotation.z = suspensionRollRef.current
    }

    if (frontSteerLeftRef.current) frontSteerLeftRef.current.rotation.y = currentSteerRef.current
    if (frontSteerRightRef.current) frontSteerRightRef.current.rotation.y = currentSteerRef.current
    for (const w of wheelRefs.current) {
      if (w) w.rotation.x = wheelSpinRef.current
    }

    if (antennaRef.current) {
      antennaRef.current.rotation.x = THREE.MathUtils.lerp(
        antennaRef.current.rotation.x,
        -THREE.MathUtils.clamp(spd * 0.015, 0, 0.28),
        0.15
      )
    }
    if (flagRef.current) {
      flagRef.current.rotation.y =
        Math.sin(state.clock.elapsedTime * (7 + spd * 0.6)) * (0.18 + Math.min(0.28, spd * 0.02))
    }

    // Brake lights & turn blinkers
    const braking = k.backward || k.brake
    if (brakeLightMatRef.current) {
      brakeLightMatRef.current.emissiveIntensity = braking ? 2.4 : 0.7
    }
    const blinkOn = Math.sin(state.clock.elapsedTime * 11) > 0
    if (leftBlinkerMatRef.current) {
      leftBlinkerMatRef.current.emissiveIntensity = steerInput > 0.25 && blinkOn ? 2.1 : 0.05
    }
    if (rightBlinkerMatRef.current) {
      rightBlinkerMatRef.current.emissiveIntensity = steerInput < -0.25 && blinkOn ? 2.1 : 0.05
    }

    // Exhaust plume scaling on throttle/boost
    const exhaustScale = boosting ? 1.55 : Math.abs(throttle) > 0.1 ? 0.95 : 0.25
    const flicker = 0.85 + Math.sin(state.clock.elapsedTime * 42) * 0.18
    if (exhaustLeftRef.current) {
      exhaustLeftRef.current.scale.set(
        exhaustScale * 0.75,
        exhaustScale * 0.75,
        exhaustScale * flicker * 1.25
      )
    }
    if (exhaustRightRef.current) {
      exhaustRightRef.current.scale.set(
        exhaustScale * 0.75,
        exhaustScale * 0.75,
        exhaustScale * flicker * 1.25
      )
    }

    // Engine WebAudio pitch
    soundEngine.updateEngine(spd / 20, boosting)

    // Telemetry export for grass interaction, tire tracks, minimap & billboards
    telemetryRef.current.x = tmpCarPos.x
    telemetryRef.current.y = tmpCarPos.y
    telemetryRef.current.z = tmpCarPos.z
    telemetryRef.current.speed = spd
    telemetryRef.current.upX = up.x
    telemetryRef.current.upY = up.y
    telemetryRef.current.upZ = up.z
    telemetryRef.current.fwdX = fwd.x
    telemetryRef.current.fwdY = fwd.y
    telemetryRef.current.fwdZ = fwd.z
    telemetryRef.current.yaw = Math.atan2(fwd.x, fwd.z)

    // Zone proximity check (closest zone within radius)
    let matchedZone: string | null = null
    let closestDist = Infinity
    for (const z of zoneCenters) {
      const d = tmpCarPos.distanceTo(z.pos)
      if (d <= z.radius && d < closestDist) {
        closestDist = d
        matchedZone = z.id
      }
    }
    if (matchedZone !== activeZoneRef.current) {
      activeZoneRef.current = matchedZone
      if (matchedZone) soundEngine.playZoneChime()
      onZoneChange(matchedZone)
    }

    // Radial Easter Eggs
    if (!stuntClearedRef.current && altitudeRef.current > 1.35) {
      if (tmpCarPos.distanceTo(stuntRingCenter) < 3.0) {
        stuntClearedRef.current = true
        onSecretFound?.('stunt-ring', 'Sky Ring Stunt!')
      }
    }
    if (!espressoFoundRef.current && tmpCarPos.distanceTo(espressoCenter) < 3.6) {
      espressoFoundRef.current = true
      onSecretFound?.('pier-espresso', 'Hidden Pier Espresso!')
    }

    // Idle auto-return of manual mouse orbit offset after 2.4s
    if (!isDraggingRef.current && (Math.abs(orbitYawOffsetRef.current) > 0.002 || Math.abs(orbitPitchOffsetRef.current) > 0.002)) {
      orbitIdleTimerRef.current += dt
      if (orbitIdleTimerRef.current > 2.4) {
        const returnAlpha = 1 - Math.exp(-3.2 * dt)
        orbitYawOffsetRef.current = THREE.MathUtils.lerp(orbitYawOffsetRef.current, 0, returnAlpha)
        orbitPitchOffsetRef.current = THREE.MathUtils.lerp(orbitPitchOffsetRef.current, 0, returnAlpha)
      }
    }

    // Rotate tangent basis by user mouse orbit offset
    tmpRotQ.setFromAxisAngle(up, orbitYawOffsetRef.current)
    tmpOrbitFwd.copy(fwd).applyQuaternion(tmpRotQ).normalize()
    tmpOrbitRight.crossVectors(up, tmpOrbitFwd).normalize()

    const zoom = orbitZoomRef.current
    const pitch = orbitPitchOffsetRef.current

    if (cameraMode === 'hood') {
      tmpDesiredCam
        .copy(tmpCarPos)
        .addScaledVector(up, 1.48)
        .addScaledVector(fwd, 1.32)
      tmpDesiredLook
        .copy(tmpCarPos)
        .addScaledVector(up, 1.24)
        .addScaledVector(fwd, 14)
    } else if (cameraMode === 'isometric') {
      // Orbital small-planet overview: pulled back cleanly in orbit so the full sphere + atmosphere glow frame in view
      tmpDesiredCam
        .copy(tmpCarPos)
        .addScaledVector(up, (86 + pitch * 24) * zoom)
        .addScaledVector(tmpOrbitFwd, -72 * zoom)
        .addScaledVector(tmpOrbitRight, 22 * zoom)
      tmpDesiredLook.copy(tmpCarPos).lerp(new THREE.Vector3(0, 0, 0), 0.86)
    } else if (cameraMode === 'cinematic') {
      tmpDesiredCam
        .copy(tmpCarPos)
        .addScaledVector(up, (3.6 + pitch * 4.5) * zoom)
        .addScaledVector(tmpOrbitFwd, -14.5 * zoom)
        .addScaledVector(tmpOrbitRight, 5.0 * zoom)
      tmpDesiredLook
        .copy(tmpCarPos)
        .addScaledVector(up, 1.05)
        .addScaledVector(tmpOrbitFwd, 4.2)
    } else {
      // Regular Chase camera: calm elevated horizon framing showing planet curvature
      const dist = 13.5 * zoom
      const height = Math.max(2.2, (4.8 + pitch * 5.5) * zoom)
      tmpDesiredCam
        .copy(tmpCarPos)
        .addScaledVector(up, height)
        .addScaledVector(tmpOrbitFwd, -dist)
      tmpDesiredLook
        .copy(tmpCarPos)
        .addScaledVector(up, 1.15)
        .addScaledVector(tmpOrbitFwd, 4.5)
    }

    if (!camInitRef.current) {
      smoothedCamPosRef.current.copy(tmpDesiredCam)
      smoothedLookAtRef.current.copy(tmpDesiredLook)
      smoothedCamUpRef.current.copy(up)
      camInitRef.current = true
    } else {
      const camAlpha = 1 - Math.exp(-(cameraMode === 'hood' ? 18 : 6.5) * dt)
      smoothedCamPosRef.current.lerp(tmpDesiredCam, camAlpha)
      smoothedLookAtRef.current.lerp(tmpDesiredLook, camAlpha)
      smoothedCamUpRef.current.lerp(up, 1 - Math.exp(-5.0 * dt)).normalize()
    }

    camera.up.copy(smoothedCamUpRef.current)
    camera.position.copy(smoothedCamPosRef.current)
    camera.lookAt(smoothedLookAtRef.current)

    // Emit & simulate dust puffs and turbo/landing spark particles
    const pMesh = particleMeshRef.current
    if (pMesh) {
      const pool = particlesRef.current
      const groundedNow = altitudeRef.current <= groundAlt + 0.25
      particleEmitTimerRef.current += dt

      const spawnParticle = (spark: boolean) => {
        const p = pool[particleIdxRef.current % pool.length]
        particleIdxRef.current++
        const sideJitter = (Math.random() - 0.5) * 1.4
        p.active = true
        p.age = 0
        p.life = spark ? 0.42 : 0.52
        p.size = spark ? 0.14 : 0.2
        p.pos
          .copy(tmpCarPos)
          .addScaledVector(fwd, -1.25)
          .addScaledVector(tmpRight, sideJitter)
          .addScaledVector(up, 0.24)
        p.vel
          .copy(fwd)
          .multiplyScalar(-2.2 - Math.random() * 2.5)
          .addScaledVector(up, 1.5 + Math.random() * (spark ? 3.8 : 2.1))
          .addScaledVector(tmpRight, (Math.random() - 0.5) * 2.6)
        p.color.set(spark ? (Math.random() > 0.4 ? '#38bdf8' : '#fbbf24') : inWater ? '#e0f2fe' : '#e7d3b0')
      }

      if (particleBurstRef.current > 0) {
        const count = Math.min(6, particleBurstRef.current)
        for (let b = 0; b < count; b++) spawnParticle(true)
        particleBurstRef.current -= count
      } else if (groundedNow && spd > 5.5 && particleEmitTimerRef.current > (activeBoosting ? 0.035 : 0.075)) {
        particleEmitTimerRef.current = 0
        spawnParticle(activeBoosting)
      }

      for (let i = 0; i < pool.length; i++) {
        const p = pool[i]
        if (!p.active) {
          particleDummy.scale.setScalar(0)
          particleDummy.updateMatrix()
          pMesh.setMatrixAt(i, particleDummy.matrix)
          continue
        }
        p.age += dt
        if (p.age >= p.life) {
          p.active = false
          particleDummy.scale.setScalar(0)
          particleDummy.updateMatrix()
          pMesh.setMatrixAt(i, particleDummy.matrix)
          continue
        }
        p.pos.addScaledVector(p.vel, dt)
        p.vel.multiplyScalar(Math.exp(-3.5 * dt))
        const fade = 1 - p.age / p.life
        particleDummy.position.copy(p.pos)
        particleDummy.rotation.set(p.age * 4, p.age * 3, 0)
        particleDummy.scale.setScalar(p.size * fade)
        particleDummy.updateMatrix()
        pMesh.setMatrixAt(i, particleDummy.matrix)
        pMesh.setColorAt(i, p.color)
      }
      pMesh.instanceMatrix.needsUpdate = true
      if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true
    }
  })

  const beamOpacity = cameraMode === 'hood' ? 0 : timeOfDay === 'twilight' ? 0.36 : 0.14

  return (
    <>
      <instancedMesh ref={particleMeshRef} args={[undefined, undefined, 48]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
      </instancedMesh>
      <group ref={rootGroupRef}>
      {/* Contact Shadow Projected Onto Curved Planet Surface */}
      <mesh ref={contactShadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <planeGeometry args={[2.9, 3.6]} />
        <meshBasicMaterial map={contactShadowTex} transparent opacity={0.85} depthWrite={false} />
      </mesh>

      <group ref={chassisRef}>
        <CarModelView
          model={carModel}
          rig={{
            stripeTex,
            plateTex,
            beamOpacity,
            antennaRef,
            flagRef,
            brakeLightMatRef,
            leftBlinkerMatRef,
            rightBlinkerMatRef,
            exhaustLeftRef,
            exhaustRightRef,
            frontSteerLeftRef,
            frontSteerRightRef,
            wheelRefs,
          }}
        />
      </group>
    </group>
    </>
  )
}
