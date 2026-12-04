import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'
import type { RoverTelemetry } from './PlayerRover'
import { PLANET_RADIUS, facingQuaternion } from './planetMath'

interface TrackMark {
  pos: THREE.Vector3
  quat: THREE.Quaternion
  born: number
}

const MAX_MARKS = 120

export function TireTracks({
  lowPower,
  telemetryRef,
}: {
  lowPower: boolean
  telemetryRef: MutableRefObject<RoverTelemetry>
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const marksRef = useRef<TrackMark[]>([])
  const lastStampPosRef = useRef(new THREE.Vector3())
  const hasStampRef = useRef(false)

  const dummy = useMemo(() => new THREE.Object3D(), [])
  const flatRot = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), [])
  const tmpUp = useMemo(() => new THREE.Vector3(), [])
  const tmpFwd = useMemo(() => new THREE.Vector3(), [])
  const tmpRight = useMemo(() => new THREE.Vector3(), [])
  const tmpCenter = useMemo(() => new THREE.Vector3(), [])

  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#2c3024',
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      }),
    []
  )

  useEffect(() => () => mat.dispose(), [mat])

  useFrame((state) => {
    const mesh = meshRef.current
    if (!mesh || lowPower) return

    const t = telemetryRef.current
    const now = state.clock.elapsedTime
    tmpUp.set(t.upX ?? 0, t.upY ?? 1, t.upZ ?? 0)
    if (tmpUp.lengthSq() < 1e-6) tmpUp.set(t.x, t.y, t.z)
    tmpUp.normalize()

    tmpFwd.set(t.fwdX ?? 0, t.fwdY ?? 0, t.fwdZ ?? -1)
    tmpFwd.addScaledVector(tmpUp, -tmpFwd.dot(tmpUp))
    if (tmpFwd.lengthSq() < 1e-6) tmpFwd.set(0, 0, -1)
    tmpFwd.normalize()

    tmpRight.crossVectors(tmpUp, tmpFwd).normalize()
    tmpCenter.set(t.x, t.y, t.z)

    const currentRadius = tmpCenter.length()
    const altitude = currentRadius - PLANET_RADIUS

    const movedEnough = !hasStampRef.current || tmpCenter.distanceTo(lastStampPosRef.current) > 0.72
    if (t.speed > 1.2 && Math.abs(altitude) < 0.35 && movedEnough) {
      lastStampPosRef.current.copy(tmpCenter)
      hasStampRef.current = true
      const baseQuat = facingQuaternion(tmpUp, tmpFwd).multiply(flatRot)
      const surfaceBase = tmpUp.clone().multiplyScalar(PLANET_RADIUS + Math.max(-0.2, altitude) + 0.055)

      for (const side of [-0.72, 0.72]) {
        marksRef.current.push({
          pos: surfaceBase.clone().addScaledVector(tmpRight, side),
          quat: baseQuat.clone(),
          born: now,
        })
      }
      if (marksRef.current.length > MAX_MARKS) {
        marksRef.current.splice(0, marksRef.current.length - MAX_MARKS)
      }
    }

    const marks = marksRef.current
    let activeCount = 0
    for (let i = 0; i < marks.length; i++) {
      const m = marks[i]
      const age = now - m.born
      if (age > 9) continue
      const fade = Math.max(0.05, 1 - age / 9)
      dummy.position.copy(m.pos)
      dummy.quaternion.copy(m.quat)
      dummy.scale.set(fade, fade, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(activeCount, dummy.matrix)
      activeCount++
    }
    mesh.count = activeCount
    mesh.instanceMatrix.needsUpdate = true
  })

  if (lowPower) return null

  return (
    <instancedMesh ref={meshRef} args={[undefined, mat, MAX_MARKS]} frustumCulled={false}>
      <planeGeometry args={[0.28, 0.56]} />
    </instancedMesh>
  )
}
