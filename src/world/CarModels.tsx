import type { MutableRefObject } from 'react'
import * as THREE from 'three'
import type { CarModelId } from '../data/worldData'

const TREAD_ANGLES = Array.from({ length: 8 }, (_, i) => (i * Math.PI * 2) / 8)
const SPOKE_ANGLES = Array.from({ length: 5 }, (_, i) => (i * Math.PI * 2) / 5)

export function WheelAssembly({
  scale = 1,
  rimColor = '#e2e8f0',
  caliperColor = '#dc2626',
  hubColor = '#d97706',
  whitewall = false,
}: {
  scale?: number
  rimColor?: string
  caliperColor?: string
  hubColor?: string
  whitewall?: boolean
}) {
  return (
    <group scale={scale}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.3, 18]} />
        <meshStandardMaterial color="#0b1116" roughness={0.86} />
      </mesh>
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
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.2, 0.2, 0.305, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.08, 0.06]}>
        <boxGeometry args={[0.28, 0.1, 0.09]} />
        <meshStandardMaterial color={caliperColor} roughness={0.35} metalness={0.25} />
      </mesh>
      {[-0.145, 0.145].map((sideX, sIdx) => (
        <group key={`rim-${sIdx}`} position={[sideX, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          {whitewall && (
            <mesh>
              <ringGeometry args={[0.2, 0.275, 20]} />
              <meshStandardMaterial color="#fef3c7" roughness={0.7} side={THREE.DoubleSide} />
            </mesh>
          )}
          <mesh>
            <torusGeometry args={[0.195, 0.022, 8, 18]} />
            <meshStandardMaterial color={rimColor} metalness={0.78} roughness={0.22} />
          </mesh>
          {SPOKE_ANGLES.map((a, idx) => (
            <mesh
              key={`spoke-${idx}`}
              position={[Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0]}
              rotation={[0, 0, a]}
            >
              <boxGeometry args={[0.17, 0.038, 0.024]} />
              <meshStandardMaterial color={rimColor} metalness={0.78} roughness={0.24} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.072, 0.072, 0.325, 12]} />
        <meshStandardMaterial color={hubColor} metalness={0.7} roughness={0.28} />
      </mesh>
    </group>
  )
}

export interface CarRigRefs {
  stripeTex: THREE.CanvasTexture
  plateTex: THREE.CanvasTexture
  beamOpacity: number
  antennaRef: MutableRefObject<THREE.Group | null>
  flagRef: MutableRefObject<THREE.Mesh | null>
  brakeLightMatRef: MutableRefObject<THREE.MeshStandardMaterial | null>
  leftBlinkerMatRef: MutableRefObject<THREE.MeshStandardMaterial | null>
  rightBlinkerMatRef: MutableRefObject<THREE.MeshStandardMaterial | null>
  exhaustLeftRef: MutableRefObject<THREE.Mesh | null>
  exhaustRightRef: MutableRefObject<THREE.Mesh | null>
  frontSteerLeftRef: MutableRefObject<THREE.Group | null>
  frontSteerRightRef: MutableRefObject<THREE.Group | null>
  wheelRefs: MutableRefObject<(THREE.Group | null)[]>
}

function SharedWheelsAndLights({
  rig,
  wheelX = 0.89,
  wheelZ = 0.72,
  wheelScale = 1,
  wheelY = 0.365,
  headlightY = 0.59,
  headlightZ = 1.14,
  brakeY = 0.74,
  brakeZ = -1.13,
  exhaustY = 0.36,
  exhaustZ = -1.32,
  rimColor = '#e2e8f0',
  caliperColor = '#dc2626',
  hubColor = '#d97706',
  whitewall = false,
  plumeColor = '#38bdf8',
  headlightColor = '#fef3c7',
}: {
  rig: CarRigRefs
  wheelX?: number
  wheelZ?: number
  wheelScale?: number
  wheelY?: number
  headlightY?: number
  headlightZ?: number
  brakeY?: number
  brakeZ?: number
  exhaustY?: number
  exhaustZ?: number
  rimColor?: string
  caliperColor?: string
  hubColor?: string
  whitewall?: boolean
  plumeColor?: string
  headlightColor?: string
}) {
  return (
    <>
      {/* Twin Headlights + Additive Volumetric Beam Cones */}
      {[-0.52, 0.52].map((hx, idx) => (
        <group key={`hl-${idx}`} position={[hx, headlightY, headlightZ]}>
          <mesh>
            <torusGeometry args={[0.1, 0.02, 8, 16]} />
            <meshStandardMaterial color="#ffffff" emissive={headlightColor} emissiveIntensity={1.6} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.085, 0.085, 0.04, 12]} />
            <meshStandardMaterial color="#fffbeb" emissive={headlightColor} emissiveIntensity={1.35} />
          </mesh>
          <mesh position={[0, -0.16, 1.65]} rotation={[-Math.PI / 2 - 0.1, 0, 0]}>
            <coneGeometry args={[0.66, 3.1, 12, 1, true]} />
            <meshBasicMaterial
              color={headlightColor}
              transparent
              opacity={rig.beamOpacity}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}

      {/* License Plate */}
      <mesh position={[-0.36, brakeY - 0.18, brakeZ - 0.02]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.44, 0.17]} />
        <meshBasicMaterial map={rig.plateTex} />
      </mesh>

      {/* Dynamic Brake Light Bar & Turn Blinkers */}
      <mesh position={[0, brakeY, brakeZ]}>
        <boxGeometry args={[0.96, 0.07, 0.05]} />
        <meshStandardMaterial ref={rig.brakeLightMatRef} color="#ff5c58" emissive="#ff3b30" emissiveIntensity={1.0} />
      </mesh>
      <mesh position={[0.7, brakeY - 0.1, brakeZ - 0.01]}>
        <boxGeometry args={[0.14, 0.1, 0.05]} />
        <meshStandardMaterial ref={rig.leftBlinkerMatRef} color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.1} />
      </mesh>
      <mesh position={[-0.7, brakeY - 0.1, brakeZ - 0.01]}>
        <boxGeometry args={[0.14, 0.1, 0.05]} />
        <meshStandardMaterial ref={rig.rightBlinkerMatRef} color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.1} />
      </mesh>

      {/* Twin Exhaust Pipes + Boost Plumes */}
      {[-0.42, 0.42].map((ex, idx) => (
        <mesh key={`pipe-${idx}`} position={[ex, exhaustY, exhaustZ]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.07, 0.18, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
        </mesh>
      ))}
      <mesh ref={rig.exhaustLeftRef} position={[-0.42, exhaustY, exhaustZ - 0.12]} rotation={[Math.PI / 2, 0, 0]} scale={0.01}>
        <coneGeometry args={[0.16, 0.72, 10]} />
        <meshBasicMaterial color={plumeColor} transparent opacity={0.9} />
      </mesh>
      <mesh ref={rig.exhaustRightRef} position={[0.42, exhaustY, exhaustZ - 0.12]} rotation={[Math.PI / 2, 0, 0]} scale={0.01}>
        <coneGeometry args={[0.16, 0.72, 10]} />
        <meshBasicMaterial color={plumeColor} transparent opacity={0.9} />
      </mesh>

      {/* 4 Animated Wheels */}
      <group ref={rig.frontSteerLeftRef} position={[-wheelX, wheelY, wheelZ]}>
        <group ref={(el) => { rig.wheelRefs.current[0] = el }}>
          <WheelAssembly scale={wheelScale} rimColor={rimColor} caliperColor={caliperColor} hubColor={hubColor} whitewall={whitewall} />
        </group>
      </group>
      <group ref={rig.frontSteerRightRef} position={[wheelX, wheelY, wheelZ]}>
        <group ref={(el) => { rig.wheelRefs.current[1] = el }}>
          <WheelAssembly scale={wheelScale} rimColor={rimColor} caliperColor={caliperColor} hubColor={hubColor} whitewall={whitewall} />
        </group>
      </group>
      <group ref={(el) => { rig.wheelRefs.current[2] = el }} position={[-wheelX, wheelY, -wheelZ]}>
        <WheelAssembly scale={wheelScale} rimColor={rimColor} caliperColor={caliperColor} hubColor={hubColor} whitewall={whitewall} />
      </group>
      <group ref={(el) => { rig.wheelRefs.current[3] = el }} position={[wheelX, wheelY, -wheelZ]}>
        <WheelAssembly scale={wheelScale} rimColor={rimColor} caliperColor={caliperColor} hubColor={hubColor} whitewall={whitewall} />
      </group>
    </>
  )
}

function SafariRoverBody({ rig }: { rig: CarRigRefs }) {
  return (
    <group>
      <mesh castShadow position={[0, 0.3, 0]}>
        <boxGeometry args={[1.52, 0.18, 2.42]} />
        <meshStandardMaterial color="#141c24" roughness={0.62} metalness={0.38} />
      </mesh>
      <mesh castShadow position={[0, 0.28, 1.24]} rotation={[-0.42, 0, 0]}>
        <boxGeometry args={[1.18, 0.08, 0.38]} />
        <meshStandardMaterial color="#475569" roughness={0.42} metalness={0.65} />
      </mesh>
      {[-0.84, 0.84].map((rx, idx) => (
        <mesh key={`slider-${idx}`} castShadow position={[rx, 0.25, 0]}>
          <boxGeometry args={[0.16, 0.08, 1.1]} />
          <meshStandardMaterial color="#0f172a" roughness={0.55} metalness={0.4} />
        </mesh>
      ))}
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
      <mesh castShadow position={[0, 0.58, 0]}>
        <boxGeometry args={[1.56, 0.42, 2.24]} />
        <meshStandardMaterial map={rig.stripeTex} roughness={0.26} metalness={0.16} />
      </mesh>
      <mesh castShadow position={[0, 0.81, 0.76]}>
        <boxGeometry args={[1.02, 0.08, 0.72]} />
        <meshStandardMaterial color="#e7a95b" roughness={0.26} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.855, 0.72]}>
        <boxGeometry args={[0.58, 0.02, 0.3]} />
        <meshStandardMaterial color="#18222a" roughness={0.6} />
      </mesh>
      <mesh castShadow position={[0, 0.36, 1.2]}>
        <boxGeometry args={[1.64, 0.18, 0.18]} />
        <meshStandardMaterial color="#0f172a" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.58, 1.13]}>
        <boxGeometry args={[0.74, 0.24, 0.04]} />
        <meshStandardMaterial color="#0f172a" roughness={0.75} />
      </mesh>
      {/* Cabin */}
      <group position={[0, 0.8, -0.16]}>
        <mesh castShadow position={[0, 0.46, -0.06]}>
          <boxGeometry args={[1.24, 0.07, 1.18]} />
          <meshStandardMaterial color="#18222a" roughness={0.35} metalness={0.45} />
        </mesh>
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
        <mesh position={[0, 0.24, 0.49]} rotation={[-0.14, 0, 0]}>
          <boxGeometry args={[1.08, 0.34, 0.025]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.42} metalness={0.75} roughness={0.1} />
        </mesh>
        {[-0.59, 0.59].map((wx, idx) => (
          <mesh key={`swin-${idx}`} position={[wx, 0.24, -0.06]}>
            <boxGeometry args={[0.02, 0.3, 0.94]} />
            <meshStandardMaterial color="#0f172a" transparent opacity={0.48} metalness={0.75} roughness={0.12} />
          </mesh>
        ))}
      </group>
      {/* Roof Rack + Recovery Gear + 4-Pod Lightbar */}
      <group position={[0, 1.32, -0.22]}>
        <mesh castShadow>
          <boxGeometry args={[1.1, 0.06, 0.98]} />
          <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.55} />
        </mesh>
        {[-0.36, -0.14].map((tx, idx) => (
          <mesh key={`board-${idx}`} castShadow position={[tx, 0.06, -0.08]}>
            <boxGeometry args={[0.18, 0.04, 0.72]} />
            <meshStandardMaterial color="#f97316" roughness={0.5} />
          </mesh>
        ))}
        <mesh castShadow position={[0.32, 0.12, -0.24]}>
          <boxGeometry args={[0.22, 0.18, 0.28]} />
          <meshStandardMaterial color="#dc2626" roughness={0.45} />
        </mesh>
        <mesh castShadow position={[-0.58, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.98, 10]} />
          <meshStandardMaterial color="#0d9488" roughness={0.75} />
        </mesh>
        {[-0.34, -0.11, 0.11, 0.34].map((lx, lIdx) => (
          <mesh key={`pod-${lIdx}`} position={[lx, 0.08, 0.49]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.04, 10]} />
            <meshStandardMaterial color="#fffbeb" emissive="#fde68a" emissiveIntensity={1.7} />
          </mesh>
        ))}
      </group>
      {/* Rear Bumper & Spare Wheel */}
      <mesh castShadow position={[0, 0.36, -1.2]}>
        <boxGeometry args={[1.64, 0.18, 0.18]} />
        <meshStandardMaterial color="#0f172a" roughness={0.55} />
      </mesh>
      <group position={[0.22, 0.72, -1.22]} rotation={[0, Math.PI / 2, 0]}>
        <WheelAssembly scale={0.84} />
      </group>
      <group ref={rig.antennaRef} position={[-0.64, 1.32, -0.88]}>
        <mesh position={[0, 0.48, 0]}>
          <cylinderGeometry args={[0.018, 0.028, 0.96, 6]} />
          <meshStandardMaterial color="#e2e8f0" />
        </mesh>
        <mesh ref={rig.flagRef} position={[0, 0.88, -0.15]}>
          <boxGeometry args={[0.02, 0.16, 0.3]} />
          <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.35} />
        </mesh>
      </group>
      <SharedWheelsAndLights rig={rig} />
    </group>
  )
}

function ApexGtBody({ rig }: { rig: CarRigRefs }) {
  return (
    <group>
      {/* Carbon Front Splitter & Ground-Effect Side Skirts */}
      <mesh castShadow position={[0, 0.17, 0.05]}>
        <boxGeometry args={[1.76, 0.08, 2.58]} />
        <meshStandardMaterial color="#0b0f17" roughness={0.45} metalness={0.55} />
      </mesh>
      <mesh castShadow position={[0, 0.15, 1.35]} rotation={[-0.1, 0, 0]}>
        <boxGeometry args={[1.78, 0.05, 0.36]} />
        <meshStandardMaterial color="#ef4444" roughness={0.35} />
      </mesh>
      {/* Sculpted Crimson Supercar Body Shell */}
      <mesh castShadow position={[0, 0.42, 0]}>
        <boxGeometry args={[1.72, 0.32, 2.48]} />
        <meshStandardMaterial color="#dc2626" roughness={0.18} metalness={0.42} />
      </mesh>
      {/* White Center Racing Stripe */}
      <mesh position={[0, 0.585, 0.45]}>
        <boxGeometry args={[0.36, 0.012, 1.45]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.25} />
      </mesh>
      {/* Sloped Nose Wedge & Matte Carbon Hood Duct */}
      <mesh castShadow position={[0, 0.44, 1.05]} rotation={[0.18, 0, 0]}>
        <boxGeometry args={[1.48, 0.14, 0.52]} />
        <meshStandardMaterial color="#dc2626" roughness={0.18} metalness={0.42} />
      </mesh>
      <mesh position={[0, 0.59, 0.72]}>
        <boxGeometry args={[0.72, 0.03, 0.42]} />
        <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.6} />
      </mesh>
      {/* Wide Flared Wheel Haunches */}
      {[
        [-0.86, 0.44, 0.78],
        [0.86, 0.44, 0.78],
        [-0.88, 0.46, -0.78],
        [0.88, 0.46, -0.78],
      ].map((fp, idx) => (
        <mesh key={`gt-fender-${idx}`} castShadow position={fp as [number, number, number]}>
          <boxGeometry args={[0.24, 0.24, 0.72]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.22} metalness={0.38} />
        </mesh>
      ))}
      {/* Teardrop Glass Canopy & Roof Scoop */}
      <group position={[0, 0.69, -0.1]}>
        <mesh castShadow>
          <boxGeometry args={[1.24, 0.34, 1.18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.12} metalness={0.82} />
        </mesh>
        <mesh position={[0, 0.19, 0]}>
          <boxGeometry args={[1.04, 0.06, 0.88]} />
          <meshStandardMaterial color="#dc2626" roughness={0.2} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.25, -0.18]}>
          <boxGeometry args={[0.26, 0.1, 0.42]} />
          <meshStandardMaterial color="#0b0f17" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.04, 0.6]} rotation={[-0.45, 0, 0]}>
          <boxGeometry args={[1.1, 0.36, 0.03]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.48} metalness={0.85} roughness={0.08} />
        </mesh>
      </group>
      {/* Towering Twin-Pylon Carbon GT Wing */}
      <group position={[0, 0.88, -1.16]}>
        <mesh castShadow position={[0, 0.18, 0]} rotation={[0.08, 0, 0]}>
          <boxGeometry args={[1.84, 0.06, 0.38]} />
          <meshStandardMaterial color="#0b0f17" roughness={0.35} metalness={0.65} />
        </mesh>
        {[-0.92, 0.92].map((wx, idx) => (
          <mesh key={`endplate-${idx}`} position={[wx, 0.18, 0]}>
            <boxGeometry args={[0.04, 0.24, 0.44]} />
            <meshStandardMaterial color="#ef4444" roughness={0.25} />
          </mesh>
        ))}
        {[-0.48, 0.48].map((px, idx) => (
          <mesh key={`pylon-${idx}`} position={[px, -0.08, 0.04]}>
            <boxGeometry args={[0.06, 0.46, 0.18]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} />
          </mesh>
        ))}
      </group>
      {/* Rear Diffuser Fins */}
      <mesh position={[0, 0.22, -1.26]}>
        <boxGeometry args={[1.4, 0.16, 0.14]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} />
      </mesh>
      <group ref={rig.antennaRef} position={[0, 0.94, -0.58]}>
        <mesh>
          <boxGeometry args={[0.04, 0.16, 0.22]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
        <mesh ref={rig.flagRef} position={[0, 0.1, -0.05]}>
          <boxGeometry args={[0.02, 0.08, 0.14]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.6} />
        </mesh>
      </group>
      <SharedWheelsAndLights
        rig={rig}
        wheelX={0.92}
        wheelZ={0.78}
        wheelScale={0.88}
        wheelY={0.32}
        headlightY={0.44}
        headlightZ={1.24}
        brakeY={0.5}
        brakeZ={-1.24}
        exhaustY={0.25}
        exhaustZ={-1.32}
        rimColor="#fbbf24"
        caliperColor="#fbbf24"
        hubColor="#0f172a"
        plumeColor="#fb923c"
        headlightColor="#e0f2fe"
      />
    </group>
  )
}

function CyberBuggyBody({ rig }: { rig: CarRigRefs }) {
  return (
    <group>
      {/* High-Clearance Titanium Belly Pan & Cyan Shock Struts */}
      <mesh castShadow position={[0, 0.38, 0]}>
        <boxGeometry args={[1.24, 0.16, 2.28]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.65} />
      </mesh>
      {[
        [-0.74, 0.56, 0.78],
        [0.74, 0.56, 0.78],
        [-0.74, 0.56, -0.78],
        [0.74, 0.56, -0.78],
      ].map(([sx, sy, sz], idx) => (
        <mesh key={`cstrut-${idx}`} position={[sx, sy, sz]} rotation={[0, 0, sx < 0 ? 0.3 : -0.3]}>
          <cylinderGeometry args={[0.055, 0.055, 0.46, 8]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.7} />
        </mesh>
      ))}
      {/* Brushed Alloy Angular Pod Nose & Side Armour */}
      <mesh castShadow position={[0, 0.62, 0.2]}>
        <boxGeometry args={[1.38, 0.34, 1.85]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.28} metalness={0.72} />
      </mesh>
      <mesh castShadow position={[0, 0.64, 1.06]} rotation={[0.32, 0, 0]}>
        <boxGeometry args={[1.18, 0.22, 0.48]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.7} />
      </mesh>
      {/* Cyan Front LED Light-Blade Bar */}
      <mesh position={[0, 0.66, 1.24]}>
        <boxGeometry args={[1.12, 0.08, 0.06]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#38bdf8" emissiveIntensity={2.0} />
      </mesh>
      {/* Open Tubular Exoskeleton Roll-Cage */}
      <group position={[0, 0.92, -0.05]}>
        {[
          [-0.56, 0.2, 0.44],
          [0.56, 0.2, 0.44],
          [-0.56, 0.2, -0.54],
          [0.56, 0.2, -0.54],
        ].map((p, idx) => (
          <mesh key={`cage-${idx}`} castShadow position={p as [number, number, number]}>
            <cylinderGeometry args={[0.048, 0.048, 0.52, 8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.3} />
          </mesh>
        ))}
        {/* Roof Lightbar & Neon Cyan Edge Rails */}
        <mesh castShadow position={[0, 0.46, -0.05]}>
          <boxGeometry args={[1.18, 0.08, 1.06]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.65} />
        </mesh>
        <mesh position={[0, 0.46, 0.5]}>
          <boxGeometry args={[1.0, 0.08, 0.06]} />
          <meshStandardMaterial color="#e0f2fe" emissive="#38bdf8" emissiveIntensity={1.85} />
        </mesh>
      </group>
      {/* Twin Exposed Cyan Fusion Cores in Rear Cage */}
      {[-0.3, 0.3].map((cx, idx) => (
        <mesh key={`core-${idx}`} position={[cx, 0.72, -0.88]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.44, 12]} />
          <meshStandardMaterial color="#e0f2fe" emissive="#38bdf8" emissiveIntensity={1.6} />
        </mesh>
      ))}
      <group ref={rig.antennaRef} position={[0.56, 1.38, -0.55]}>
        <mesh position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.02, 0.025, 0.72, 6]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.9} />
        </mesh>
        <mesh ref={rig.flagRef} position={[0, 0.65, -0.14]}>
          <boxGeometry args={[0.02, 0.14, 0.28]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.1} />
        </mesh>
      </group>
      <SharedWheelsAndLights
        rig={rig}
        wheelX={0.98}
        wheelZ={0.8}
        wheelScale={1.14}
        wheelY={0.415}
        headlightY={0.66}
        headlightZ={1.22}
        brakeY={0.76}
        brakeZ={-1.15}
        exhaustY={0.44}
        exhaustZ={-1.26}
        rimColor="#38bdf8"
        caliperColor="#38bdf8"
        hubColor="#0f172a"
        plumeColor="#22d3ee"
        headlightColor="#e0f2fe"
      />
    </group>
  )
}

function RetroSurfVanBody({ rig }: { rig: CarRigRefs }) {
  return (
    <group>
      {/* Heavy Coastal Steel Chassis & Chrome Front Bumper */}
      <mesh castShadow position={[0, 0.28, 0]}>
        <boxGeometry args={[1.56, 0.16, 2.48]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </mesh>
      <mesh castShadow position={[0, 0.32, 1.28]}>
        <boxGeometry args={[1.66, 0.14, 0.14]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.18} />
      </mesh>
      {/* Lower Coastal Turquoise Van Skirt */}
      <mesh castShadow position={[0, 0.62, 0]}>
        <boxGeometry args={[1.58, 0.56, 2.46]} />
        <meshStandardMaterial color="#0d9488" roughness={0.32} metalness={0.18} />
      </mesh>
      {/* Cream Upper Cabin Box + Rounded Chrome Nose Emblem */}
      <mesh castShadow position={[0, 1.12, -0.02]}>
        <boxGeometry args={[1.52, 0.5, 2.38]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.68, 1.24]}>
        <cylinderGeometry args={[0.16, 0.16, 0.04, 16]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
      </mesh>
      {/* Panoramic Split Windshield & Side Windows */}
      <mesh position={[0, 1.12, 1.18]}>
        <boxGeometry args={[1.32, 0.34, 0.03]} />
        <meshStandardMaterial color="#38bdf8" transparent opacity={0.48} metalness={0.7} roughness={0.1} />
      </mesh>
      <mesh position={[0, 1.12, 1.195]}>
        <boxGeometry args={[0.05, 0.36, 0.03]} />
        <meshStandardMaterial color="#fef3c7" />
      </mesh>
      {[-0.77, 0.77].map((wx, idx) => (
        <mesh key={`vwin-${idx}`} position={[wx, 1.12, 0]}>
          <boxGeometry args={[0.03, 0.32, 1.98]} />
          <meshStandardMaterial color="#0f172a" transparent opacity={0.55} metalness={0.75} />
        </mesh>
      ))}
      {/* Chrome Roof Rack + Long Striped Surfboard */}
      <group position={[0, 1.4, -0.04]}>
        <mesh castShadow>
          <boxGeometry args={[1.26, 0.05, 1.72]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.78} roughness={0.24} />
        </mesh>
        <mesh castShadow position={[0.24, 0.08, 0.04]}>
          <boxGeometry args={[0.48, 0.07, 1.96]} />
          <meshStandardMaterial color="#fb923c" roughness={0.32} />
        </mesh>
        <mesh position={[0.24, 0.12, 0.04]}>
          <boxGeometry args={[0.14, 0.015, 1.88]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.3} />
        </mesh>
        {/* Rolled Side Awning */}
        <mesh castShadow position={[-0.72, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 1.65, 10]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.7} />
        </mesh>
      </group>
      {/* Rear Bumper & Ladder */}
      <mesh castShadow position={[0, 0.32, -1.28]}>
        <boxGeometry args={[1.66, 0.14, 0.14]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.18} />
      </mesh>
      <group ref={rig.antennaRef} position={[-0.62, 1.38, 0.9]}>
        <mesh position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.016, 0.022, 0.72, 6]} />
          <meshStandardMaterial color="#e2e8f0" />
        </mesh>
        <mesh ref={rig.flagRef} position={[0, 0.64, -0.14]}>
          <boxGeometry args={[0.02, 0.14, 0.28]} />
          <meshStandardMaterial color="#14b8a6" emissive="#0d9488" emissiveIntensity={0.45} />
        </mesh>
      </group>
      <SharedWheelsAndLights
        rig={rig}
        wheelX={0.86}
        wheelZ={0.76}
        wheelScale={0.94}
        wheelY={0.345}
        headlightY={0.62}
        headlightZ={1.24}
        brakeY={0.68}
        brakeZ={-1.24}
        exhaustY={0.28}
        exhaustZ={-1.32}
        rimColor="#fef3c7"
        caliperColor="#0d9488"
        hubColor="#e2e8f0"
        whitewall
        plumeColor="#fbbf24"
      />
    </group>
  )
}

export function CarModelView({ model, rig }: { model: CarModelId; rig: CarRigRefs }) {
  if (model === 'gt') return <ApexGtBody rig={rig} />
  if (model === 'cyber') return <CyberBuggyBody rig={rig} />
  if (model === 'retro') return <RetroSurfVanBody rig={rig} />
  return <SafariRoverBody rig={rig} />
}
