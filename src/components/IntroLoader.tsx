import { useEffect, useState } from 'react'

interface IntroLoaderProps {
  ready: boolean
  onComplete: () => void
  onOpenHtml: () => void
}

const STAGES = [
  'Igniting planet core…',
  'Sculpting continents & oceans…',
  'Syncing live project billboards…',
  'Ready for launch',
]

export function IntroLoader({ ready, onComplete, onOpenHtml }: IntroLoaderProps) {
  const [progress, setProgress] = useState(14)
  const [fadingOut, setFadingOut] = useState(false)

  useEffect(() => {
    const start = performance.now()
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - start
      setProgress((prev) => {
        if (ready) {
          return prev >= 100 ? 100 : Math.min(100, prev + 12)
        }
        // Smooth asymptotic climb up to 88% while waiting for Three.js canvas readiness
        const target = Math.min(88, 18 + Math.round((elapsed / 1400) * 70))
        return Math.max(prev, target)
      })
    }, 65)
    return () => window.clearInterval(timer)
  }, [ready])

  useEffect(() => {
    if (!ready) return
    const fadeTimer = window.setTimeout(() => setFadingOut(true), 520)
    const doneTimer = window.setTimeout(() => onComplete(), 1020)
    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(doneTimer)
    }
  }, [ready, onComplete])

  const stageIdx =
    progress >= 98 ? 3 : progress >= 68 ? 2 : progress >= 38 ? 1 : 0

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060b12] text-white px-6 transition-all duration-500 ease-out ${
        fadingOut ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle Cosmic Radial Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(231, 169, 91, 0.14) 0%, rgba(56, 189, 248, 0.08) 32%, rgba(6, 11, 18, 0) 68%)',
        }}
      />

      {/* Orbiting Miniature Planet Emblem */}
      <div className="relative w-36 h-36 sm:w-44 sm:h-44 mb-8 flex items-center justify-center">
        {/* Outer Orbit Ring 1 (Amber satellite) */}
        <div
          className="absolute inset-0 rounded-full border border-[#e7a95b]/30 animate-[spin_9s_linear_infinite]"
          aria-hidden="true"
        >
          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#e7a95b] shadow-[0_0_14px_#e7a95b]" />
        </div>

        {/* Tilted Orbit Ring 2 (Emerald satellite) */}
        <div
          className="absolute inset-3 rounded-full border border-emerald-400/25 animate-[spin_6s_linear_infinite_reverse]"
          aria-hidden="true"
        >
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" />
        </div>

        {/* Inner Pulsing Glow Core */}
        <div
          className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden shadow-[0_0_45px_rgba(231,169,91,0.35)] border border-white/15"
          style={{
            background:
              'radial-gradient(circle at 32% 28%, #fde68a 0%, #578b45 36%, #1c6b72 68%, #092032 100%)',
          }}
        >
          {/* Rotating Cloud/Meridian Sweep */}
          <div
            className="absolute inset-0 opacity-45 animate-[spin_14s_linear_infinite]"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.28) 55deg, transparent 140deg, rgba(52,211,153,0.2) 240deg, transparent 360deg)',
            }}
          />
          <div className="absolute inset-0 rounded-full shadow-[inset_-10px_-12px_20px_rgba(0,0,0,0.55)]" />
        </div>
      </div>

      {/* Brand Wordmark & Subtitle */}
      <div className="relative text-center space-y-2 max-w-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono tracking-widest uppercase text-[#e7a95b]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#e7a95b] animate-pulse" />
          <span>Norton World • Planet Engine</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Nicolás Norton
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Driving websites, CRM pipelines &amp; AI systems across a live 3D mini-planet.
        </p>
      </div>

      {/* Animated Progress Bar & Stage Readout */}
      <div className="relative w-full max-w-xs mt-7 space-y-2">
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#e7a95b] via-amber-300 to-emerald-400 transition-all duration-200 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
          <span>{STAGES[stageIdx]}</span>
          <span className="text-[#e7a95b] tabular-nums">{progress}%</span>
        </div>
      </div>

      {/* Subtle Skip / HTML Version Link */}
      <div className="relative mt-6 flex items-center gap-3">
        {ready ? (
          <button
            type="button"
            onClick={() => {
              setFadingOut(true)
              window.setTimeout(onComplete, 260)
            }}
            className="px-4 py-1.5 rounded-full bg-[#e7a95b] text-[#060b12] text-xs font-semibold cursor-pointer hover:brightness-105 transition"
          >
            Enter Planet
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenHtml}
            className="px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-[11px] text-slate-300 cursor-pointer transition"
          >
            Open Fast HTML Version →
          </button>
        )}
      </div>
    </div>
  )
}
