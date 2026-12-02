import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { HtmlFallback } from './components/HtmlFallback'
import type { TouchVector } from './components/WorldScene'
import { ZONES } from './data/worldData'

const LazyWorldScene = lazy(() =>
  import('./components/WorldScene').then((mod) => ({ default: mod.WorldScene }))
)

export default function App() {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const initialHtml =
    typeof window !== 'undefined' &&
    (window.location.pathname.startsWith('/html') || prefersReducedMotion)

  const [mode, setMode] = useState<'3d' | 'html'>(initialHtml ? 'html' : '3d')
  const [paused, setPaused] = useState(false)
  const [lowPower, setLowPower] = useState(false)
  const [muted, setMuted] = useState(true)
  const [teleportTarget, setTeleportTarget] = useState<[number, number, number] | null>(null)
  const touchInputRef = useRef<TouchVector>({ x: 0, y: 0 })
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (paused && mode === '3d') {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [paused, mode])

  function openHtmlFallback() {
    window.history.replaceState(null, '', '/html')
    setPaused(false)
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
    <div className="relative w-full h-screen overflow-hidden bg-[#0c161d] text-white select-none">
      {/* Skip link for keyboard / accessibility */}
      <button
        type="button"
        onClick={openHtmlFallback}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#e7a95b] focus:text-black focus:rounded-lg"
      >
        Skip to HTML Work Page
      </button>

      {/* Lazy-loaded 3D Canvas */}
      <Suspense
        fallback={
          <div className="w-full h-full flex items-center justify-center text-sm text-slate-300">
            Loading 3D Portfolio World…
          </div>
        }
      >
        <LazyWorldScene
          teleportTarget={teleportTarget}
          onTeleportComplete={() => setTeleportTarget(null)}
          lowPower={lowPower}
          paused={paused}
          touchInputRef={touchInputRef}
          onOpenHtmlFallback={openHtmlFallback}
        />
      </Suspense>

      {/* Top HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-full world-glass px-4 py-2">
          <span className="w-2 h-2 rounded-full bg-[#e7a95b]" />
          <span className="font-semibold text-xs sm:text-sm">Nicolás Norton</span>
          <span className="text-[11px] text-slate-300 hidden sm:inline">• WASD to drive • $50/hr</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={openHtmlFallback}
            className="px-3.5 py-1.5 rounded-full world-glass hover:border-white/30 text-xs font-medium cursor-pointer"
          >
            HTML Version
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="px-3.5 py-1.5 rounded-full bg-[#e7a95b] text-[#0e1418] text-xs font-semibold cursor-pointer hover:brightness-105"
          >
            {paused ? 'Resume' : 'Pause / Settings'}
          </button>
        </div>
      </div>

      {/* Zone Map Teleport Bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 px-3 flex justify-center">
        <div className="pointer-events-auto flex flex-nowrap sm:flex-wrap items-center justify-start sm:justify-center gap-1.5 rounded-2xl world-glass p-2 max-w-full overflow-x-auto">
          {ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => setTeleportTarget(z.position)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-[#e7a95b] hover:text-[#0e1418] text-[11px] font-medium transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: z.color }} />
              <span>{z.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Touch D-Pad */}
      <div className="sm:hidden fixed bottom-20 left-4 z-30 grid grid-cols-3 gap-1 w-28">
        <div />
        <button
          type="button"
          onPointerDown={() => (touchInputRef.current = { x: 0, y: -1 })}
          onPointerUp={() => (touchInputRef.current = { x: 0, y: 0 })}
          onPointerLeave={() => (touchInputRef.current = { x: 0, y: 0 })}
          className="h-9 rounded-lg world-glass text-xs active:bg-[#e7a95b] active:text-black"
          aria-label="Drive Forward"
        >
          ▲
        </button>
        <div />
        <button
          type="button"
          onPointerDown={() => (touchInputRef.current = { x: -1, y: 0 })}
          onPointerUp={() => (touchInputRef.current = { x: 0, y: 0 })}
          onPointerLeave={() => (touchInputRef.current = { x: 0, y: 0 })}
          className="h-9 rounded-lg world-glass text-xs active:bg-[#e7a95b] active:text-black"
          aria-label="Drive Left"
        >
          ◀
        </button>
        <button
          type="button"
          onPointerDown={() => (touchInputRef.current = { x: 0, y: 1 })}
          onPointerUp={() => (touchInputRef.current = { x: 0, y: 0 })}
          onPointerLeave={() => (touchInputRef.current = { x: 0, y: 0 })}
          className="h-9 rounded-lg world-glass text-xs active:bg-[#e7a95b] active:text-black"
          aria-label="Drive Back"
        >
          ▼
        </button>
        <button
          type="button"
          onPointerDown={() => (touchInputRef.current = { x: 1, y: 0 })}
          onPointerUp={() => (touchInputRef.current = { x: 0, y: 0 })}
          onPointerLeave={() => (touchInputRef.current = { x: 0, y: 0 })}
          className="h-9 rounded-lg world-glass text-xs active:bg-[#e7a95b] active:text-black"
          aria-label="Drive Right"
        >
          ▶
        </button>
      </div>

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
          <p className="text-xs text-slate-300">
            Use WASD or Arrow keys to drive, or click any Zone pill at the bottom to teleport.
          </p>

          <div className="space-y-2.5 text-sm">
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
              <span>Mute Ambient Audio</span>
              <input
                type="checkbox"
                checked={muted}
                onChange={(e) => setMuted(e.target.checked)}
                className="accent-[#e7a95b]"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setTeleportTarget([0, 0, 0])
                setPaused(false)
              }}
              className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium cursor-pointer"
            >
              Reset to Courtyard
            </button>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="flex-1 py-2 rounded-xl bg-[#e7a95b] text-[#0e1418] text-xs font-semibold cursor-pointer"
            >
              Resume
            </button>
          </div>
        </div>
      </dialog>
    </div>
  )
}
