"use client"

import { useEffect, useRef } from "react"

type Flake = {
  x: number
  y: number
  vx: number
  vy: number
  baseVy: number
  size: number
  alpha: number
  rotation: number
  rotSpeed: number
  swayPhase: number
  swaySpeed: number
  swayAmp: number
  depth: number // 0: crisp tiny speck (2-4px), 1: medium feathered soft flake (5-12px), 2: foreground organic bokeh (16-36px)
  z: number
  spriteIndex: number
}

// Faithfully reproduces Cartier #tunya's 3-layer organic snowfall:
// no 6-point icons — crisp tiny distant specks, soft-feathered medium oval/organic flecks,
// and translucent slightly polygonal Gaussian-blurred foreground bokeh flakes.
function createCartierTunyaSprites(): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = []

  // Organic rounded-polygonal silhouettes (pentagonal/hexagonal soft flakes like Cartier)
  const silhouettes = [
    [
      [0.05, -0.94], [0.74, -0.56], [0.92, 0.16], [0.42, 0.86],
      [-0.46, 0.82], [-0.9, 0.12], [-0.68, -0.62],
    ],
    [
      [-0.1, -0.92], [0.64, -0.66], [0.94, 0.04], [0.58, 0.76],
      [-0.22, 0.92], [-0.84, 0.36], [-0.82, -0.44],
    ],
    [
      [0.14, -0.9], [0.82, -0.32], [0.76, 0.52], [0.06, 0.94],
      [-0.68, 0.64], [-0.92, -0.14], [-0.46, -0.78],
    ],
  ]

  // 0..2: Medium soft-feathered organic flakes (5–12px on screen)
  for (const pts of silhouettes) {
    const c = document.createElement("canvas")
    c.width = 48
    c.height = 48
    const ctx = c.getContext("2d")
    if (ctx) {
      const cx = 24
      const cy = 24
      const r = 14

      // Subtle cool rim so white snow reads cleanly on ZK Home's light cream/white pages
      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * (r + 1.4)
        const y = cy + py * (r + 1.4)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.fillStyle = "rgba(110, 128, 152, 0.28)"
      ctx.filter = "blur(2.4px)"
      ctx.fill()
      ctx.restore()

      // Soft feathered white core
      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * r
        const y = cy + py * r
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, r + 2)
      grad.addColorStop(0, "rgba(255, 255, 255, 1)")
      grad.addColorStop(0.65, "rgba(252, 253, 255, 0.9)")
      grad.addColorStop(1, "rgba(255, 255, 255, 0)")
      ctx.fillStyle = grad
      ctx.filter = "blur(1.4px)"
      ctx.fill()
      ctx.restore()
    }
    sprites.push(c)
  }

  // 3..4: Foreground translucent organic bokeh flakes (16–36px on screen)
  for (let b = 0; b < 2; b++) {
    const c = document.createElement("canvas")
    c.width = 112
    c.height = 112
    const ctx = c.getContext("2d")
    if (ctx) {
      const cx = 56
      const cy = 56
      const pts = silhouettes[b]
      const r = 34

      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * (r + 2)
        const y = cy + py * (r + 2)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.fillStyle = "rgba(115, 134, 158, 0.2)"
      ctx.filter = "blur(6.5px)"
      ctx.fill()
      ctx.restore()

      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * r
        const y = cy + py * r
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r + 6)
      grad.addColorStop(0, "rgba(255, 255, 255, 0.94)")
      grad.addColorStop(0.6, "rgba(250, 252, 255, 0.62)")
      grad.addColorStop(1, "rgba(255, 255, 255, 0)")
      ctx.fillStyle = grad
      ctx.filter = "blur(5.5px)"
      ctx.fill()
      ctx.restore()
    }
    sprites.push(c)
  }

  // 5: Crisp pinpoint distant speck (2–4px on screen)
  const speck = document.createElement("canvas")
  speck.width = 16
  speck.height = 16
  const sctx = speck.getContext("2d")
  if (sctx) {
    const grad = sctx.createRadialGradient(8, 8, 0.5, 8, 8, 6.5)
    grad.addColorStop(0, "rgba(255, 255, 255, 1)")
    grad.addColorStop(0.5, "rgba(252, 254, 255, 0.92)")
    grad.addColorStop(0.76, "rgba(110, 128, 152, 0.34)")
    grad.addColorStop(1, "rgba(255, 255, 255, 0)")
    sctx.fillStyle = grad
    sctx.fillRect(0, 0, 16, 16)
  }
  sprites.push(speck)

  return sprites
}

export default function SiteSnowfall({ enabled }: { enabled?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!enabled) return
    if (typeof window === "undefined") return
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d", { alpha: true })
    if (!ctx) return

    const sprites = createCartierTunyaSprites()
    let width = window.innerWidth
    let height = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const isMobile = width < 768
    // Matches Cartier #tunya proportion: ~68% tiny crisp specks, ~24% medium soft flakes, ~8% foreground bokeh
    const totalCount = isMobile ? 125 : 240
    const tinyCount = Math.round(totalCount * 0.68)
    const midCount = Math.round(totalCount * 0.24)
    const bokehCount = totalCount - tinyCount - midCount

    const makeFlake = (depth: number, randomY: boolean): Flake => {
      const z =
        depth === 0
          ? 0.4 + Math.random() * 0.35
          : depth === 1
            ? 0.85 + Math.random() * 0.45
            : 1.45 + Math.random() * 0.45

      const size =
        depth === 0
          ? 2.2 + Math.random() * 2.0 // 2.2..4.2px crisp specks
          : depth === 1
            ? 5.5 + Math.random() * 7.5 // 5.5..13px soft feathered medium flakes
            : isMobile
              ? 16 + Math.random() * 16
              : 18 + Math.random() * 22 // 18..40px organic foreground bokeh

      // Cartier #tunya measured fall speeds: 25-45 px/s distant, 45-65 px/s mid, 70-95 px/s foreground
      const baseVy =
        depth === 0
          ? 25 + Math.random() * 20
          : depth === 1
            ? 44 + Math.random() * 24
            : 68 + Math.random() * 26

      const alpha =
        depth === 0
          ? 0.74 + Math.random() * 0.24
          : depth === 1
            ? 0.64 + Math.random() * 0.3
            : 0.28 + Math.random() * 0.32

      const spriteIndex =
        depth === 0 ? 5 : depth === 1 ? Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 2)

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -size - Math.random() * 50,
        vx: 0,
        vy: baseVy,
        baseVy,
        size,
        alpha,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * (depth === 2 ? 0.35 : 0.75),
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.4 + Math.random() * 0.7,
        swayAmp: depth === 0 ? 6 + Math.random() * 8 : 14 + Math.random() * 14,
        depth,
        z,
        spriteIndex,
      }
    }

    const flakes: Flake[] = [
      ...Array.from({ length: tinyCount }, () => makeFlake(0, true)),
      ...Array.from({ length: midCount }, () => makeFlake(1, true)),
      ...Array.from({ length: bokehCount }, () => makeFlake(2, true)),
    ]

    // Smooth mouse-steered wind direction + cursor swirl
    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      prevX: width * 0.5,
      prevY: height * 0.5,
      vx: 0,
      vy: 0,
      normX: 0,
      active: false,
      lastMove: 0,
    }

    let currentWindX = 0
    let sweepImpulseX = 0

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now()
      const dx = e.clientX - pointer.prevX
      const dy = e.clientY - pointer.prevY
      pointer.prevX = pointer.x
      pointer.prevY = pointer.y
      pointer.x = e.clientX
      pointer.y = e.clientY
      pointer.normX = (e.clientX / Math.max(width, 1) - 0.5) * 2

      if (pointer.active && now - pointer.lastMove < 140) {
        pointer.vx = Math.max(-60, Math.min(60, dx))
        pointer.vy = Math.max(-45, Math.min(45, dy))
        sweepImpulseX = Math.max(-240, Math.min(240, sweepImpulseX * 0.65 + dx * 5.8))
      } else {
        pointer.vx = 0
        pointer.vy = 0
      }
      pointer.active = true
      pointer.lastMove = now
    }

    const onPointerLeave = () => {
      pointer.active = false
      pointer.vx = 0
      pointer.vy = 0
      pointer.normX = 0
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("pointerleave", onPointerLeave, { passive: true })
    window.addEventListener("resize", resize, { passive: true })

    let rafId = 0
    let lastTime = performance.now()
    let paused = document.hidden

    const onVisibility = () => {
      paused = document.hidden
      if (!paused) lastTime = performance.now()
    }
    document.addEventListener("visibilitychange", onVisibility)

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick)
      if (paused) return

      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000))
      lastTime = now

      const idleMs = now - pointer.lastMove
      if (idleMs > 60) {
        sweepImpulseX *= Math.pow(0.25, dt)
        pointer.vx *= Math.pow(0.08, dt)
        pointer.vy *= Math.pow(0.08, dt)
      }

      // Gentle default drift (-6 px/s like Cartier) + fluid mouse-steered wind direction
      const steadyBreeze = pointer.active ? pointer.normX * 130 : -6
      const targetWind = steadyBreeze + sweepImpulseX
      currentWindX += (targetWind - currentWindX) * Math.min(1, dt * 4.5)

      ctx.clearRect(0, 0, width, height)

      const swirlRadius = 195
      const swirlRadiusSq = swirlRadius * swirlRadius

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.swayPhase += f.swaySpeed * dt
        f.rotation += f.rotSpeed * dt

        const naturalSway = Math.sin(f.swayPhase) * f.swayAmp
        const desiredVx = currentWindX * f.z + naturalSway

        if (pointer.active && idleMs < 250) {
          const dx = f.x - pointer.x
          const dy = f.y - pointer.y
          const distSq = dx * dx + dy * dy
          if (distSq < swirlRadiusSq && distSq > 1) {
            const dist = Math.sqrt(distSq)
            const falloff = (1 - dist / swirlRadius) ** 2
            f.vx += pointer.vx * falloff * 22 * f.z * dt
            f.vy += pointer.vy * falloff * 12 * f.z * dt
          }
        }

        f.vx += (desiredVx - f.vx) * Math.min(1, dt * 3.6)
        f.vy += (f.baseVy - f.vy) * Math.min(1, dt * 2.6)

        f.x += f.vx * dt
        f.y += Math.max(10, f.vy) * dt

        const margin = f.size + 24
        if (f.y > height + margin) {
          f.y = -margin
          f.x = Math.random() * width
        }
        if (f.x > width + margin) f.x = -margin
        else if (f.x < -margin) f.x = width + margin

        const sprite = sprites[f.spriteIndex]
        ctx.save()
        ctx.globalAlpha = f.alpha
        if (f.depth === 0) {
          ctx.drawImage(sprite, f.x - f.size * 0.5, f.y - f.size * 0.5, f.size, f.size)
        } else {
          ctx.translate(f.x, f.y)
          ctx.rotate(f.rotation)
          ctx.drawImage(sprite, -f.size * 0.5, -f.size * 0.5, f.size, f.size)
        }
        ctx.restore()
      }
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerleave", onPointerLeave)
      window.removeEventListener("resize", resize)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full select-none"
    />
  )
}
