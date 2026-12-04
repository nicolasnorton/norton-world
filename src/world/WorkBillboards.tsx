import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { ALLOWED_PROJECTS, ZONES, type ProjectItem, type TimeOfDay } from '../data/worldData'
import type { RoverTelemetry } from './PlayerRover'
import { facingQuaternion, surfacePosition } from './planetMath'

const ZONE_COLOR_MAP = new Map(ZONES.map((z) => [z.id, z.color]))

function ProjectBillboard({
  project,
  telemetryRef,
  lowPower,
  timeOfDay,
}: {
  project: ProjectItem
  telemetryRef: MutableRefObject<RoverTelemetry>
  lowPower: boolean
  timeOfDay: TimeOfDay
}) {
  const billboardPos = useMemo(() => surfacePosition(project.billboardDir, 0), [project.billboardDir])
  const billboardNormal = useMemo(
    () => new THREE.Vector3(...project.billboardDir).normalize(),
    [project.billboardDir]
  )
  const billboardQuat = useMemo(
    () => facingQuaternion(project.billboardDir, project.billboardTargetDir),
    [project.billboardDir, project.billboardTargetDir]
  )
  const frontWorldDir = useMemo(
    () => new THREE.Vector3(0, 0, 1).applyQuaternion(billboardQuat).normalize(),
    [billboardQuat]
  )

  const htmlBoxRef = useRef<HTMLDivElement>(null)
  const tmpCamNormal = useMemo(() => new THREE.Vector3(), [])
  const tmpToCam = useMemo(() => new THREE.Vector3(), [])

  const [isNear, setIsNear] = useState(() => {
    const dx = telemetryRef.current.x - billboardPos.x
    const dy = telemetryRef.current.y - billboardPos.y
    const dz = telemetryRef.current.z - billboardPos.z
    return Math.hypot(dx, dy, dz) < 36
  })
  const [interactive, setInteractive] = useState(false)
  const [manualLive, setManualLive] = useState(false)
  const [iframeLoaded, setIframeLoaded] = useState(false)
  const [fallbackTex, setFallbackTex] = useState<THREE.Texture | null>(null)
  const checkTimerRef = useRef(0)

  const accentColor = ZONE_COLOR_MAP.get(project.zoneId) ?? '#e7a95b'
  const isTwilight = timeOfDay === 'twilight'

  // Load lightweight JPG screenshot onto the 3D screen plane for distant views
  useEffect(() => {
    let active = true
    const loader = new THREE.TextureLoader()
    loader.load(project.previewImage, (tex) => {
      if (!active) {
        tex.dispose()
        return
      }
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 4
      setFallbackTex(tex)
    })
    return () => {
      active = false
    }
  }, [project.previewImage])

  useEffect(() => {
    return () => {
      fallbackTex?.dispose()
    }
  }, [fallbackTex])

  // Hide backfacing, far-side, or distant HTML overlays without unmounting portals (prevents Drei removeChild error & globe bleed-through)
  useFrame((state, delta) => {
    tmpCamNormal.copy(state.camera.position).normalize()
    tmpToCam.copy(state.camera.position).sub(billboardPos)
    const camDist = tmpToCam.length()
    const frontDot = camDist > 0.01 ? frontWorldDir.dot(tmpToCam) / camDist : 1
    const planetDot = billboardNormal.dot(tmpCamNormal)

    const rovDist = Math.hypot(
      telemetryRef.current.x - billboardPos.x,
      telemetryRef.current.y - billboardPos.y,
      telemetryRef.current.z - billboardPos.z
    )
    const visibleHtml = frontDot > 0.12 && planetDot > 0.14 && rovDist < 38
    if (htmlBoxRef.current) {
      htmlBoxRef.current.style.display = visibleHtml ? 'flex' : 'none'
    }

    checkTimerRef.current += delta
    if (checkTimerRef.current < 0.25) return
    checkTimerRef.current = 0

    const shouldBeNear = rovDist < 34 && planetDot > 0.18
    if (shouldBeNear !== isNear) {
      setIsNear(shouldBeNear)
      if (!shouldBeNear) {
        setIframeLoaded(false)
        setManualLive(false)
        setInteractive(false)
      }
    }
    if (interactive && (rovDist > 28 || !visibleHtml)) {
      setInteractive(false)
    }
  })

  const showLiveIframe = isNear && project.iframeAllowed && (!lowPower || manualLive)

  return (
    <group position={billboardPos} quaternion={billboardQuat} scale={0.58}>
      {/* Concrete Footing Pads */}
      {[-3.1, 3.1].map((px, idx) => (
        <group key={`pillar-${idx}`} position={[px, 0, 0]}>
          <mesh receiveShadow castShadow position={[0, 0.2, 0]}>
            <boxGeometry args={[0.92, 0.4, 0.92]} />
            <meshStandardMaterial color="#475569" roughness={0.88} />
          </mesh>
          {/* Steel Support Stanchion */}
          <mesh castShadow position={[0, 2.25, 0]}>
            <cylinderGeometry args={[0.2, 0.24, 4.1, 10]} />
            <meshStandardMaterial color="#1e293b" metalness={0.68} roughness={0.34} />
          </mesh>
        </group>
      ))}

      {/* Lower Structural Cross-Beam */}
      <mesh castShadow position={[0, 2.42, 0]}>
        <boxGeometry args={[6.6, 0.24, 0.28]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.38} />
      </mesh>

      {/* Main Display Cabinet Frame (9.0m x 5.75m x 0.52m centered at y=5.45) */}
      <mesh castShadow receiveShadow position={[0, 5.45, 0]}>
        <boxGeometry args={[9.0, 5.75, 0.52]} />
        <meshStandardMaterial color="#0b1117" metalness={0.55} roughness={0.4} />
      </mesh>

      {/* Vertical Structural Ribs on Cabinet Back */}
      {[-2.8, 0, 2.8].map((rx, idx) => (
        <mesh key={`rib-${idx}`} castShadow position={[rx, 5.45, -0.32]}>
          <boxGeometry args={[0.24, 5.3, 0.18]} />
          <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.45} />
        </mesh>
      ))}

      {/* Top & Bottom LED Accent Strips */}
      <mesh position={[0, 8.26, 0.26]}>
        <boxGeometry args={[8.65, 0.08, 0.06]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={isTwilight ? 1.85 : 0.85}
        />
      </mesh>
      <mesh position={[0, 2.64, 0.26]}>
        <boxGeometry args={[8.65, 0.08, 0.06]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={isTwilight ? 1.45 : 0.65}
        />
      </mesh>

      {/* Overhead Light Hoods */}
      {[-2.6, 0, 2.6].map((lx, idx) => (
        <group key={`lamp-${idx}`} position={[lx, 8.5, 0.55]}>
          <mesh position={[0, 0, -0.35]} rotation={[0.3, 0, 0]}>
            <boxGeometry args={[0.09, 0.08, 0.72]} />
            <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.05, 0.02]}>
            <boxGeometry args={[0.56, 0.09, 0.22]} />
            <meshStandardMaterial
              color="#fef3c7"
              emissive="#fbbf24"
              emissiveIntensity={isTwilight ? 2.1 : 0.75}
            />
          </mesh>
        </group>
      ))}

      {/* WebGL Texture Fallback Screen (visible cleanly at all distances) */}
      <mesh position={[0, 5.45, 0.27]}>
        <planeGeometry args={[8.4, 5.25]} />
        <meshBasicMaterial
          key={fallbackTex ? 'tex-ready' : 'tex-loading'}
          map={fallbackTex ?? undefined}
          color={fallbackTex ? '#ffffff' : '#0f1722'}
        />
      </mesh>

      {/* Permanently Mounted Front-Culled 3D HTML Showcase (toggles display via ref to eliminate portal unmount crashes & bleed-through) */}
      <Html
        transform
        distanceFactor={3.5}
        position={[0, 5.45, 0.288]}
        zIndexRange={[8, 0]}
      >
        <div
          ref={htmlBoxRef}
          style={{
            width: 960,
            height: 600,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            pointerEvents: 'none',
            display: 'none',
          }}
          className="rounded-lg overflow-hidden bg-[#070b10] border border-white/20 shadow-2xl flex-col select-none"
        >
            {/* Billboard Browser Header (44px tall) */}
            <div
              style={{ height: 44, pointerEvents: 'auto' }}
              className="px-3.5 bg-[#0a1017]/95 border-b border-white/15 flex items-center justify-between gap-2 text-white shrink-0"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase shrink-0 ${
                    showLiveIframe
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                      : project.isDemo
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-400/35'
                        : 'bg-sky-500/20 text-sky-300 border border-sky-400/35'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      showLiveIframe ? 'bg-emerald-400 animate-pulse' : 'bg-current'
                    }`}
                  />
                  <span>{showLiveIframe ? 'LIVE' : project.isDemo ? 'DEMO' : 'PREVIEW'}</span>
                </span>
                <span className="font-semibold text-xs text-white truncate">{project.name}</span>
                <span className="text-[11px] font-mono text-slate-400 truncate hidden sm:inline">
                  {project.domainLabel}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {lowPower && project.iframeAllowed && !manualLive && (
                  <button
                    type="button"
                    onClick={() => setManualLive(true)}
                    className="px-2.5 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-medium cursor-pointer"
                  >
                    Load Live
                  </button>
                )}

                {showLiveIframe && (
                  <button
                    type="button"
                    onClick={() => {
                      setInteractive((v) => {
                        const next = !v
                        if (!next) window.focus()
                        return next
                      })
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                      interactive
                        ? 'bg-[#e7a95b] text-[#070b10]'
                        : 'bg-white/12 hover:bg-white/22 text-white border border-white/15'
                    }`}
                  >
                    {interactive ? 'Done • Drive' : 'Interact'}
                  </button>
                )}

                <a
                  href={project.href}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 rounded-full bg-[#e7a95b]/15 hover:bg-[#e7a95b]/25 border border-[#e7a95b]/45 text-[#fde68a] text-[11px] font-medium whitespace-nowrap"
                >
                  Open ↗
                </a>
              </div>
            </div>

            {/* Viewport Screen (960 x 556) */}
            <div className="relative flex-1 bg-[#070b10] overflow-hidden">
              <img
                src={project.previewImage}
                alt={project.name}
                width={960}
                height={556}
                className="absolute inset-0 w-full h-full object-cover object-top"
              />

              {showLiveIframe && (
                <iframe
                  src={project.href}
                  title={`${project.name} live billboard`}
                  loading="lazy"
                  allow="fullscreen"
                  onLoad={() => setIframeLoaded(true)}
                  style={{
                    pointerEvents: interactive ? 'auto' : 'none',
                  }}
                  className={`absolute inset-0 w-full h-full border-0 bg-white transition-opacity duration-500 ${
                    iframeLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}

              {!project.iframeAllowed && (
                <div
                  style={{ pointerEvents: 'auto' }}
                  className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-black/95 via-black/75 to-transparent flex items-center justify-between gap-3"
                >
                  <div className="text-xs text-slate-200">
                    <span className="font-semibold text-white">{project.name}</span> restricts external iframe embedding.
                  </div>
                  <a
                    href={project.href}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 px-3 py-1.5 rounded-full bg-[#e7a95b] text-[#070b10] text-xs font-semibold hover:brightness-105"
                  >
                    Open Live Site ↗
                  </a>
                </div>
              )}
            </div>
          </div>
      </Html>
    </group>
  )
}

export function WorkBillboards({
  telemetryRef,
  lowPower,
  timeOfDay,
}: {
  telemetryRef: MutableRefObject<RoverTelemetry>
  lowPower: boolean
  timeOfDay: TimeOfDay
}) {
  return (
    <group>
      {ALLOWED_PROJECTS.map((project) => (
        <ProjectBillboard
          key={project.id}
          project={project}
          telemetryRef={telemetryRef}
          lowPower={lowPower}
          timeOfDay={timeOfDay}
        />
      ))}
    </group>
  )
}
