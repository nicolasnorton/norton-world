import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import type { RoverTelemetry } from './PlayerRover'

const TRACK_COUNT = 180

interface TrackMark {
  x: number
  z: number
  yaw: number
  age: number
  maxAge: number
}

export function TireTracks({
  lowPower,
  telemetryRef,
}: {
  lowPower: boolean
  telemetryRef: React.MutableRefObject<RoverTelemetry>
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const marks = useRef<TrackMark[]>(
    Array.from({ length: TRACK_COUNT }, () => ({
      x: 0,
      z: 0,
      yaw: 0,
      age: 999,
      maxAge: 14,
    }))
  )
  const cursor = useRef(0)
  const lastStampPos = useRef(new THREE.Vector2(0, 4.5))
  const dummy = useRef(new THREE.Object3D())

  useFrame((_, delta) => {
    if (lowPower || !meshRef.current) return
    const dt = Math.min(delta, 0.05)
    const t = telemetryRef.current

    const moved = Math.hypot(t.x - lastStampPos.current.x, t.z - lastStampPos.current.y)
    // Stamp left + right rear wheel marks every ~0.55 units while grounded and moving
    if (t.speed > 1.2 && t.y < 1.5 && moved >= 0.55) {
      lastStampPos.current.set(t.x, t.z)
      const rightX = Math.cos(t.yaw) * 0.78
      const rightZ = -Math.sin(t.yaw) * 0.78
      const backX = -Math.sin(t.yaw) * 0.68
      const backZ = -Math.cos(t.yaw) * 0.68

      for (const side of [-1, 1]) {
        const idx = cursor.current % TRACK_COUNT
        cursor.current += 1
        const m = marks.current[idx]
        m.x = t.x + backX + rightX * side
        m.z = t.z + backZ + rightZ * side
        m.yaw = t.yaw
        m.age = 0
        m.maxAge = 14
      }
    }

    for (let i = 0; i < TRACK_COUNT; i++) {
      const m = marks.current[i]
      if (m.age < m.maxAge) {
        m.age += dt
        const fade = Math.max(0.01, 1 - m.age / m.maxAge)
        dummy.current.position.set(m.x, 0.044, m.z)
        dummy.current.rotation.set(-Math.PI / 2, 0, m.yaw)
        dummy.current.scale.set(0.32 * fade, 0.52, 1)
      } else {
        dummy.current.position.set(0, -30, 0)
        dummy.current.scale.set(0.001, 0.001, 1)
      }
      dummy.current.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.current.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  if (lowPower) return null

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, TRACK_COUNT]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color="#3b2f22" transparent opacity={0.42} depthWrite={false} />
    </instancedMesh>
  )
}
