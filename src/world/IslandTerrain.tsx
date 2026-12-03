import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useMemo } from 'react'
import { ZONES, type TimeOfDay } from '../data/worldData'

export function IslandTerrain({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const isTwilight = timeOfDay === 'twilight'
  const grassColor = isTwilight ? '#2b4a3c' : timeOfDay === 'golden' ? '#5e8e53' : '#55924d'
  const grassAccent = isTwilight ? '#223b30' : '#4a7a42'
  const sandColor = isTwilight ? '#8c7e62' : '#e6cf9e'
  const roadColor = isTwilight ? '#645a49' : '#d8be92'
  const curbColor = isTwilight ? '#4c463a' : '#baa074'

  const trees = useMemo(
    () => [
      { x: -31, z: -28, s: 1.15, type: 'pine' },
      { x: -27, z: -31, s: 0.9, type: 'cypress' },
      { x: -32, z: -8, s: 1.05, type: 'pine' },
      { x: -31, z: 19, s: 1.2, type: 'pine' },
      { x: -27, z: 29, s: 0.95, type: 'cypress' },
      { x: 29, z: -29, s: 1.25, type: 'pine' },
      { x: 32, z: -16, s: 0.95, type: 'cypress' },
      { x: 31, z: 16, s: 1.1, type: 'pine' },
      { x: 28, z: 28, s: 1.0, type: 'cypress' },
      { x: -8, z: -31, s: 1.1, type: 'pine' },
      { x: 10, z: -31, s: 0.95, type: 'cypress' },
      { x: 22, z: -26, s: 1.05, type: 'pine' },
      { x: -22, z: 29, s: 1.15, type: 'pine' },
      { x: 20, z: 30, s: 0.95, type: 'cypress' },
      { x: -9, z: 13, s: 0.85, type: 'cypress' },
      { x: 9, z: -9, s: 0.9, type: 'cypress' },
    ],
    []
  )

  const shorelineRocks = useMemo(
    () => [
      [-37, -24, 1.5],
      [-37, 4, 1.3],
      [-36, 26, 1.7],
      [37, -21, 1.6],
      [37, 15, 1.4],
      [35, 32, 1.6],
      [-18, -37, 1.4],
      [14, -37, 1.7],
      [-15, 37, 1.3],
      [17, 37, 1.5],
    ],
    []
  )

  return (
    <group>
      {/* Main Island & Timber Pier Physics Colliders */}
      <RigidBody type="fixed" colliders={false}>
        {/* Meadow + Plaza top surface at y = 0 */}
        <CuboidCollider args={[36, 0.5, 36]} position={[0, -0.5, 0]} />
        {/* Outer Sandy Beach step at y = -0.3 */}
        <CuboidCollider args={[40, 0.4, 40]} position={[0, -0.7, 0]} />
        {/* Timber Pier extending south from Contact Dock */}
        <CuboidCollider args={[2.8, 0.25, 8]} position={[0, -0.15, 39]} />
      </RigidBody>

      {/* Sandy Beach Base */}
      <mesh receiveShadow position={[0, -0.62, 0]}>
        <boxGeometry args={[79, 0.64, 79]} />
        <meshStandardMaterial color={sandColor} roughness={0.94} />
      </mesh>

      {/* Lush Sunlit Meadow Platform */}
      <mesh receiveShadow position={[0, -0.22, 0]}>
        <boxGeometry args={[71.5, 0.44, 71.5]} />
        <meshStandardMaterial color={grassColor} roughness={0.88} />
      </mesh>

      {/* Subtle Raised Meadow Contours */}
      {[
        [-24, -26, 10, 9],
        [25, -24, 9, 10],
        [-26, 24, 10, 8],
        [25, 25, 9, 9],
      ].map(([cx, cz, w, d], i) => (
        <mesh key={`mound-${i}`} receiveShadow position={[cx, 0.08, cz]}>
          <boxGeometry args={[w, 0.16, d]} />
          <meshStandardMaterial color={grassAccent} roughness={0.92} />
        </mesh>
      ))}

      {/* Central Sandstone Amphitheater Courtyard */}
      <mesh receiveShadow position={[0, 0.025, 0]}>
        <cylinderGeometry args={[7.4, 7.9, 0.05, 42]} />
        <meshStandardMaterial color={roadColor} roughness={0.85} />
      </mesh>
      <mesh receiveShadow position={[0, 0.055, 0]}>
        <cylinderGeometry args={[4.4, 4.6, 0.02, 36]} />
        <meshStandardMaterial color={curbColor} roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[6.95, 7.25, 44]} />
        <meshStandardMaterial color="#e7a95b" emissive="#e7a95b" emissiveIntensity={isTwilight ? 0.9 : 0.35} />
      </mesh>

      {/* Radial Sandstone Roads with Curbs to Each Zone */}
      {ZONES.filter((z) => z.id !== 'courtyard').map((z) => {
        const dx = z.position[0]
        const dz = z.position[2]
        const dist = Math.hypot(dx, dz)
        const angle = Math.atan2(dx, dz)
        const roadLen = Math.max(2, dist - 5.5)
        return (
          <group
            key={`road-${z.id}`}
            position={[dx * 0.5, 0, dz * 0.5]}
            rotation={[0, angle, 0]}
          >
            <mesh position={[0, 0.018, 0]} receiveShadow>
              <boxGeometry args={[2.6, 0.036, roadLen]} />
              <meshStandardMaterial color={roadColor} roughness={0.88} />
            </mesh>
            {/* Left & Right Stone Curbs */}
            <mesh position={[-1.4, 0.04, 0]} receiveShadow>
              <boxGeometry args={[0.2, 0.08, roadLen]} />
              <meshStandardMaterial color={curbColor} roughness={0.92} />
            </mesh>
            <mesh position={[1.4, 0.04, 0]} receiveShadow>
              <boxGeometry args={[0.2, 0.08, roadLen]} />
              <meshStandardMaterial color={curbColor} roughness={0.92} />
            </mesh>
            {/* Architectural Warm Road Bollard Midway */}
            <group position={[1.75, 0, 0]}>
              <mesh castShadow position={[0, 0.35, 0]}>
                <cylinderGeometry args={[0.09, 0.11, 0.7, 8]} />
                <meshStandardMaterial color="#273238" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.66, 0]}>
                <sphereGeometry args={[0.1, 10, 10]} />
                <meshStandardMaterial
                  color="#ffe7b8"
                  emissive="#f59e0b"
                  emissiveIntensity={isTwilight ? 1.8 : 0.7}
                />
              </mesh>
            </group>
          </group>
        )
      })}

      {/* Timber Pier Extending South from Contact Dock */}
      <group position={[0, 0, 39]}>
        <mesh receiveShadow castShadow position={[0, 0.02, 0]}>
          <boxGeometry args={[5.4, 0.22, 16]} />
          <meshStandardMaterial color="#7d5638" roughness={0.86} />
        </mesh>
        {[-6.5, -2.5, 1.5, 5.5].map((pz, idx) => (
          <group key={`piling-${idx}`}>
            <mesh castShadow position={[-2.4, -0.4, pz]}>
              <cylinderGeometry args={[0.22, 0.24, 1.5, 10]} />
              <meshStandardMaterial color="#4e3422" roughness={0.9} />
            </mesh>
            <mesh castShadow position={[2.4, -0.4, pz]}>
              <cylinderGeometry args={[0.22, 0.24, 1.5, 10]} />
              <meshStandardMaterial color="#4e3422" roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Stylized Trees (Pines & Coastal Cypresses) */}
      {trees.map((tree, idx) => (
        <group key={`tree-${idx}`} position={[tree.x, 0, tree.z]} scale={tree.s}>
          <mesh castShadow position={[0, 0.65, 0]}>
            <cylinderGeometry args={[0.18, 0.27, 1.3, 8]} />
            <meshStandardMaterial color="#5c402c" roughness={0.9} />
          </mesh>
          {tree.type === 'pine' ? (
            <>
              <mesh castShadow position={[0, 1.9, 0]}>
                <coneGeometry args={[1.35, 2.3, 7]} />
                <meshStandardMaterial color={isTwilight ? '#1e4231' : '#356b3d'} roughness={0.85} />
              </mesh>
              <mesh castShadow position={[0, 3.0, 0]}>
                <coneGeometry args={[0.95, 1.9, 7]} />
                <meshStandardMaterial color={isTwilight ? '#25523d' : '#44824b'} roughness={0.85} />
              </mesh>
            </>
          ) : (
            <mesh castShadow position={[0, 2.5, 0]}>
              <coneGeometry args={[0.72, 3.4, 8]} />
              <meshStandardMaterial color={isTwilight ? '#1b3d2d' : '#2f5d38'} roughness={0.86} />
            </mesh>
          )}
        </group>
      ))}

      {/* Coastal Granite Boulders */}
      {shorelineRocks.map(([rx, rz, s], idx) => (
        <mesh
          key={`rock-${idx}`}
          position={[rx, -0.15, rz]}
          scale={[s, s * 0.72, s * 0.9]}
          rotation={[0, idx * 0.7, 0]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[1.25, 0]} />
          <meshStandardMaterial color={isTwilight ? '#3a464b' : '#768287'} roughness={0.94} />
        </mesh>
      ))}
    </group>
  )
}
