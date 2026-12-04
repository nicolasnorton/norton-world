import { ArrowUp, Zap } from 'lucide-react'
import { useRef, useState } from 'react'
import type { TouchVector } from '../world/PlayerRover'

interface VirtualJoystickProps {
  touchInputRef: React.MutableRefObject<TouchVector>
  boostRef: React.MutableRefObject<boolean>
  hopTriggerRef: React.MutableRefObject<boolean>
}

export function VirtualJoystick({
  touchInputRef,
  boostRef,
  hopTriggerRef,
}: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const [active, setActive] = useState(false)
  const [boosting, setBoosting] = useState(false)
  const [hopping, setHopping] = useState(false)
  const pointerIdRef = useRef<number | null>(null)

  const maxRadius = 38

  function updateFromClient(clientX: number, clientY: number) {
    const el = baseRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const dx = clientX - cx
    const dy = clientY - cy
    const dist = Math.hypot(dx, dy)
    const clampedDist = Math.min(dist, maxRadius)
    const angle = Math.atan2(dy, dx)

    const kx = Math.cos(angle) * clampedDist
    const ky = Math.sin(angle) * clampedDist
    setKnob({ x: kx, y: ky })

    const norm = clampedDist / maxRadius
    if (norm < 0.12) {
      touchInputRef.current = { x: 0, y: 0 }
    } else {
      touchInputRef.current = {
        x: (kx / maxRadius),
        y: (ky / maxRadius),
      }
    }
  }

  function resetStick() {
    pointerIdRef.current = null
    setActive(false)
    setKnob({ x: 0, y: 0 })
    touchInputRef.current = { x: 0, y: 0 }
  }

  return (
    <>
      {/* Analog Thumbstick (Mobile / Tablet) */}
      <div
        ref={baseRef}
        role="application"
        aria-label="Drive joystick"
        onPointerDown={(e) => {
          pointerIdRef.current = e.pointerId
          e.currentTarget.setPointerCapture(e.pointerId)
          setActive(true)
          updateFromClient(e.clientX, e.clientY)
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return
          updateFromClient(e.clientX, e.clientY)
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current === e.pointerId) resetStick()
        }}
        onPointerCancel={(e) => {
          if (pointerIdRef.current === e.pointerId) resetStick()
        }}
        style={{ touchAction: 'none' }}
        className={`md:hidden fixed bottom-5 left-4 z-30 w-[116px] h-[116px] rounded-full flex items-center justify-center select-none transition-colors ${
          active
            ? 'bg-[#0e1418]/75 border-2 border-[#e7a95b]/80'
            : 'bg-[#0e1418]/55 border border-white/25'
        } backdrop-blur-md shadow-2xl`}
      >
        {/* Crosshair guides */}
        <div className="pointer-events-none absolute inset-4 rounded-full border border-white/10" />
        <div
          className="pointer-events-none w-11 h-11 rounded-full bg-gradient-to-b from-[#f3c37f] to-[#d98c38] shadow-[0_6px_18px_rgba(0,0,0,0.55)] border border-white/40 transition-transform duration-75"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Variable-Height Jump Button Beside Boost (Mobile / Tablet) */}
      <button
        type="button"
        aria-label="Jump rover"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          hopTriggerRef.current = true
          setHopping(true)
        }}
        onPointerUp={() => {
          hopTriggerRef.current = false
          setHopping(false)
        }}
        onPointerCancel={() => {
          hopTriggerRef.current = false
          setHopping(false)
        }}
        style={{ touchAction: 'none' }}
        className={`md:hidden fixed bottom-7 right-[88px] z-30 w-14 h-14 rounded-full flex flex-col items-center justify-center gap-0.5 text-[9px] font-bold tracking-wider uppercase select-none backdrop-blur-md shadow-2xl transition-all ${
          hopping
            ? 'bg-sky-300 text-[#0e1418] scale-95 ring-4 ring-sky-300/35'
            : 'bg-[#0e1418]/65 text-white border border-sky-300/45'
        }`}
      >
        <ArrowUp className="w-3.5 h-3.5" />
        <span>Hop</span>
      </button>

      {/* Hold-to-Boost Button (Mobile / Tablet) */}
      <button
        type="button"
        aria-label="Boost rover speed"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          boostRef.current = true
          setBoosting(true)
        }}
        onPointerUp={() => {
          boostRef.current = false
          setBoosting(false)
        }}
        onPointerCancel={() => {
          boostRef.current = false
          setBoosting(false)
        }}
        style={{ touchAction: 'none' }}
        className={`md:hidden fixed bottom-7 right-4 z-30 w-16 h-16 rounded-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold tracking-wider uppercase select-none backdrop-blur-md shadow-2xl transition-all ${
          boosting
            ? 'bg-[#e7a95b] text-[#0e1418] scale-95 ring-4 ring-[#e7a95b]/35'
            : 'bg-[#0e1418]/65 text-white border border-[#e7a95b]/50'
        }`}
      >
        <Zap className="w-4 h-4" />
        <span>Boost</span>
      </button>
    </>
  )
}
