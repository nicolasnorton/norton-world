import { useEffect, useRef } from 'react'
import { ZONES } from '../data/worldData'
import type { RoverTelemetry } from '../world/PlayerRover'

interface MinimapProps {
  telemetryRef: React.MutableRefObject<RoverTelemetry>
  activeZoneId: string | null
  onTeleportZone: (zoneId: string) => void
}

export function Minimap({ telemetryRef, activeZoneId, onTeleportZone }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    const size = 120
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = size * dpr
    canvas.height = size * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const worldHalf = 250
    const toMap = (v: number) => size / 2 + (v / worldHalf) * (size * 0.44)

    function drawIslandBox(minX: number, maxX: number, minZ: number, maxZ: number, radius: number) {
      const x = toMap(minX)
      const y = toMap(minZ)
      const w = toMap(maxX) - x
      const h = toMap(maxZ) - y
      ctx!.beginPath()
      ctx!.roundRect(x, y, w, h, radius)
      ctx!.fill()
      ctx!.stroke()
    }

    function draw() {
      ctx!.clearRect(0, 0, size, size)

      // 3 Long Bridges connecting Central Mainland to East, West, and North Islands
      ctx!.strokeStyle = 'rgba(180, 134, 86, 0.92)'
      ctx!.lineWidth = 3.2
      ctx!.beginPath()
      ctx!.moveTo(toMap(88), toMap(8))
      ctx!.lineTo(toMap(132), toMap(8))
      ctx!.moveTo(toMap(-132), toMap(16))
      ctx!.lineTo(toMap(-88), toMap(16))
      ctx!.moveTo(toMap(0), toMap(-132))
      ctx!.lineTo(toMap(0), toMap(-88))
      ctx!.stroke()

      // 4 Island Silhouettes (Central Mainland + East + West + North)
      ctx!.fillStyle = 'rgba(72, 114, 70, 0.62)'
      ctx!.strokeStyle = 'rgba(230, 207, 158, 0.5)'
      ctx!.lineWidth = 1.2
      drawIslandBox(-90, 90, -90, 90, 5)
      drawIslandBox(130, 226, -40, 56, 4)
      drawIslandBox(-226, -130, -32, 64, 4)
      drawIslandBox(-48, 48, -226, -130, 4)

      // Roads
      ctx!.strokeStyle = 'rgba(216, 190, 146, 0.48)'
      ctx!.lineWidth = 1.4
      const cx = toMap(0)
      const cy = toMap(0)
      for (const z of ZONES) {
        if (z.id === 'courtyard') continue
        ctx!.beginPath()
        ctx!.moveTo(cx, cy)
        ctx!.lineTo(toMap(z.position[0]), toMap(z.position[2]))
        ctx!.stroke()
      }

      // Zone Dots
      for (const z of ZONES) {
        const zx = toMap(z.position[0])
        const zy = toMap(z.position[2])
        const isAct = z.id === activeZoneId
        ctx!.fillStyle = z.color
        ctx!.beginPath()
        ctx!.arc(zx, zy, isAct ? 4.2 : 3, 0, Math.PI * 2)
        ctx!.fill()
        if (isAct) {
          ctx!.strokeStyle = '#ffffff'
          ctx!.lineWidth = 1.2
          ctx!.stroke()
        }
      }

      // Live Rover Arrow
      const t = telemetryRef.current
      const rx = toMap(t.x)
      const ry = toMap(t.z)
      ctx!.save()
      ctx!.translate(rx, ry)
      // In canvas 2D, +Y is south (+Z in Three.js), +X is east (+X in Three.js)
      // yaw = atan2(nx, nz), so angle from +Z toward +X rotates clockwise on map as -yaw
      ctx!.rotate(-t.yaw)
      ctx!.fillStyle = '#ffffff'
      ctx!.strokeStyle = '#0e1418'
      ctx!.lineWidth = 1.2
      ctx!.beginPath()
      ctx!.moveTo(0, 6.2)
      ctx!.lineTo(-4.2, -4.5)
      ctx!.lineTo(0, -2.5)
      ctx!.lineTo(4.2, -4.5)
      ctx!.closePath()
      ctx!.fill()
      ctx!.stroke()
      ctx!.restore()

      rafId = requestAnimationFrame(draw)
    }

    rafId = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(rafId)
  }, [activeZoneId, telemetryRef])

  function handleMapClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) / 0.44
    const nz = ((e.clientY - rect.top) / rect.height - 0.5) / 0.44
    const wx = nx * 250
    const wz = nz * 250

    let closest = ZONES[0]
    let bestDist = Infinity
    for (const z of ZONES) {
      const d = Math.hypot(wx - z.position[0], wz - z.position[2])
      if (d < bestDist) {
        bestDist = d
        closest = z
      }
    }
    onTeleportZone(closest.id)
  }

  return (
    <div
      className="pointer-events-auto relative rounded-2xl world-glass p-1.5 shadow-2xl"
      title="Tap any zone dot on radar to teleport"
    >
      <canvas
        ref={canvasRef}
        onClick={handleMapClick}
        className="w-[84px] h-[84px] sm:w-[116px] sm:h-[116px] block cursor-pointer rounded-xl"
        aria-label="Island minimap — tap to teleport to nearest zone"
      />
      <span className="pointer-events-none absolute bottom-2 left-2.5 text-[9px] uppercase tracking-wider text-white/65 font-medium">
        Map
      </span>
    </div>
  )
}
