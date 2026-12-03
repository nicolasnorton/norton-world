import { RigidBody } from '@react-three/rapier'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { createWoodPlankTexture } from './proceduralTextures'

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

function LetterBlock({
  letter,
  position,
  bg,
  fg,
}: {
  letter: string
  position: [number, number, number]
  bg: string
  fg: string
}) {
  const tex = useMemo(() => createLetterTexture(letter, bg, fg), [letter, bg, fg])
  useEffect(() => () => tex.dispose(), [tex])

  return (
    <RigidBody position={position} colliders="cuboid" mass={0.65} restitution={0.35} friction={0.6}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.18, 1.18, 1.18]} />
        <meshStandardMaterial map={tex} roughness={0.45} />
      </mesh>
    </RigidBody>
  )
}

export function InteractiveProps({ resetKey }: { resetKey: number }) {
  const letters = ['N', 'O', 'R', 'T', 'O', 'N']
  const crateTex = useMemo(() => createWoodPlankTexture(), [])
  useEffect(() => () => crateTex.dispose(), [crateTex])

  return (
    <group key={resetKey}>
      {/* Giant Knockable N O R T O N Letter Blocks in the Courtyard */}
      {letters.map((ch, idx) => (
        <LetterBlock
          key={`letter-${idx}`}
          letter={ch}
          position={[-3.75 + idx * 1.5, 0.72, -3.2]}
          bg={idx % 2 === 0 ? '#e7a95b' : '#1e293b'}
          fg={idx % 2 === 0 ? '#0e1418' : '#f8fafc'}
        />
      ))}

      {/* Stackable Wooden Crates near CRM Workshop */}
      {[
        [12.5, 0.55, -10.5],
        [13.6, 0.55, -10.5],
        [13.05, 1.5, -10.5],
        [18.8, 0.55, -9.8],
      ].map((pos, idx) => (
        <RigidBody
          key={`crate-${idx}`}
          position={pos as [number, number, number]}
          colliders="cuboid"
          mass={0.5}
          restitution={0.3}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.92, 0.92]} />
            <meshStandardMaterial map={crateTex} color="#e6c49f" roughness={0.82} />
          </mesh>
        </RigidBody>
      ))}

      {/* Knockable Traffic Cones near Lead Gen Boulevard */}
      {[
        [-12.2, 0.45, -10.2],
        [-11.0, 0.45, -11.4],
        [-13.4, 0.45, -11.6],
      ].map((pos, idx) => (
        <RigidBody
          key={`cone-${idx}`}
          position={pos as [number, number, number]}
          colliders="hull"
          mass={0.22}
          restitution={0.4}
        >
          <group>
            <mesh castShadow position={[0, -0.22, 0]}>
              <boxGeometry args={[0.62, 0.08, 0.62]} />
              <meshStandardMaterial color="#f97316" />
            </mesh>
            <mesh castShadow position={[0, 0.14, 0]}>
              <coneGeometry args={[0.24, 0.72, 10]} />
              <meshStandardMaterial color="#f97316" roughness={0.45} />
            </mesh>
          </group>
        </RigidBody>
      ))}

      {/* Playful Studio Beach Ball in the Courtyard */}
      <RigidBody position={[5.2, 0.9, 3.8]} colliders="ball" mass={0.35} restitution={0.72}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.72, 20, 20]} />
          <meshStandardMaterial color="#fb7185" roughness={0.32} />
        </mesh>
      </RigidBody>
    </group>
  )
}
