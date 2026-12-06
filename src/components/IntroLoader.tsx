import { useEffect, useState } from 'react'
import { NortonLogo } from './NortonLogo'

interface IntroLoaderProps {
  ready: boolean
  onComplete: () => void
  onOpenHtml: () => void
}

const STAGES = [
  '01 // INITIALIZING_PLANET_CORE',
  '02 // SCULPTING_TERRAIN_&_OCEANS',
  '03 // SYNCING_LIVE_PROJECT_NODES',
  '04 // TELEMETRY_ONLINE',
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
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090A0F] text-[#F8FAFC] px-6 transition-all duration-500 ease-out ${
        fadingOut ? 'opacity-0 scale-[1.02] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{ fontFamily: 'var(--font-sans)' }}
    >
      {/* Procedural Hairline Coordinate Dot-Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(rgba(30, 34, 48, 0.75) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Subtle Telemetry Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(37, 99, 235, 0.14) 0%, rgba(16, 185, 129, 0.08) 32%, rgba(9, 10, 15, 0) 68%)',
        }}
      />

      {/* Standalone NN Procedural Wireframe Emblem */}
      <div className="relative mb-8 flex items-center justify-center">
        <div className="relative w-32 h-24 sm:w-40 sm:h-28 rounded-[14px] bg-[#11131C] border border-[#1E2230] flex items-center justify-center overflow-hidden">
          {/* Corner calibration ticks */}
          <span className="absolute top-1.5 left-1.5 w-1.5 h-1.5 border-t border-l border-[#2563EB]/70" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 border-t border-r border-[#10B981]/70" />
          <span className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 border-b border-l border-[#2563EB]/70" />
          <span className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 border-b border-r border-[#10B981]/70" />

          <svg
            viewBox="0 0 120 80"
            className="w-24 h-16 sm:w-28 sm:h-20"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="intro-nn-grad" x1="16" y1="64" x2="104" y2="16" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="50%" stopColor="#16A394" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>
            <path
              d="M16 64V16L56 56V16"
              stroke="url(#intro-nn-grad)"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M64 64V24L104 64V16"
              stroke="url(#intro-nn-grad)"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="16" cy="64" r="4.5" fill="#2563EB" className="animate-pulse" />
            <circle cx="56" cy="16" r="4.5" fill="#1D8FE1" />
            <circle cx="64" cy="64" r="4.5" fill="#16A394" />
            <circle cx="104" cy="16" r="4.5" fill="#10B981" className="animate-pulse" />
          </svg>
        </div>
      </div>

      {/* Brand Wordmark & Telemetry Subtitle */}
      <div className="relative flex flex-col items-center text-center space-y-3 max-w-md">
        <h1 className="sr-only">Nicolas Norton — Interactive 3D Planet Portfolio</h1>
        <NortonLogo size="lg" tone="dark" showWordmark />
        <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
          Performance marketing, web engineering, and CRM architecture mapped onto a drivable 3D planet.
        </p>
      </div>

      {/* Telemetry Progress Bar & Readout */}
      <div className="relative w-full max-w-xs mt-7 space-y-2.5">
        <div className="h-1.5 w-full rounded-[2px] bg-[#11131C] border border-[#1E2230] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#2563EB] via-[#16A394] to-[#10B981] transition-all duration-200 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div
          className="flex items-center justify-between text-[11px] uppercase tracking-[0.08em] text-[#8B949E]"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          <span>{STAGES[stageIdx]}</span>
          <span className="text-[#10B981] tabular-nums font-medium">{progress}%</span>
        </div>
      </div>

      {/* Sharp Telemetry Action Button */}
      <div className="relative mt-7 flex items-center gap-3">
        {ready ? (
          <button
            type="button"
            onClick={() => {
              setFadingOut(true)
              window.setTimeout(onComplete, 260)
            }}
            style={{ fontFamily: 'var(--font-mono)' }}
            className="px-4 py-2 rounded-[2px] bg-[#2563EB] hover:bg-[#1D4ED8] border border-[#2563EB] text-[#F8FAFC] text-[12px] uppercase tracking-[0.08em] font-medium cursor-pointer transition-colors"
          >
            ENTER_3D_WORLD →
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenHtml}
            style={{ fontFamily: 'var(--font-mono)' }}
            className="px-4 py-2 rounded-[2px] bg-[#11131C] hover:bg-[#161926] border border-[#1E2230] text-[12px] uppercase tracking-[0.08em] text-[#CBD5E1] cursor-pointer transition-colors"
          >
            OPEN_HTML_INTERFACE →
          </button>
        )}
      </div>
    </div>
  )
}
