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
      <mesh castShadow position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.17, 0.28, 1.5, 8]} />
        <meshStandardMaterial color="#61422c" roughness={0.9} />
      </mesh>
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

function SuspensionBridge({
  position,
  length,
  width,
  axis,
  isTwilight,
  woodTex,
  accentColor,
}: {
  position: [number, number, number]
  length: number
  width: number
  axis: 'x' | 'z'
  isTwilight: boolean
  woodTex: THREE.CanvasTexture
  accentColor: string
}) {
  const halfLen = length / 2
  const halfW = width / 2
  const postOffsets = [-halfLen + 4, -halfLen * 0.45, 0, halfLen * 0.45, halfLen - 4]
  const towerOffsets = [-halfLen + 7, halfLen - 7]

  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={position}
      rotation={[0, axis === 'x' ? Math.PI / 2 : 0, 0]}
    >
      {/* Flush Drivable Bridge Deck Collider (top at y = 0.0) */}
      <CuboidCollider args={[halfW, 0.2, halfLen]} position={[0, -0.2, 0]} />
      {/* Protective Side Guardrail Colliders */}
      <CuboidCollider args={[0.25, 0.6, halfLen]} position={[-halfW - 0.15, 0.5, 0]} />
      <CuboidCollider args={[0.25, 0.6, halfLen]} position={[halfW + 0.15, 0.5, 0]} />

      {/* Planked Timber Deck */}
      <mesh receiveShadow castShadow position={[0, -0.14, 0]}>
        <boxGeometry args={[width, 0.28, length]} />
        <meshStandardMaterial
          map={woodTex}
          color={isTwilight ? '#8c694b' : '#ffffff'}
          roughness={0.84}
        />
      </mesh>

      {/* Painted Center Guide Line */}
      <mesh position={[0, 0.01, 0]}>
        <boxGeometry args={[0.24, 0.015, length - 2]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={isTwilight ? 0.85 : 0.25}
        />
      </mesh>

      {/* Side Rails */}
      {[-halfW + 0.18, halfW - 0.18].map((rx, rIdx) => (
        <mesh key={`rail-${rIdx}`} castShadow position={[rx, 0.72, 0]}>
          <boxGeometry args={[0.16, 0.12, length]} />
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.45} />
        </mesh>
      ))}

      {/* Support Pilings & Illuminated Bridge Deck Posts */}
      {postOffsets.map((pz, idx) => (
        <group key={`bridge-post-${idx}`} position={[0, 0, pz]}>
          {[-halfW + 0.2, halfW - 0.2].map((px, pIdx) => (
            <group key={`side-${pIdx}`} position={[px, 0, 0]}>
              <mesh castShadow position={[0, -1.2, 0]}>
                <cylinderGeometry args={[0.26, 0.3, 2.6, 10]} />
                <meshStandardMaterial color="#4e3422" roughness={0.9} />
              </mesh>
              <mesh castShadow position={[0, 0.45, 0]}>
                <cylinderGeometry args={[0.14, 0.16, 0.9, 8]} />
                <meshStandardMaterial color="#1e293b" roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.98, 0]}>
                <sphereGeometry args={[0.14, 10, 10]} />
                <meshStandardMaterial
                  color="#fffbeb"
                  emissive={accentColor}
                  emissiveIntensity={isTwilight ? 2.2 : 0.95}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Architectural Suspension Towers + Diagonal Stay Cables */}
      {towerOffsets.map((tz, tIdx) => (
        <group key={`tower-${tIdx}`} position={[0, 0, tz]}>
          {[-halfW + 0.15, halfW - 0.15].map((tx, sIdx) => (
            <group key={`leg-${sIdx}`} position={[tx, 0, 0]}>
              <mesh castShadow position={[0, 3.2, 0]}>
                <boxGeometry args={[0.38, 6.4, 0.38]} />
                <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.38} />
              </mesh>
              {/* Angled Cable Stays */}
              <mesh position={[0, 3.4, -4.5]} rotation={[0.62, 0, 0]}>
                <cylinderGeometry args={[0.035, 0.035, 9.2, 6]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.65} />
              </mesh>
              <mesh position={[0, 3.4, 4.5]} rotation={[-0.62, 0, 0]}>
                <cylinderGeometry args={[0.035, 0.035, 9.2, 6]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.65} />
              </mesh>
            </group>
          ))}
          {/* Overhead Crossbeam */}
          <mesh castShadow position={[0, 6.2, 0]}>
            <boxGeometry args={[width + 0.6, 0.45, 0.45]} />
            <meshStandardMaterial color={accentColor} roughness={0.4} />
          </mesh>
        </group>
      ))}
    </RigidBody>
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
      // Mainland Perimeter & Meadow Clusters
      { x: -78, z: -72, s: 1.25 },
      { x: -66, z: -78, s: 1.0 },
      { x: -80, z: -22, s: 1.15 },
      { x: -76, z: 46, s: 1.3 },
      { x: -66, z: 74, s: 1.05 },
      { x: 74, z: -74, s: 1.3 },
      { x: 80, z: -38, s: 1.0 },
      { x: 78, z: 42, s: 1.18 },
      { x: 70, z: 72, s: 1.08 },
      { x: -24, z: -76, s: 1.15 },
      { x: 26, z: -76, s: 1.02 },
      { x: 56, z: -64, s: 1.12 },
      { x: -56, z: 74, s: 1.2 },
      { x: 48, z: 74, s: 1.04 },
      { x: -16, z: 22, s: 0.92 },
      { x: 18, z: -18, s: 0.98 },
      { x: -62, z: -18, s: 1.1 },
      { x: -38, z: -60, s: 1.14 },
      { x: 22, z: -54, s: 1.04 },
      { x: 64, z: -14, s: 1.16 },
      { x: 68, z: 28, s: 1.05 },
      { x: -72, z: 4, s: 1.0 },
      { x: -28, z: 58, s: 1.16 },
      { x: 26, z: 62, s: 1.08 },
      // East Island (Ads)
      { x: 150, z: -28, s: 1.15 },
      { x: 204, z: -28, s: 1.2 },
      { x: 152, z: 42, s: 1.1 },
      { x: 206, z: 40, s: 1.25 },
      { x: 214, z: -4, s: 1.05 },
      // West Island (Atelier)
      { x: -152, z: -20, s: 1.18 },
      { x: -206, z: -18, s: 1.12 },
      { x: -150, z: 50, s: 1.2 },
      { x: -208, z: 48, s: 1.25 },
      { x: -214, z: 12, s: 1.05 },
      // North Island (AI Lab)
      { x: -32, z: -152, s: 1.18 },
      { x: 32, z: -152, s: 1.12 },
      { x: -34, z: -208, s: 1.22 },
      { x: 34, z: -208, s: 1.2 },
      { x: -12, z: -216, s: 1.05 },
    ],
    []
  )

  const bushes = useMemo(
    () => [
      [-11, -15, '#fb7185'],
      [13, -17, '#f59e0b'],
      [-17, 9, '#f472b6'],
      [17, 7, '#34d399'],
      [-11, 28, '#f97316'],
      [12, 26, '#a78bfa'],
      [-34, -22, '#fb7185'],
      [34, -18, '#34d399'],
      [-46, 34, '#f59e0b'],
      [48, 30, '#f472b6'],
      [164, -10, '#34d399'],
      [194, 24, '#f59e0b'],
      [-164, 34, '#fb7185'],
      [-194, -4, '#f472b6'],
      [-18, -196, '#a78bfa'],
      [18, -162, '#38bdf8'],
    ] as [number, number, string][],
    []
  )

  const shorelineRocks = useMemo(
    () => [
      // Mainland
      [-94, -62, 2.4],
      [-95, -10, 2.1],
      [-93, 66, 2.5],
      [94, -56, 2.4],
      [95, 38, 2.2],
      [92, 76, 2.5],
      [-48, -95, 2.2],
      [42, -95, 2.6],
      [-42, 95, 2.1],
      [46, 95, 2.4],
      // East Island
      [228, -32, 2.2],
      [228, 36, 2.4],
      [162, -42, 2.0],
      [186, 58, 2.1],
      // West Island
      [-228, -24, 2.3],
      [-228, 44, 2.2],
      [-164, -34, 2.0],
      [-188, 66, 2.2],
      // North Island
      [-48, -228, 2.2],
      [48, -228, 2.4],
      [-52, -162, 2.0],
      [52, -186, 2.1],
    ],
    []
  )

  const mainlandRoads = useMemo(() => {
    const targets: Record<string, [number, number]> = {
      leadgen: [-48, -44],
      crm: [48, -44],
      dock: [0, 66],
      ads: [90, 8],
      atelier: [-90, 16],
      ailab: [0, -90],
    }
    return ZONES.filter((z) => z.id !== 'courtyard').map((z) => ({
      zone: z,
      tx: targets[z.id]?.[0] ?? z.position[0],
      tz: targets[z.id]?.[1] ?? z.position[2],
    }))
  }, [])

  return (
    <group>
      {/* Mainland, Pier & Outer Island Physics Colliders (All Top Surfaces Flush at y = 0.0) */}
      <RigidBody type="fixed" colliders={false}>
        {/* Central Mainland */}
        <CuboidCollider args={[90, 0.5, 90]} position={[0, -0.5, 0]} />
        <CuboidCollider args={[98, 0.4, 98]} position={[0, -0.7, 0]} />
        <CuboidCollider args={[2.8, 0.25, 10]} position={[0, -0.15, 102]} />

        {/* East Island (Ads) */}
        <CuboidCollider args={[48, 0.5, 48]} position={[178, -0.5, 8]} />
        <CuboidCollider args={[55, 0.4, 55]} position={[178, -0.7, 8]} />

        {/* West Island (Atelier) */}
        <CuboidCollider args={[48, 0.5, 48]} position={[-178, -0.5, 16]} />
        <CuboidCollider args={[55, 0.4, 55]} position={[-178, -0.7, 16]} />

        {/* North Island (AI Lab) */}
        <CuboidCollider args={[48, 0.5, 48]} position={[0, -0.5, -178]} />
        <CuboidCollider args={[55, 0.4, 55]} position={[0, -0.7, -178]} />
      </RigidBody>

      {/* 3 Long Drivable Suspension Bridges Connecting the 4 Islands */}
      <SuspensionBridge
        position={[110, 0, 8]}
        length={46}
        width={7.4}
        axis="x"
        isTwilight={isTwilight}
        woodTex={woodTex}
        accentColor="#34d399"
      />
      <SuspensionBridge
        position={[-110, 0, 16]}
        length={46}
        width={7.4}
        axis="x"
        isTwilight={isTwilight}
        woodTex={woodTex}
        accentColor="#fb7185"
      />
      <SuspensionBridge
        position={[0, 0, -110]}
        length={46}
        width={7.4}
        axis="z"
        isTwilight={isTwilight}
        woodTex={woodTex}
        accentColor="#a78bfa"
      />

      {/* Playable Wooden Stunt Ramps */}
      <RigidBody type="fixed" position={[16, 0.38, 12]} rotation={[-0.24, -0.65, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.3, 4.6]} />
          <meshStandardMaterial map={rampTex} roughness={0.72} />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" position={[-30, 0.38, -12]} rotation={[-0.24, 0.75, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.3, 4.6]} />
          <meshStandardMaterial map={rampTex} roughness={0.72} />
        </mesh>
      </RigidBody>

      {/* Central Mainland Beach & Meadow */}
      <mesh receiveShadow position={[0, -0.62, 0]}>
        <boxGeometry args={[196, 0.64, 196]} />
        <meshStandardMaterial map={sandTex} color={isTwilight ? '#9a8e74' : '#ffffff'} roughness={0.94} />
      </mesh>
      <mesh receiveShadow position={[0, -0.22, 0]}>
        <boxGeometry args={[180, 0.44, 180]} />
        <meshStandardMaterial map={meadowTex} color="#ffffff" roughness={0.88} />
      </mesh>

      {/* East Island (Ads) Beach, Meadow & Bridge Approach Road */}
      <group position={[178, 0, 8]}>
        <mesh receiveShadow position={[0, -0.62, 0]}>
          <boxGeometry args={[110, 0.64, 110]} />
          <meshStandardMaterial map={sandTex} color={isTwilight ? '#9a8e74' : '#ffffff'} roughness={0.94} />
        </mesh>
        <mesh receiveShadow position={[0, -0.22, 0]}>
          <boxGeometry args={[96, 0.44, 96]} />
          <meshStandardMaterial map={meadowTex} color="#ffffff" roughness={0.88} />
        </mesh>
        <mesh receiveShadow position={[-24, 0.018, 0]}>
          <boxGeometry args={[48, 0.036, 3.0]} />
          <meshStandardMaterial map={stoneTex} color={isTwilight ? '#8c7e6a' : '#fff5e2'} roughness={0.88} />
        </mesh>
      </group>

      {/* West Island (Atelier) Beach, Meadow & Bridge Approach Road */}
      <group position={[-178, 0, 16]}>
        <mesh receiveShadow position={[0, -0.62, 0]}>
          <boxGeometry args={[110, 0.64, 110]} />
          <meshStandardMaterial map={sandTex} color={isTwilight ? '#9a8e74' : '#ffffff'} roughness={0.94} />
        </mesh>
        <mesh receiveShadow position={[0, -0.22, 0]}>
          <boxGeometry args={[96, 0.44, 96]} />
          <meshStandardMaterial map={meadowTex} color="#ffffff" roughness={0.88} />
        </mesh>
        <mesh receiveShadow position={[24, 0.018, 0]}>
          <boxGeometry args={[48, 0.036, 3.0]} />
          <meshStandardMaterial map={stoneTex} color={isTwilight ? '#8c7e6a' : '#fff5e2'} roughness={0.88} />
        </mesh>
      </group>

      {/* North Island (AI Lab) Beach, Meadow & Bridge Approach Road */}
      <group position={[0, 0, -178]}>
        <mesh receiveShadow position={[0, -0.62, 0]}>
          <boxGeometry args={[110, 0.64, 110]} />
          <meshStandardMaterial map={sandTex} color={isTwilight ? '#9a8e74' : '#ffffff'} roughness={0.94} />
        </mesh>
        <mesh receiveShadow position={[0, -0.22, 0]}>
          <boxGeometry args={[96, 0.44, 96]} />
          <meshStandardMaterial map={meadowTex} color="#ffffff" roughness={0.88} />
        </mesh>
        <mesh receiveShadow position={[0, 0.018, 24]}>
          <boxGeometry args={[3.0, 0.036, 48]} />
          <meshStandardMaterial map={stoneTex} color={isTwilight ? '#8c7e6a' : '#fff5e2'} roughness={0.88} />
        </mesh>
      </group>

      {/* Subtle Raised Meadow Contours on Mainland */}
      {[
        [-58, -60, 24, 22],
        [60, -58, 22, 24],
        [-62, 56, 24, 20],
        [58, 60, 22, 22],
      ].map(([cx, cz, w, d], i) => (
        <mesh key={`mound-${i}`} receiveShadow position={[cx, 0.08, cz]}>
          <boxGeometry args={[w, 0.16, d]} />
          <meshStandardMaterial map={meadowTex} color={grassAccent} roughness={0.92} />
        </mesh>
      ))}

      {/* Central Sandstone Amphitheater Courtyard */}
      <mesh receiveShadow position={[0, 0.025, 0]}>
        <cylinderGeometry args={[7.4, 7.9, 0.05, 42]} />
        <meshStandardMaterial map={stoneTex} color={isTwilight ? '#9b8e7a' : '#fff8eb'} roughness={0.85} />
      </mesh>
      <mesh receiveShadow position={[0, 0.055, 0]}>
        <cylinderGeometry args={[4.4, 4.6, 0.02, 36]} />
        <meshStandardMaterial map={stoneTex} color={isTwilight ? '#857866' : '#f2e2c6'} roughness={0.88} />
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

      {/* Radial Mainland Roads (Bridge Approaches Stop Cleanly at Bridge Entrances) */}
      {mainlandRoads.map(({ zone: z, tx, tz }) => {
        const dist = Math.hypot(tx, tz)
        const angle = Math.atan2(tx, tz)
        const roadLen = Math.max(2, dist - 5.5)
        return (
          <group
            key={`road-${z.id}`}
            position={[tx * 0.5, 0, tz * 0.5]}
            rotation={[0, angle, 0]}
          >
            <mesh position={[0, 0.018, 0]} receiveShadow>
              <boxGeometry args={[2.8, 0.036, roadLen]} />
              <meshStandardMaterial map={stoneTex} color={isTwilight ? '#8c7e6a' : '#fff5e2'} roughness={0.88} />
            </mesh>
            <mesh position={[-1.5, 0.04, 0]} receiveShadow>
              <boxGeometry args={[0.2, 0.08, roadLen]} />
              <meshStandardMaterial color={curbColor} roughness={0.92} />
            </mesh>
            <mesh position={[1.5, 0.04, 0]} receiveShadow>
              <boxGeometry args={[0.2, 0.08, roadLen]} />
              <meshStandardMaterial color={curbColor} roughness={0.92} />
            </mesh>
            <RoadSignDecal label={z.shortName} color={z.color} zOffset={0} />
            <group position={[1.85, 0, 0]}>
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
      <group position={[0, 0, 102]}>
        <mesh receiveShadow castShadow position={[0, 0.02, 0]}>
          <boxGeometry args={[5.4, 0.22, 20]} />
          <meshStandardMaterial
            map={woodTex}
            color={isTwilight ? '#8c694b' : '#ffffff'}
            roughness={0.86}
          />
        </mesh>
        {[-8.5, -3.0, 2.5, 8.0].map((pz, idx) => (
          <group key={`piling-${idx}`}>
            <mesh castShadow position={[-2.4, -0.4, pz]}>
              <cylinderGeometry args={[0.22, 0.24, 1.5, 10]} />
              <meshStandardMaterial color="#4e3422" roughness={0.9} />
            </mesh>
            <mesh castShadow position={[2.4, -0.4, pz]}>
              <cylinderGeometry args={[0.22, 0.24, 1.5, 10]} />
              <meshStandardMaterial color="#4e3422" roughness={0.9} />
            </mesh>
            <mesh castShadow position={[-2.4, 0.42, pz]}>
              <cylinderGeometry args={[0.16, 0.19, 0.46, 10]} />
              <meshStandardMaterial color="#3b2619" roughness={0.85} />
            </mesh>
            <mesh castShadow position={[2.4, 0.42, pz]}>
              <cylinderGeometry args={[0.16, 0.19, 0.46, 10]} />
              <meshStandardMaterial color="#3b2619" roughness={0.85} />
            </mesh>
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

      {/* Painterly Trees Across All 4 Islands */}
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
      <group position={[-72, 0, 48]}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i / 8) * Math.PI * 2
          return (
            <mesh key={`stone-${i}`} castShadow position={[Math.cos(a) * 0.72, 0.14, Math.sin(a) * 0.72]}>
              <dodecahedronGeometry args={[0.2, 0]} />
              <meshStandardMaterial color="#64748b" roughness={0.92} />
            </mesh>
          )
        })}
        <mesh castShadow position={[0, 0.14, 0]} rotation={[0.1, 0.5, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.95, 8]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.9} />
        </mesh>
        <mesh castShadow position={[0, 0.16, 0]} rotation={[-0.1, -0.6, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.95, 8]} />
          <meshStandardMaterial color="#4a2e19" roughness={0.9} />
        </mesh>
        <mesh ref={flameRef} position={[0, 0.44, 0]}>
          <coneGeometry args={[0.24, 0.62, 8]} />
          <meshStandardMaterial color="#fb923c" emissive="#f97316" emissiveIntensity={isTwilight ? 2.4 : 1.5} />
        </mesh>
        <mesh castShadow receiveShadow position={[-1.9, 0.24, 0.4]} rotation={[Math.PI / 2, 0, 0.35]}>
          <cylinderGeometry args={[0.22, 0.24, 2.2, 10]} />
          <meshStandardMaterial color="#784b2a" roughness={0.88} />
        </mesh>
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
