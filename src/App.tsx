import { Camera, Car, Compass, MessageCircle, Moon, RotateCcw, Settings, Sun, Sunset, Volume2, VolumeX } from 'lucide-react'
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { HtmlFallback } from './components/HtmlFallback'
import { IntroLoader } from './components/IntroLoader'
import { Minimap } from './components/Minimap'
import { VirtualJoystick } from './components/VirtualJoystick'
import { ZoneDrawer } from './components/ZoneDrawer'
import { CAMERA_MODES, CAR_MODELS, ZONES, type CameraMode, type CarModelId, type TimeOfDay } from './data/worldData'
import { soundEngine } from './lib/soundEngine'
import { getWhatsAppUrl } from './lib/whatsappLink'
import type { RoverTelemetry, TouchVector } from './world/PlayerRover'

const LazyWorldScene = lazy(() =>
  import('./components/WorldScene').then((mod) => ({ default: mod.WorldScene }))
)

const TIME_ORDER: TimeOfDay[] = ['golden', 'day', 'twilight']
const TIME_LABELS: Record<TimeOfDay, string> = {
  golden: 'Golden Hour',
  day: 'Daylight',
  twilight: 'Twilight',
}

function SpeedTelemetryPill({
  telemetryRef,
  boostRef,
}: {
  telemetryRef: React.MutableRefObject<RoverTelemetry>
  boostRef: React.MutableRefObject<boolean>
}) {
  const speedTextRef = useRef<HTMLSpanElement>(null)
  const fillBarRef = useRef<HTMLDivElement>(null)
  const boostDotRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let rafId = 0
    const tick = () => {
      const spd = telemetryRef.current.speed
      const kmh = Math.round(spd * 3.4)
      const pct = Math.min(100, Math.round((spd / 29.0) * 100))
      const boosting = boostRef.current || spd > 19.5

      if (speedTextRef.current) {
        speedTextRef.current.textContent = `${kmh}`
      }
      if (fillBarRef.current) {
        fillBarRef.current.style.width = `${pct}%`
        fillBarRef.current.style.backgroundColor = boosting ? '#38bdf8' : '#e7a95b'
      }
      if (boostDotRef.current) {
        boostDotRef.current.style.opacity = boosting ? '1' : '0.35'
        boostDotRef.current.style.backgroundColor = boosting ? '#38bdf8' : '#e7a95b'
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [telemetryRef, boostRef])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-20 bottom-[144px] left-4 md:bottom-3 md:left-auto md:right-4 rounded-full world-glass px-3 py-1.5 flex items-center gap-2 text-[11px] font-mono shadow-lg"
    >
      <span ref={boostDotRef} className="w-2 h-2 rounded-full bg-[#e7a95b] transition-opacity" />
      <span ref={speedTextRef} className="w-6 text-right font-semibold text-white tabular-nums">
        0
      </span>
      <span className="text-slate-400 text-[10px]">km/h</span>
      <div className="w-12 h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div
          ref={fillBarRef}
          className="h-full rounded-full bg-[#e7a95b] transition-[background-color] duration-150"
          style={{ width: '0%' }}
        />
      </div>
    </div>
  )
}

export default function App() {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const initialHtml =
    typeof window !== 'undefined' &&
    (window.location.pathname.startsWith('/html') || prefersReducedMotion)

  const [mode, setMode] = useState<'3d' | 'html'>(initialHtml ? 'html' : '3d')
  const [sceneReady, setSceneReady] = useState(false)
  const [introDone, setIntroDone] = useState(prefersReducedMotion || initialHtml)
  const [paused, setPaused] = useState(false)
  const [lowPower, setLowPower] = useState(false)
  const [muted, setMuted] = useState(true)
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('golden')
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase')
  const [carModel, setCarModel] = useState<CarModelId>('rover')
  const [resetPropsKey, setResetPropsKey] = useState(0)
  const [teleportTarget, setTeleportTarget] = useState<[number, number, number] | null>(null)
  const [activeZoneId, setActiveZoneId] = useState<string | null>('courtyard')
  const [drawerZoneId, setDrawerZoneId] = useState<string | null>(null)
  const [mobileZonesOpen, setMobileZonesOpen] = useState(false)
  const [mobileCamOpen, setMobileCamOpen] = useState(false)
  const [mobileCarOpen, setMobileCarOpen] = useState(false)
  const [foundSecrets, setFoundSecrets] = useState<string[]>([])
  const [secretToast, setSecretToast] = useState<{ title: string; count: number } | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  const touchInputRef = useRef<TouchVector>({ x: 0, y: 0 })
  const boostRef = useRef(false)
  const hopTriggerRef = useRef(false)
  const telemetryRef = useRef<RoverTelemetry>({
    x: 0,
    y: 37.88,
    z: 2.98,
    yaw: Math.PI,
    speed: 0,
    upX: 0,
    upY: 0.9969,
    upZ: 0.0785,
    fwdX: 0,
    fwdY: 0.0785,
    fwdZ: -0.9969,
  })
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    soundEngine.setMuted(muted)
  }, [muted])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      soundEngine.dispose()
    }
  }, [])

  const handleSecretFound = useCallback((id: string, title: string) => {
    setFoundSecrets((prev) => {
      if (prev.includes(id)) return prev
      const next = [...prev, id]
      soundEngine.playEasterEggChime()
      setSecretToast({ title, count: next.length })
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      toastTimerRef.current = window.setTimeout(() => {
        setSecretToast(null)
      }, 3600)
      return next
    })
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (paused && mode === '3d') {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [paused, mode])

  const handleZoneChange = useCallback((zoneId: string | null) => {
    setActiveZoneId(zoneId)
    if (zoneId && zoneId !== 'courtyard') {
      setDrawerZoneId(zoneId)
    }
  }, [])

  const cycleCameraMode = useCallback(() => {
    setCameraMode((cur) => {
      const idx = CAMERA_MODES.findIndex((m) => m.id === cur)
      return CAMERA_MODES[(idx + 1) % CAMERA_MODES.length].id
    })
  }, [])

  const cycleCarModel = useCallback(() => {
    setCarModel((cur) => {
      const idx = CAR_MODELS.findIndex((c) => c.id === cur)
      return CAR_MODELS[(idx + 1) % CAR_MODELS.length].id
    })
  }, [])

  const teleportToZone = useCallback((zoneId: string) => {
    const z = ZONES.find((item) => item.id === zoneId)
    if (!z) return
    setTeleportTarget(z.position)
    setActiveZoneId(z.id)
    setDrawerZoneId(z.id)
    setMobileZonesOpen(false)
    setMobileCamOpen(false)
    setMobileCarOpen(false)
  }, [])

  function cycleTimeOfDay() {
    setTimeOfDay((cur) => TIME_ORDER[(TIME_ORDER.indexOf(cur) + 1) % TIME_ORDER.length])
  }

  function openHtmlFallback() {
    window.history.replaceState(null, '', '/html')
    setPaused(false)
    setMuted(true)
    setMode('html')
  }

  function enter3D() {
    window.history.replaceState(null, '', '/')
    setMode('3d')
    setPaused(false)
  }

  if (mode === 'html') {
    return <HtmlFallback onEnter3D={enter3D} reducedMotion={prefersReducedMotion} />
  }

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#244e78] text-white select-none">
      {/* Skip link for keyboard / accessibility */}
      <button
        type="button"
        onClick={openHtmlFallback}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#e7a95b] focus:text-black focus:rounded-lg"
      >
        Skip to HTML Work Page
      </button>

      {/* Lazy-loaded 3D Coastal World */}
      <Suspense
        fallback={
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#0e1418] text-sm text-slate-200">
            <span className="w-3 h-3 rounded-full bg-[#e7a95b] animate-ping" />
            <span>Loading 3D Portfolio Island…</span>
          </div>
        }
      >
        <LazyWorldScene
          teleportTarget={teleportTarget}
          onTeleportComplete={() => setTeleportTarget(null)}
          lowPower={lowPower}
          paused={paused}
          timeOfDay={timeOfDay}
          cameraMode={cameraMode}
          carModel={carModel}
          resetPropsKey={resetPropsKey}
          activeZoneId={activeZoneId}
          foundSecrets={foundSecrets}
          touchInputRef={touchInputRef}
          boostRef={boostRef}
          hopTriggerRef={hopTriggerRef}
          telemetryRef={telemetryRef}
          onZoneChange={handleZoneChange}
          onSelectZone={teleportToZone}
          onCycleCameraMode={cycleCameraMode}
          onCycleCarModel={cycleCarModel}
          onSecretFound={handleSecretFound}
          onSceneReady={() => setSceneReady(true)}
        />
      </Suspense>

      {!introDone && (
        <IntroLoader
          ready={sceneReady}
          onComplete={() => setIntroDone(true)}
          onOpenHtml={openHtmlFallback}
        />
      )}

      {/* Easter Egg Discovery Toast */}
      {secretToast && (
        <div
          role="status"
          className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full world-glass border border-[#e7a95b]/70 text-xs font-semibold text-amber-100 shadow-2xl flex items-center gap-2 whitespace-nowrap animate-bounce"
        >
          <span className="text-[#fbbf24]">★</span>
          <span>{secretToast.title}</span>
          <span className="text-[#e7a95b] font-mono">({secretToast.count}/3)</span>
        </div>
      )}

      {/* Top HUD Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 px-2.5 py-2.5 sm:p-4 flex items-center justify-between gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => teleportToZone('courtyard')}
          className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 rounded-full world-glass px-2.5 py-1.5 sm:px-3.5 sm:py-2 cursor-pointer hover:border-[#e7a95b]/60 transition-colors shrink-0 whitespace-nowrap"
        >
          <span className="w-2 h-2 rounded-full bg-[#e7a95b] shrink-0" />
          <span className="font-semibold text-xs sm:text-sm sm:hidden">Norton</span>
          <span className="font-semibold text-xs sm:text-sm hidden sm:inline">Nicolás Norton</span>
          <span className="text-[11px] text-slate-300 hidden xl:inline">
            • WASD Drive • Space Jump • G Car • V Camera • $50/hr
          </span>
          {foundSecrets.length > 0 && (
            <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-[#e7a95b]/20 text-[#fbbf24] text-[10px] font-mono font-semibold">
              ★ {foundSecrets.length}/3
            </span>
          )}
        </button>

        <div className="pointer-events-auto flex items-center gap-1 sm:gap-2">
          {/* Desktop 4-Model Car Selector */}
          <div
            role="group"
            aria-label="Car model"
            className="hidden lg:inline-flex items-center gap-0.5 rounded-full world-glass p-1"
          >
            <Car className="w-3.5 h-3.5 text-[#e7a95b] mx-1.5 shrink-0" />
            {CAR_MODELS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCarModel(c.id)}
                title={`${c.label} — ${c.tagline}`}
                className={`px-2 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  carModel === c.id
                    ? 'bg-[#e7a95b] text-[#0e1418]'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                {c.shortLabel}
              </button>
            ))}
          </div>

          {/* Desktop 4-Mode Camera Selector */}
          <div
            role="group"
            aria-label="Camera mode"
            className="hidden lg:inline-flex items-center gap-0.5 rounded-full world-glass p-1"
          >
            <Camera className="w-3.5 h-3.5 text-[#e7a95b] mx-1.5 shrink-0" />
            {CAMERA_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setCameraMode(m.id)}
                title={`${m.label}: ${m.description}`}
                className={`px-2 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  cameraMode === m.id
                    ? 'bg-[#e7a95b] text-[#0e1418]'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                {m.shortLabel}
              </button>
            ))}
          </div>

          {/* Instant WhatsApp Contact CTA */}
          <a
            href={getWhatsAppUrl('Hi Nicolás, I explored norton-world and want to discuss a project.')}
            target="_blank"
            rel="noreferrer"
            aria-label="Instant WhatsApp chat"
            title="Chat on WhatsApp (+593 97 869 2413)"
            className="inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#051a12] text-[11px] font-semibold shadow-lg shadow-emerald-500/20 transition-colors shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>

          {/* Mobile/Tablet Quick Zone Menu Toggle */}
          <button
            type="button"
            onClick={() => {
              setMobileZonesOpen((v) => !v)
              setMobileCamOpen(false)
              setMobileCarOpen(false)
            }}
            aria-label="Zones menu"
            className="md:hidden inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-full world-glass text-[11px] font-medium cursor-pointer shrink-0"
            aria-expanded={mobileZonesOpen}
          >
            <Compass className="w-3.5 h-3.5 text-[#e7a95b]" />
            <span className="hidden sm:inline">Zones</span>
          </button>

          {/* Mobile/Tablet Car Model Toggle */}
          <button
            type="button"
            onClick={() => {
              setMobileCarOpen((v) => !v)
              setMobileCamOpen(false)
              setMobileZonesOpen(false)
            }}
            aria-label={`Car model (currently ${carModel})`}
            aria-expanded={mobileCarOpen}
            className="lg:hidden p-1.5 sm:p-2 rounded-full world-glass hover:border-[#e7a95b]/60 cursor-pointer shrink-0"
          >
            <Car className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#e7a95b]" />
          </button>

          {/* Mobile/Tablet Camera Mode Toggle */}
          <button
            type="button"
            onClick={() => {
              setMobileCamOpen((v) => !v)
              setMobileZonesOpen(false)
              setMobileCarOpen(false)
            }}
            aria-label={`Camera mode (currently ${cameraMode})`}
            aria-expanded={mobileCamOpen}
            className="lg:hidden p-1.5 sm:p-2 rounded-full world-glass hover:border-[#e7a95b]/60 cursor-pointer shrink-0"
          >
            <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#e7a95b]" />
          </button>

          {/* Time-of-Day Preset Toggle */}
          <button
            type="button"
            onClick={cycleTimeOfDay}
            title={`Lighting: ${TIME_LABELS[timeOfDay]}`}
            aria-label={`Switch lighting (currently ${TIME_LABELS[timeOfDay]})`}
            className="p-1.5 sm:p-2 rounded-full world-glass hover:border-[#e7a95b]/60 cursor-pointer"
          >
            {timeOfDay === 'golden' ? (
              <Sunset className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#f59e0b]" />
            ) : timeOfDay === 'day' ? (
              <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#fde047]" />
            ) : (
              <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#93c5fd]" />
            )}
          </button>

          {/* Audio Toggle */}
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute rover audio' : 'Mute rover audio'}
            className="p-1.5 sm:p-2 rounded-full world-glass hover:border-[#e7a95b]/60 cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#e7a95b]" />
            )}
          </button>

          <button
            type="button"
            onClick={openHtmlFallback}
            className="px-2 sm:px-3 py-1.5 rounded-full world-glass hover:border-white/30 text-[11px] sm:text-xs font-medium cursor-pointer"
          >
            HTML
          </button>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label="Open settings"
            className="p-1.5 sm:px-3.5 sm:py-1.5 rounded-full bg-[#e7a95b] text-[#0e1418] text-xs font-semibold cursor-pointer hover:brightness-105 inline-flex items-center gap-1.5"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{paused ? 'Resume' : 'Settings'}</span>
          </button>
        </div>
      </header>

      {/* Mobile Collapsible Car Model Drawer */}
      {mobileCarOpen && (
        <div className="lg:hidden fixed top-16 right-3 z-40 rounded-2xl world-glass p-2 grid grid-cols-2 gap-1.5 shadow-2xl w-60">
          {CAR_MODELS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCarModel(c.id)
                setMobileCarOpen(false)
              }}
              className={`px-3 py-2 rounded-xl text-left text-xs font-medium cursor-pointer transition-colors ${
                carModel === c.id ? 'bg-[#e7a95b] text-[#0e1418]' : 'bg-white/5 text-white hover:bg-white/10'
              }`}
            >
              <div>{c.label}</div>
              <div className={`text-[10px] ${carModel === c.id ? 'text-[#0e1418]/75' : 'text-slate-400'}`}>
                {c.tagline}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Mobile Collapsible Camera Mode Drawer */}
      {mobileCamOpen && (
        <div className="lg:hidden fixed top-16 right-3 z-40 rounded-2xl world-glass p-2 grid grid-cols-2 gap-1.5 shadow-2xl w-56">
          {CAMERA_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setCameraMode(m.id)
                setMobileCamOpen(false)
              }}
              className={`px-3 py-2 rounded-xl text-left text-xs font-medium cursor-pointer transition-colors ${
                cameraMode === m.id ? 'bg-[#e7a95b] text-[#0e1418]' : 'bg-white/5 text-white hover:bg-white/10'
              }`}
            >
              <div>{m.label}</div>
              <div className={`text-[10px] ${cameraMode === m.id ? 'text-[#0e1418]/75' : 'text-slate-400'}`}>
                {m.shortLabel}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Mobile Collapsible Zone Jump Drawer */}
      {mobileZonesOpen && (
        <div className="md:hidden fixed top-16 inset-x-3 z-40 rounded-2xl world-glass p-2.5 grid grid-cols-2 gap-1.5 shadow-2xl">
          {ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => teleportToZone(z.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-left text-xs font-medium cursor-pointer transition-colors ${
                activeZoneId === z.id ? 'bg-[#e7a95b] text-[#0e1418]' : 'bg-white/5 text-white hover:bg-white/10'
              }`}
            >
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: z.color }} />
              <span className="truncate">{z.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Live Radar Minimap (bottom-right above Boost on mobile, bottom-left on desktop) */}
      <div className="pointer-events-none fixed z-30 bottom-[104px] right-4 md:bottom-20 md:left-4 md:right-auto">
        <Minimap
          telemetryRef={telemetryRef}
          activeZoneId={activeZoneId}
          onTeleportZone={teleportToZone}
        />
      </div>

      {/* Desktop Bottom Zone Teleport Bar */}
      <nav
        aria-label="Island zones"
        className="hidden md:flex pointer-events-none fixed inset-x-0 bottom-3 z-30 px-3 justify-center"
      >
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl world-glass p-2">
          {ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => teleportToZone(z.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeZoneId === z.id
                  ? 'bg-[#e7a95b] text-[#0e1418]'
                  : 'bg-white/5 hover:bg-white/15 text-white'
              }`}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ background: activeZoneId === z.id ? '#0e1418' : z.color }}
              />
              <span>{z.name}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Live Speed / Boost Telemetry Pill */}
      <SpeedTelemetryPill telemetryRef={telemetryRef} boostRef={boostRef} />

      {/* Tactile Analog Mobile Joystick + Hop + Hold-to-Boost */}
      <VirtualJoystick
        touchInputRef={touchInputRef}
        boostRef={boostRef}
        hopTriggerRef={hopTriggerRef}
      />

      {/* Contextual Zone & Contact Inspector Drawer */}
      <ZoneDrawer
        zoneId={drawerZoneId}
        onClose={() => setDrawerZoneId(null)}
        onOpenHtmlFallback={openHtmlFallback}
      />

      {/* Native <dialog> Pause & Settings Modal */}
      <dialog
        ref={dialogRef}
        onClose={() => setPaused(false)}
        aria-labelledby="world-dialog-title"
        className="world-dialog m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl world-glass p-6 text-white bg-transparent"
      >
        <div className="space-y-4">
          <h2 id="world-dialog-title" className="text-xl font-semibold">
            World Controls &amp; Settings
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Desktop: Drive with <strong>WASD / Arrows</strong>, hold <strong>Shift</strong> to boost, tap or hold <strong>Space</strong> to jump, <strong>G</strong> to swap cars, <strong>H</strong> to honk, <strong>V</strong> for camera modes. Drag to orbit, scroll to zoom, and press <strong>R</strong> to reset position. Mobile: Use the thumbstick, <strong>Hop</strong> &amp; <strong>Boost</strong> buttons, or tap the planet radar.
          </p>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
              <span>Car</span>
              <div className="flex gap-1">
                {CAR_MODELS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCarModel(c.id)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                      carModel === c.id ? 'bg-[#e7a95b] text-[#0e1418]' : 'bg-white/10 text-white'
                    }`}
                  >
                    {c.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
              <span>Camera</span>
              <div className="flex gap-1">
                {CAMERA_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setCameraMode(m.id)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                      cameraMode === m.id ? 'bg-[#e7a95b] text-[#0e1418]' : 'bg-white/10 text-white'
                    }`}
                  >
                    {m.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
              <span>Lighting</span>
              <div className="flex gap-1">
                {TIME_ORDER.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTimeOfDay(preset)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                      timeOfDay === preset ? 'bg-[#e7a95b] text-[#0e1418]' : 'bg-white/10 text-white'
                    }`}
                  >
                    {preset === 'golden' ? 'Golden' : preset === 'day' ? 'Day' : 'Night'}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-white/5 cursor-pointer">
              <span>Low-Power Mode (no shadows)</span>
              <input
                type="checkbox"
                checked={lowPower}
                onChange={(e) => setLowPower(e.target.checked)}
                className="accent-[#e7a95b]"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-white/5 cursor-pointer">
              <span>Mute Rover Audio</span>
              <input
                type="checkbox"
                checked={muted}
                onChange={(e) => setMuted(e.target.checked)}
                className="accent-[#e7a95b]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setResetPropsKey((k) => k + 1)
                setTeleportTarget([0, 0, 0])
                setPaused(false)
              }}
              className="py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset World</span>
            </button>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="py-2 rounded-xl bg-[#e7a95b] text-[#0e1418] text-xs font-semibold cursor-pointer"
            >
              Resume
            </button>
          </div>
        </div>
      </dialog>
    </div>
  )
}
