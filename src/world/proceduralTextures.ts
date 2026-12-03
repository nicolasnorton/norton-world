import * as THREE from 'three'
import type { TimeOfDay } from '../data/worldData'

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  return { canvas, ctx }
}

/** Seeded pseudo-random helper so procedural textures look consistent across renders. */
function mulberry32(seed: number) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

export function createMeadowTexture(timeOfDay: TimeOfDay): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512)
  if (ctx) {
    const rand = mulberry32(101)
    const baseColors: Record<TimeOfDay, [string, string, string]> = {
      golden: ['#578b45', '#689e52', '#4a7a3a'],
      day: ['#58944a', '#6cae59', '#49803c'],
      twilight: ['#335c47', '#3f6e54', '#284a39'],
    }
    const [base, light, dark] = baseColors[timeOfDay]
    ctx.fillStyle = base
    ctx.fillRect(0, 0, 512, 512)

    // Soft organic turf mottling
    for (let i = 0; i < 180; i++) {
      const x = rand() * 512
      const y = rand() * 512
      const r = 14 + rand() * 34
      ctx.fillStyle = rand() > 0.5 ? light : dark
      ctx.globalAlpha = 0.14 + rand() * 0.12
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }

    // Fine blade strokes & clover flecks
    ctx.lineCap = 'round'
    for (let i = 0; i < 1400; i++) {
      const x = rand() * 512
      const y = rand() * 512
      const len = 3 + rand() * 6
      const tilt = (rand() - 0.5) * 4
      ctx.strokeStyle = rand() > 0.45 ? light : dark
      ctx.globalAlpha = 0.28 + rand() * 0.25
      ctx.lineWidth = 1 + rand() * 1.1
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + tilt, y - len)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(18, 18)
  tex.anisotropy = 4
  return tex
}

export function createStonePlazaTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512)
  if (ctx) {
    const rand = mulberry32(202)
    ctx.fillStyle = '#ddd0bc'
    ctx.fillRect(0, 0, 512, 512)

    const rows = 8
    const rowH = 512 / rows
    for (let r = 0; r < rows; r++) {
      const y = r * rowH
      const offset = (r % 2) * 40
      let x = -offset
      while (x < 512) {
        const w = 68 + Math.floor(rand() * 36)
        const shade = 216 + Math.floor(rand() * 24)
        const warm = shade - 12
        const cool = shade - 30
        ctx.fillStyle = `rgb(${shade}, ${warm}, ${cool})`
        ctx.fillRect(x + 2, y + 2, w - 4, rowH - 4)

        // Subtle stone bevel highlight
        ctx.strokeStyle = 'rgba(255, 250, 240, 0.42)'
        ctx.lineWidth = 1.5
        ctx.strokeRect(x + 3, y + 3, w - 6, rowH - 6)

        // Mineral grain speckles
        for (let s = 0; s < 14; s++) {
          ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 114, 92, 0.16)' : 'rgba(255, 255, 255, 0.18)'
          ctx.fillRect(x + 4 + rand() * (w - 8), y + 4 + rand() * (rowH - 8), 2, 2)
        }
        x += w
      }
    }

    // Soft mortar lines
    ctx.strokeStyle = 'rgba(148, 132, 108, 0.45)'
    ctx.lineWidth = 2
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath()
      ctx.moveTo(0, r * rowH)
      ctx.lineTo(512, r * rowH)
      ctx.stroke()
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4, 4)
  tex.anisotropy = 4
  return tex
}

export function createSandTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512)
  if (ctx) {
    const rand = mulberry32(303)
    ctx.fillStyle = '#e7cf9e'
    ctx.fillRect(0, 0, 512, 512)

    // Wind-carved coastal ripples
    for (let y = 0; y < 512; y += 16) {
      const grad = ctx.createLinearGradient(0, y, 0, y + 16)
      grad.addColorStop(0, 'rgba(255, 244, 214, 0.18)')
      grad.addColorStop(0.5, 'rgba(209, 178, 120, 0.16)')
      grad.addColorStop(1, 'rgba(255, 244, 214, 0.05)')
      ctx.fillStyle = grad
      ctx.fillRect(0, y, 512, 16)
    }

    // Fine shell & silica grains
    for (let i = 0; i < 2200; i++) {
      const x = rand() * 512
      const y = rand() * 512
      ctx.fillStyle = rand() > 0.55 ? 'rgba(255, 249, 232, 0.35)' : 'rgba(176, 144, 92, 0.25)'
      ctx.fillRect(x, y, 1.8, 1.8)
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(16, 16)
  tex.anisotropy = 4
  return tex
}

export function createWoodPlankTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512)
  if (ctx) {
    const rand = mulberry32(404)
    ctx.fillStyle = '#9a6840'
    ctx.fillRect(0, 0, 512, 512)

    const planks = 8
    const plankW = 512 / planks
    for (let p = 0; p < planks; p++) {
      const x = p * plankW
      const r = 142 + Math.floor(rand() * 24)
      const g = 96 + Math.floor(rand() * 18)
      const b = 58 + Math.floor(rand() * 14)
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`
      ctx.fillRect(x + 1.5, 0, plankW - 3, 512)

      // Wood grain streaks
      for (let gIdx = 0; gIdx < 24; gIdx++) {
        const gx = x + 4 + rand() * (plankW - 8)
        ctx.strokeStyle = rand() > 0.5 ? 'rgba(84, 52, 28, 0.22)' : 'rgba(196, 146, 98, 0.18)'
        ctx.lineWidth = 1 + rand() * 1.4
        ctx.beginPath()
        ctx.moveTo(gx, 0)
        ctx.bezierCurveTo(
          gx + (rand() - 0.5) * 6,
          170,
          gx + (rand() - 0.5) * 6,
          340,
          gx + (rand() - 0.5) * 4,
          512
        )
        ctx.stroke()
      }

      // Seam shadow & nail heads
      ctx.fillStyle = 'rgba(56, 34, 18, 0.55)'
      ctx.fillRect(x, 0, 2, 512)
      for (let ny = 32; ny < 512; ny += 128) {
        ctx.fillStyle = '#40342b'
        ctx.beginPath()
        ctx.arc(x + 10, ny, 2.2, 0, Math.PI * 2)
        ctx.arc(x + plankW - 10, ny, 2.2, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 3)
  tex.anisotropy = 4
  return tex
}

export function createRampChevronTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512)
  if (ctx) {
    ctx.fillStyle = '#b97236'
    ctx.fillRect(0, 0, 512, 512)

    // Timber slats underneath
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? 'rgba(92, 50, 22, 0.18)' : 'rgba(255, 224, 180, 0.08)'
      ctx.fillRect(0, y, 512, 2)
    }

    // Crisp painted stunt chevrons
    ctx.strokeStyle = '#fde68a'
    ctx.lineWidth = 24
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (let cy = 110; cy <= 430; cy += 120) {
      ctx.beginPath()
      ctx.moveTo(116, cy + 56)
      ctx.lineTo(256, cy - 36)
      ctx.lineTo(396, cy + 56)
      ctx.stroke()
    }

    // Side safety stripes
    ctx.fillStyle = '#f59e0b'
    ctx.fillRect(14, 0, 18, 512)
    ctx.fillRect(480, 0, 18, 512)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createCompassRoseTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512)
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512)

    // Outer calibrated ring
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(256, 256, 228, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(180, 142, 86, 0.35)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(256, 256, 196, 0, Math.PI * 2)
    ctx.stroke()

    // Degree tick marks
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180
      const major = deg % 45 === 0
      const rIn = major ? 196 : 208
      const rOut = 224
      ctx.strokeStyle = major ? 'rgba(217, 119, 6, 0.6)' : 'rgba(160, 128, 84, 0.38)'
      ctx.lineWidth = major ? 3 : 1.5
      ctx.beginPath()
      ctx.moveTo(256 + Math.cos(rad) * rIn, 256 + Math.sin(rad) * rIn)
      ctx.lineTo(256 + Math.cos(rad) * rOut, 256 + Math.sin(rad) * rOut)
      ctx.stroke()
    }

    // 4-point compass star
    const points = [0, 90, 180, 270]
    for (const deg of points) {
      const rad = ((deg - 90) * Math.PI) / 180
      const tipX = 256 + Math.cos(rad) * 158
      const tipY = 256 + Math.sin(rad) * 158
      const leftX = 256 + Math.cos(rad - Math.PI / 2) * 26
      const leftY = 256 + Math.sin(rad - Math.PI / 2) * 26
      const rightX = 256 + Math.cos(rad + Math.PI / 2) * 26
      const rightY = 256 + Math.sin(rad + Math.PI / 2) * 26

      ctx.fillStyle = deg === 0 ? 'rgba(245, 158, 11, 0.72)' : 'rgba(168, 134, 88, 0.44)'
      ctx.beginPath()
      ctx.moveTo(256, 256)
      ctx.lineTo(tipX, tipY)
      ctx.lineTo(leftX, leftY)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = deg === 0 ? 'rgba(217, 119, 6, 0.55)' : 'rgba(120, 96, 66, 0.34)'
      ctx.beginPath()
      ctx.moveTo(256, 256)
      ctx.lineTo(tipX, tipY)
      ctx.lineTo(rightX, rightY)
      ctx.closePath()
      ctx.fill()
    }

    // Cardinal labels
    ctx.fillStyle = 'rgba(120, 86, 48, 0.78)'
    ctx.font = '700 28px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('N', 256, 56)
    ctx.fillText('S', 256, 456)
    ctx.fillText('E', 456, 256)
    ctx.fillText('W', 56, 256)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createBeachBallTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 256)
  if (ctx) {
    const stripes = ['#fb7185', '#fffbeb', '#38bdf8', '#fbbf24', '#34d399', '#fffbeb']
    const stripeW = 512 / stripes.length
    stripes.forEach((col, idx) => {
      ctx.fillStyle = col
      ctx.fillRect(idx * stripeW, 0, stripeW + 1, 256)
    })
    // Crisp white polar caps + equatorial seam
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 512, 34)
    ctx.fillRect(0, 222, 512, 34)
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(0, 34)
    ctx.lineTo(512, 34)
    ctx.moveTo(0, 222)
    ctx.lineTo(512, 222)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createRacingStripeTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256)
  if (ctx) {
    // Rich terracotta-amber safari paint with subtle metallic gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 256)
    grad.addColorStop(0, '#f0b86b')
    grad.addColorStop(0.5, '#e7a95b')
    grad.addColorStop(1, '#c9853b')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 256, 256)

    // Dual warm cream + dark graphite lower accent stripe
    ctx.fillStyle = '#fef3c7'
    ctx.fillRect(0, 146, 256, 22)
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(0, 174, 256, 12)

    // Crisp subtle door panel gap & fender crease
    ctx.strokeStyle = 'rgba(69, 39, 14, 0.35)'
    ctx.lineWidth = 3
    ctx.strokeRect(4, 4, 248, 248)
    ctx.beginPath()
    ctx.moveTo(128, 12)
    ctx.lineTo(128, 244)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

