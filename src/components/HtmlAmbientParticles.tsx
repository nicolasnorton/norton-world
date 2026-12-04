import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const half = size / 2
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half)
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
    grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.78)')
    grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.2)')
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

function AmbientParticleLayers({
  reducedMotion,
  theme,
}: {
  reducedMotion: boolean
  theme: 'light' | 'dark'
}) {
  const fineRef = useRef<THREE.Points>(null)
  const motesRef = useRef<THREE.Points>(null)
  const pointerRef = useRef({ x: 0, y: 0 })
  const scrollRef = useRef(0)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2
      pointerRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2
    }
    const onScroll = () => {
      const doc = document.documentElement
      const maxScroll = Math.max(1, doc.scrollHeight - doc.clientHeight)
      scrollRef.current = window.scrollY / maxScroll
    }
    onScroll()
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const glowTexture = useMemo(() => createSoftGlowTexture(), [])
  useEffect(() => () => glowTexture.dispose(), [glowTexture])

  const { fineGeo, motesGeo, fineBase, motesBase } = useMemo(() => {
    const fineCount = 190
    const fPos = new Float32Array(fineCount * 3)
    const fCol = new Float32Array(fineCount * 3)
    const fBase = new Float32Array(fineCount * 3)

    const lightFine = [
      new THREE.Color('#c87917'),
      new THREE.Color('#0f766e'),
      new THREE.Color('#3b82f6'),
    ]
    const darkFine = [
      new THREE.Color('#e7a95b'),
      new THREE.Color('#2dd4bf'),
      new THREE.Color('#93c5fd'),
    ]
    const fPalette = theme === 'light' ? lightFine : darkFine

    for (let i = 0; i < fineCount; i++) {
      // Deterministic pseudo-random distribution for consistent framing
      const s1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453
      const s2 = Math.sin(i * 78.233 + 4.56) * 43758.5453
      const s3 = Math.sin(i * 39.425 + 7.89) * 43758.5453
      const rx = s1 - Math.floor(s1)
      const ry = s2 - Math.floor(s2)
      const rz = s3 - Math.floor(s3)

      const x = (rx - 0.5) * 22
      const y = (ry - 0.5) * 14
      const z = -6 + rz * 6.5

      fPos[i * 3] = x
      fPos[i * 3 + 1] = y
      fPos[i * 3 + 2] = z
      fBase[i * 3] = x
      fBase[i * 3 + 1] = y
      fBase[i * 3 + 2] = z

      const col = fPalette[i % fPalette.length]
      fCol[i * 3] = col.r
      fCol[i * 3 + 1] = col.g
      fCol[i * 3 + 2] = col.b
    }

    const fGeo = new THREE.BufferGeometry()
    fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3))
    fGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3))

    const moteCount = 56
    const mPos = new Float32Array(moteCount * 3)
    const mCol = new Float32Array(moteCount * 3)
    const mBase = new Float32Array(moteCount * 3)
    const mPalette =
      theme === 'light'
        ? [new THREE.Color('#d97706'), new THREE.Color('#0d9488')]
        : [new THREE.Color('#fbbf24'), new THREE.Color('#2dd4bf')]

    for (let i = 0; i < moteCount; i++) {
      const s1 = Math.sin(i * 29.17 + 2.1) * 28411.73
      const s2 = Math.sin(i * 51.83 + 6.4) * 28411.73
      const s3 = Math.sin(i * 19.61 + 9.2) * 28411.73
      const rx = s1 - Math.floor(s1)
      const ry = s2 - Math.floor(s2)
      const rz = s3 - Math.floor(s3)

      const x = (rx - 0.5) * 18
      const y = (ry - 0.5) * 12
      const z = -3.5 + rz * 4.5

      mPos[i * 3] = x
      mPos[i * 3 + 1] = y
      mPos[i * 3 + 2] = z
      mBase[i * 3] = x
      mBase[i * 3 + 1] = y
      mBase[i * 3 + 2] = z

      const col = mPalette[i % mPalette.length]
      mCol[i * 3] = col.r
      mCol[i * 3 + 1] = col.g
      mCol[i * 3 + 2] = col.b
    }

    const mGeo = new THREE.BufferGeometry()
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3))
    mGeo.setAttribute('color', new THREE.BufferAttribute(mCol, 3))

    return { fineGeo: fGeo, motesGeo: mGeo, fineBase: fBase, motesBase: mBase }
  }, [theme])

  useEffect(() => {
    return () => {
      fineGeo.dispose()
      motesGeo.dispose()
    }
  }, [fineGeo, motesGeo])

  useFrame(({ clock }, delta) => {
    if (reducedMotion) return
    const dt = Math.min(delta, 0.05)
    const t = clock.getElapsedTime()
    const px = pointerRef.current.x
    const py = pointerRef.current.y
    const scrollOffset = scrollRef.current * 4.2

    if (fineRef.current) {
      fineRef.current.rotation.y = THREE.MathUtils.lerp(
        fineRef.current.rotation.y,
        px * 0.08 + t * 0.014,
        dt * 2.5
      )
      fineRef.current.rotation.x = THREE.MathUtils.lerp(
        fineRef.current.rotation.x,
        -py * 0.05,
        dt * 2.5
      )
      fineRef.current.position.y = THREE.MathUtils.lerp(
        fineRef.current.position.y,
        scrollOffset * 0.45,
        dt * 4
      )

      const attr = fineGeo.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < attr.count; i++) {
        const bx = fineBase[i * 3]
        const by = fineBase[i * 3 + 1]
        const bz = fineBase[i * 3 + 2]
        attr.setXYZ(
          i,
          bx + Math.sin(t * 0.35 + i * 0.4) * 0.14,
          by + Math.cos(t * 0.28 + i * 0.7) * 0.16,
          bz
        )
      }
      attr.needsUpdate = true
    }

    if (motesRef.current) {
      motesRef.current.rotation.y = THREE.MathUtils.lerp(
        motesRef.current.rotation.y,
        -px * 0.12 - t * 0.018,
        dt * 2.2
      )
      motesRef.current.position.y = THREE.MathUtils.lerp(
        motesRef.current.position.y,
        scrollOffset * 0.75,
        dt * 4
      )

      const attr = motesGeo.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < attr.count; i++) {
        const bx = motesBase[i * 3]
        const by = motesBase[i * 3 + 1]
        const bz = motesBase[i * 3 + 2]
        attr.setXYZ(
          i,
          bx + Math.cos(t * 0.42 + i * 1.1) * 0.24,
          by + Math.sin(t * 0.38 + i * 0.9) * 0.28,
          bz + Math.sin(t * 0.25 + i) * 0.18
        )
      }
      attr.needsUpdate = true
    }
  })

  const blending = theme === 'light' ? THREE.NormalBlending : THREE.AdditiveBlending

  return (
    <>
      <points ref={fineRef} geometry={fineGeo}>
        <pointsMaterial
          map={glowTexture}
          size={theme === 'light' ? 0.19 : 0.22}
          vertexColors
          transparent
          opacity={theme === 'light' ? 0.58 : 0.8}
          depthWrite={false}
          blending={blending}
          sizeAttenuation
        />
      </points>

      <points ref={motesRef} geometry={motesGeo}>
        <pointsMaterial
          map={glowTexture}
          size={theme === 'light' ? 0.44 : 0.52}
          vertexColors
          transparent
          opacity={theme === 'light' ? 0.36 : 0.52}
          depthWrite={false}
          blending={blending}
          sizeAttenuation
        />
      </points>
    </>
  )
}

export function HtmlAmbientParticles({
  reducedMotion,
  theme = 'light',
}: {
  reducedMotion: boolean
  theme?: 'light' | 'dark'
}) {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    >
      <Canvas
        dpr={reducedMotion ? 1 : [1, 1.5]}
        gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
        frameloop={reducedMotion ? 'demand' : 'always'}
        camera={{ position: [0, 0, 8], fov: 50, near: 0.5, far: 30 }}
        className="w-full h-full"
      >
        <AmbientParticleLayers reducedMotion={reducedMotion} theme={theme} />
      </Canvas>
    </div>
  )
}
