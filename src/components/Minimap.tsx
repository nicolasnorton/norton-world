import { useEffect, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { ZONES } from '../data/worldData'
import { CONTINENT_DEFS, PLANET_RADIUS } from '../world/planetMath'
import type { RoverTelemetry } from '../world/PlayerRover'

export function Minimap({
  telemetryRef,
  activeZoneId,
  onTeleportZone,
}: {
  telemetryRef: MutableRefObject<RoverTelemetry>
  activeZoneId: string | null
  onTeleportZone: (zoneId: string) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const projectedZonesRef = useRef<{ id: string; px: number; py: number }[]>([])

  useEffect(() => {
    let rafId = 0
    const up = new THREE.Vector3()
    const fwd = new THREE.Vector3()
    const right = new THREE.Vector3()
    const vec = new THREE.Vector3()

    const render = () => {
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          const w = canvas.width
          const h = canvas.height
          const cx = w / 2
          const cy = h / 2
          const radarR = w / 2 - 8

          const t = telemetryRef.current
          up.set(t.upX ?? 0, t.upY ?? 1, t.upZ ?? 0)
          if (up.lengthSq() < 1e-6) up.set(t.x, t.y, t.z)
          up.normalize()

          fwd.set(t.fwdX ?? 0, t.fwdY ?? 0, t.fwdZ ?? -1)
          fwd.addScaledVector(up, -fwd.dot(up))
          if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1)
          fwd.normalize()

          // Viewer screen-right around car is fwd x up; viewer forward is up (north on radar)
          const screenRight = right.crossVectors(fwd, up).normalize()

          ctx.clearRect(0, 0, w, h)

          // Circular globe radar disc
          ctx.save()
          ctx.beginPath()
          ctx.arc(cx, cy, radarR, 0, Math.PI * 2)
          ctx.clip()

          // Deep ocean background
          const oceanGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, radarR)
          oceanGrad.addColorStop(0, '#103c56')
          oceanGrad.addColorStop(1, '#091f30')
          ctx.fillStyle = oceanGrad
          ctx.fillRect(0, 0, w, h)

          // Continents orthographic projection centered on rover heading up
          for (const cont of CONTINENT_DEFS) {
            const dotUp = cont.dir.dot(up)
            const xProj = cont.dir.dot(screenRight)
            const yProj = -cont.dir.dot(fwd)
            const px = cx + xProj * radarR * 0.92
            const py = cy + yProj * radarR * 0.92
            const rad = Math.sin(cont.angularRadius) * radarR * 0.92
            ctx.beginPath()
            ctx.arc(px, py, rad, 0, Math.PI * 2)
            ctx.fillStyle = dotUp > -0.1 ? 'rgba(92, 146, 74, 0.72)' : 'rgba(65, 108, 60, 0.28)'
            ctx.fill()
          }

          // Latitude ring guides
          ctx.strokeStyle = 'rgba(255,255,255,0.08)'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.arc(cx, cy, radarR * 0.52, 0, Math.PI * 2)
          ctx.stroke()

          // Zone markers projected onto tangent plane
          const hits: { id: string; px: number; py: number }[] = []
          for (const z of ZONES) {
            vec.set(z.dir[0], z.dir[1], z.dir[2])
            const dotUp = vec.dot(up)
            let xProj = vec.dot(screenRight)
            let yProj = -vec.dot(fwd)

            if (dotUp < 0) {
              // Clamp far-side zones to horizon rim so you know which direction to drive
              const mag = Math.hypot(xProj, yProj) || 1
              xProj = (xProj / mag) * 0.96
              yProj = (yProj / mag) * 0.96
            }

            const px = cx + xProj * radarR * 0.9
            const py = cy + yProj * radarR * 0.9
            hits.push({ id: z.id, px, py })

            const isAct = activeZoneId === z.id
            ctx.beginPath()
            ctx.arc(px, py, isAct ? 4.4 : 3.2, 0, Math.PI * 2)
            ctx.fillStyle = z.color
            ctx.globalAlpha = dotUp >= 0 ? 1 : 0.48
            ctx.fill()
            ctx.globalAlpha = 1
            if (isAct) {
              ctx.strokeStyle = '#ffffff'
              ctx.lineWidth = 1.5
              ctx.stroke()
            }
          }
          projectedZonesRef.current = hits
          ctx.restore()

          // Outer radar rim
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)'
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.arc(cx, cy, radarR, 0, Math.PI * 2)
          ctx.stroke()

          // Rover chevron always centered pointing up (forward on radar)
          ctx.save()
          ctx.translate(cx, cy)
          const airBoost = Math.max(0, Math.hypot(t.x, t.y, t.z) - PLANET_RADIUS) > 0.8
          ctx.fillStyle = airBoost ? '#38bdf8' : '#e7a95b'
          ctx.beginPath()
          ctx.moveTo(0, -6.5)
          ctx.lineTo(4.5, 4.5)
          ctx.lineTo(0, 2.2)
          ctx.lineTo(-4.5, 4.5)
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        }
      }
      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)
    return () => cancelAnimationFrame(rafId)
  }, [activeZoneId, telemetryRef])

  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const clickX = ((e.clientX - rect.left) / rect.width) * canvas.width
    const clickY = ((e.clientY - rect.top) / rect.height) * canvas.height

    let closest = ZONES[0].id
    let minD = Infinity
    for (const h of projectedZonesRef.current) {
      const d = Math.hypot(h.px - clickX, h.py - clickY)
      if (d < minD) {
        minD = d
        closest = h.id
      }
    }
    onTeleportZone(closest)
  }

  return (
    <div className="pointer-events-auto rounded-full world-glass p-1.5 shadow-xl flex flex-col items-center">
      <canvas
        ref={canvasRef}
        width={116}
        height={116}
        onClick={handleCanvasClick}
        aria-label="Planet radar map — click any zone dot to teleport"
        className="rounded-full cursor-pointer w-[92px] h-[92px] md:w-[116px] md:h-[116px]"
      />
      <span className="text-[9px] text-slate-300 tracking-wide font-mono -mt-1 pb-0.5">
        PLANET RADAR
      </span>
    </div>
  )
}
