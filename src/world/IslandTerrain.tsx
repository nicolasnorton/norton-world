import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ZONES, type TimeOfDay } from '../data/worldData'
import {
  createCompassRoseTexture,
  createMeadowTexture,
  createRampChevronTexture,
  createSandTexture,
  createStonePlazaTexture,
  createWoodPlankTexture,
} from './proceduralTextures'

function createRoadLabelTexture(label: string, accentColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.clearRect(0, 0, 256, 128)
    // Painted chalk/stencil border + arrow
    ctx.fillStyle = 'rgba(20, 24, 28, 0.72)'
    ctx.beginPath()
    ctx.roundRect(14, 24, 228, 80, 18)
    ctx.fill()

    ctx.strokeStyle = accentColor
    ctx.lineWidth = 4
    ctx.stroke()

    ctx.fillStyle = '#fff9ee'
    ctx.font = 'bold 28px "Space Grotesk", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label.toUpperCase(), 128, 56)

    // Direction chevron pointing toward the zone (+Z in local road space)
    ctx.fillStyle = accentColor
    ctx.beginPath()
    ctx.moveTo(128, 94)
    ctx.lineTo(112, 78)
    ctx.lineTo(144, 78)
    ctx.closePath()
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createPlazaHintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.clearRect(0, 0, 512, 128)
    ctx.fillStyle = 'rgba(20, 24, 28, 0.45)'
    ctx.beginPath()
    ctx.roundRect(18, 22, 476, 84, 20)
    ctx.fill()

    ctx.fillStyle = '#f8ecd7'
    ctx.font = 'bold 26px "Space Grotesk", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('WASD / JOYSTICK TO DRIVE  •  SPACE HOP', 256, 64)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function RoadSignDecal({
  label,
  color,
  zOffset,
}: {
  label: string
  color: string
  zOffset: number
}) {
  const tex = useMemo(() => createRoadLabelTexture(label, color), [label, color])
  useEffect(() => () => tex.dispose(), [tex])

  return (
    <mesh position={[0, 0.042, zOffset]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2.3, 1.15]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  )
}

function PainterlyTree({
  x,
  z,
  scale,
  isTwilight,
  idx,
}: {
  x: number
  z: number
  scale: number
  isTwilight: boolean
  idx: number
}) {
  const canopyRef = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    if (!canopyRef.current) return
    const t = clock.getElapsedTime()
    canopyRef.current.rotation.z = Math.sin(t * 1.3 + idx * 0.9) * 0.035
    canopyRef.current.rotation.x = Math.cos(t * 1.1 + idx * 0.6) * 0.025
  })

  const shadeLeaf = isTwilight ? '#1b3d2d' : '#326b3b'
  const midLeaf = isTwilight ? '#25523d' : '#4a8c45'
  const sunlitLeaf = isTwilight ? '#336b50' : '#74b554'

  return (
    <group position={[x, 0, z]} scale={scale}>
      {/* Trunk + slight root flare */}
      <mesh castShadow position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.17, 0.28, 1.5, 8]} />
        <meshStandardMaterial color="#61422c" roughness={0.9} />
      </mesh>

      {/* Painterly multi-sphere leaf cluster (Bruno Simon Foliage look) */}
      <group ref={canopyRef} position={[0, 1.55, 0]}>
        <mesh castShadow position={[-0.45, 0.3, 0.25]}>
          <icosahedronGeometry args={[0.88, 1]} />
          <meshStandardMaterial color={shadeLeaf} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0.48, 0.35, -0.22]}>
          <icosahedronGeometry args={[0.84, 1]} />
          <meshStandardMaterial color={midLeaf} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0.05, 0.9, 0.1]}>
          <icosahedronGeometry args={[0.96, 1]} />
          <meshStandardMaterial color={sunlitLeaf} roughness={0.82} />
        </mesh>
        <mesh castShadow position={[-0.1, 0.2, -0.45]}>
          <icosahedronGeometry args={[0.74, 1]} />
          <meshStandardMaterial color={midLeaf} roughness={0.85} />
        </mesh>
      </group>
    </group>
  )
}

export function IslandTerrain({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const isTwilight = timeOfDay === 'twilight'
  const grassAccent = isTwilight ? '#8ca89a' : '#dce8d5'
  const curbColor = isTwilight ? '#4c463a' : '#baa074'
  const flameRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (!flameRef.current) return
    const t = clock.getElapsedTime()
    flameRef.current.scale.y = 0.85 + Math.sin(t * 14) * 0.22
    flameRef.current.scale.x = 0.92 + Math.cos(t * 11) * 0.14
  })

  const plazaHintTex = useMemo(() => createPlazaHintTexture(), [])
  const meadowTex = useMemo(() => createMeadowTexture(timeOfDay), [timeOfDay])
  const stoneTex = useMemo(() => createStonePlazaTexture(), [])
  const sandTex = useMemo(() => createSandTexture(), [])
  const woodTex = useMemo(() => createWoodPlankTexture(), [])
  const rampTex = useMemo(() => createRampChevronTexture(), [])
  const compassTex = useMemo(() => createCompassRoseTexture(), [])

  useEffect(() => () => plazaHintTex.dispose(), [plazaHintTex])
  useEffect(() => () => meadowTex.dispose(), [meadowTex])
  useEffect(() => {
    return () => {
      stoneTex.dispose()
      sandTex.dispose()
      woodTex.dispose()
      rampTex.dispose()
      compassTex.dispose()
    }
  }, [stoneTex, sandTex, woodTex, rampTex, compassTex])

  const trees = useMemo(
    () => [
      { x: -31, z: -28, s: 1.15 },
      { x: -27, z: -31, s: 0.9 },
      { x: -32, z: -8, s: 1.05 },
      { x: -31, z: 19, s: 1.2 },
      { x: -27, z: 29, s: 0.95 },
      { x: 29, z: -29, s: 1.25 },
      { x: 32, z: -16, s: 0.95 },
      { x: 31, z: 16, s: 1.1 },
      { x: 28, z: 28, s: 1.0 },
      { x: -8, z: -31, s: 1.1 },
      { x: 10, z: -31, s: 0.95 },
      { x: 22, z: -26, s: 1.05 },
      { x: -22, z: 29, s: 1.15 },
      { x: 20, z: 30, s: 0.95 },
      { x: -9, z: 13, s: 0.85 },
      { x: 9, z: -9, s: 0.9 },
    ],
    []
  )

  const bushes = useMemo(
    () => [
      [-6.5, -9.5, '#fb7185'],
      [7.5, -11.2, '#f59e0b'],
      [-11.2, 4.5, '#f472b6'],
      [11.5, 3.2, '#34d399'],
      [-5.5, 16.2, '#f97316'],
      [6.2, 14.8, '#a78bfa'],
    ] as [number, number, string][],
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
        <CuboidCollider args={[36, 0.5, 36]} position={[0, -0.5, 0]} />
        <CuboidCollider args={[40, 0.4, 40]} position={[0, -0.7, 0]} />
        <CuboidCollider args={[2.8, 0.25, 8]} position={[0, -0.15, 39]} />
      </RigidBody>

      {/* Playable Wooden Stunt Ramp */}
      <RigidBody type="fixed" position={[9.2, 0.38, 7.2]} rotation={[-0.24, -0.65, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.3, 4.6]} />
          <meshStandardMaterial map={rampTex} roughness={0.72} />
        </mesh>
      </RigidBody>

      {/* Sandy Beach Base */}
      <mesh receiveShadow position={[0, -0.62, 0]}>
        <boxGeometry args={[79, 0.64, 79]} />
        <meshStandardMaterial
          map={sandTex}
          color={isTwilight ? '#9a8e74' : '#ffffff'}
          roughness={0.94}
        />
      </mesh>

      {/* Lush Sunlit Meadow Platform */}
      <mesh receiveShadow position={[0, -0.22, 0]}>
        <boxGeometry args={[71.5, 0.44, 71.5]} />
        <meshStandardMaterial map={meadowTex} color="#ffffff" roughness={0.88} />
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
          <meshStandardMaterial map={meadowTex} color={grassAccent} roughness={0.92} />
        </mesh>
      ))}

      {/* Central Sandstone Amphitheater Courtyard */}
      <mesh receiveShadow position={[0, 0.025, 0]}>
        <cylinderGeometry args={[7.4, 7.9, 0.05, 42]} />
        <meshStandardMaterial
          map={stoneTex}
          color={isTwilight ? '#9b8e7a' : '#fff8eb'}
          roughness={0.85}
        />
      </mesh>
      <mesh receiveShadow position={[0, 0.055, 0]}>
        <cylinderGeometry args={[4.4, 4.6, 0.02, 36]} />
        <meshStandardMaterial
          map={stoneTex}
          color={isTwilight ? '#857866' : '#f2e2c6'}
          roughness={0.88}
        />
      </mesh>
      <mesh position={[0, 0.068, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.8, 5.8]} />
        <meshBasicMaterial map={compassTex} transparent opacity={0.82} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[6.95, 7.25, 44]} />
        <meshStandardMaterial color="#e7a95b" emissive="#e7a95b" emissiveIntensity={isTwilight ? 0.9 : 0.35} />
      </mesh>

      {/* Painted Ground Prompt on Courtyard Plaza */}
      <mesh position={[0, 0.074, 2.35]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.1, 1.28]} />
        <meshBasicMaterial map={plazaHintTex} transparent depthWrite={false} />
      </mesh>

      {/* Radial Sandstone Roads with Curbs + Painted Direction Decals */}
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
              <meshStandardMaterial
                map={stoneTex}
                color={isTwilight ? '#8c7e6a' : '#fff5e2'}
                roughness={0.88}
              />
            </mesh>
            <mesh position={[-1.4, 0.04, 0]} receiveShadow>
              <boxGeometry args={[0.2, 0.08, roadLen]} />
              <meshStandardMaterial color={curbColor} roughness={0.92} />
            </mesh>
            <mesh position={[1.4, 0.04, 0]} receiveShadow>
              <boxGeometry args={[0.2, 0.08, roadLen]} />
              <meshStandardMaterial color={curbColor} roughness={0.92} />
            </mesh>
            <RoadSignDecal label={z.shortName} color={z.color} zOffset={0} />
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
          <meshStandardMaterial
            map={woodTex}
            color={isTwilight ? '#8c694b' : '#ffffff'}
            roughness={0.86}
          />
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
            {/* Mooring Bollard Posts */}
            <mesh castShadow position={[-2.4, 0.42, pz]}>
              <cylinderGeometry args={[0.16, 0.19, 0.46, 10]} />
              <meshStandardMaterial color="#3b2619" roughness={0.85} />
            </mesh>
            <mesh castShadow position={[2.4, 0.42, pz]}>
              <cylinderGeometry args={[0.16, 0.19, 0.46, 10]} />
              <meshStandardMaterial color="#3b2619" roughness={0.85} />
            </mesh>
            {/* Pier Warm Beacon Lanterns */}
            {idx % 2 === 0 && (
              <>
                <mesh position={[-2.4, 0.72, pz]}>
                  <sphereGeometry args={[0.13, 10, 10]} />
                  <meshStandardMaterial
                    color="#fff4d6"
                    emissive="#f59e0b"
                    emissiveIntensity={isTwilight ? 2.1 : 0.85}
                  />
                </mesh>
                <mesh position={[2.4, 0.72, pz]}>
                  <sphereGeometry args={[0.13, 10, 10]} />
                  <meshStandardMaterial
                    color="#fff4d6"
                    emissive="#f59e0b"
                    emissiveIntensity={isTwilight ? 2.1 : 0.85}
                  />
                </mesh>
              </>
            )}
          </group>
        ))}
      </group>

      {/* Painterly Trees */}
      {trees.map((tree, idx) => (
        <PainterlyTree
          key={`tree-${idx}`}
          x={tree.x}
          z={tree.z}
          scale={tree.s}
          isTwilight={isTwilight}
          idx={idx}
        />
      ))}

      {/* Flowering Coastal Bushes */}
      {bushes.map(([bx, bz, bloom], idx) => (
        <group key={`bush-${idx}`} position={[bx, 0, bz]}>
          <mesh castShadow position={[0, 0.35, 0]}>
            <icosahedronGeometry args={[0.52, 1]} />
            <meshStandardMaterial color={isTwilight ? '#1f4433' : '#3d7d40'} roughness={0.88} />
          </mesh>
          <mesh position={[0.2, 0.55, 0.18]}>
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshStandardMaterial color={bloom} roughness={0.6} />
          </mesh>
          <mesh position={[-0.22, 0.48, -0.14]}>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshStandardMaterial color={bloom} roughness={0.6} />
          </mesh>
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

      {/* Cozy Northwest Beach Campfire & Striped Umbrella Nook */}
      <group position={[-25, 0, 17]}>
        {/* Ring of Firepit Stones */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i / 8) * Math.PI * 2
          return (
            <mesh key={`stone-${i}`} castShadow position={[Math.cos(a) * 0.72, 0.14, Math.sin(a) * 0.72]}>
              <dodecahedronGeometry args={[0.2, 0]} />
              <meshStandardMaterial color="#64748b" roughness={0.92} />
            </mesh>
          )
        })}
        {/* Crossed Timber Logs */}
        <mesh castShadow position={[0, 0.14, 0]} rotation={[0.1, 0.5, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.95, 8]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.9} />
        </mesh>
        <mesh castShadow position={[0, 0.16, 0]} rotation={[-0.1, -0.6, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.95, 8]} />
          <meshStandardMaterial color="#4a2e19" roughness={0.9} />
        </mesh>
        {/* Flickering Campfire Flame */}
        <mesh ref={flameRef} position={[0, 0.44, 0]}>
          <coneGeometry args={[0.24, 0.62, 8]} />
          <meshStandardMaterial color="#fb923c" emissive="#f97316" emissiveIntensity={isTwilight ? 2.4 : 1.5} />
        </mesh>
        {/* Timber Seating Log Bench */}
        <mesh castShadow receiveShadow position={[-1.9, 0.24, 0.4]} rotation={[Math.PI / 2, 0, 0.35]}>
          <cylinderGeometry args={[0.22, 0.24, 2.2, 10]} />
          <meshStandardMaterial color="#784b2a" roughness={0.88} />
        </mesh>
        {/* Striped Coastal Beach Umbrella */}
        <group position={[1.6, 0, -1.3]}>
          <mesh castShadow position={[0, 1.35, 0]}>
            <cylinderGeometry args={[0.05, 0.06, 2.7, 8]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.6} />
          </mesh>
          <mesh castShadow position={[0, 2.58, 0]} rotation={[0.12, 0, 0.08]}>
            <coneGeometry args={[1.65, 0.62, 8]} />
            <meshStandardMaterial color="#ef4444" roughness={0.7} />
          </mesh>
          <mesh position={[0, 2.6, 0]} rotation={[0.12, Math.PI / 8, 0.08]}>
            <coneGeometry args={[1.63, 0.61, 4]} />
            <meshStandardMaterial color="#fffbeb" roughness={0.7} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
