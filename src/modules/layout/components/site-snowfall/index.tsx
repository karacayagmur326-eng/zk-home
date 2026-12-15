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
  tumblePhase: number
  tumbleSpeed: number
  swayPhase: number
  swaySpeed: number
  swayAmp: number
  depth: number // 0: distant, 1: mid, 2: near, 3: lens bokeh
  z: number
  spriteIndex: number
}

// Pre-render high-contrast luminous snow sprites that look natural and unmistakably visible
// across both dark/photo hero areas and light cream/white storefront sections.
function createRealisticSnowSprites(): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = []

  const organicSilhouettes = [
    [
      [0.04, -0.95], [0.58, -0.68], [0.92, -0.14], [0.72, 0.56],
      [0.14, 0.94], [-0.52, 0.78], [-0.9, 0.2], [-0.74, -0.54],
    ],
    [
      [-0.08, -0.94], [0.66, -0.52], [0.94, 0.16], [0.46, 0.84],
      [-0.32, 0.9], [-0.88, 0.34], [-0.82, -0.42], [-0.36, -0.78],
    ],
    [
      [0.16, -0.92], [0.84, -0.28], [0.76, 0.52], [0.06, 0.94],
      [-0.64, 0.68], [-0.92, -0.08], [-0.52, -0.74],
    ],
  ]

  // 0..2: Organic snow flakes for mid & near layers
  for (const pts of organicSilhouettes) {
    const c = document.createElement("canvas")
    c.width = 56
    c.height = 56
    const ctx = c.getContext("2d")
    if (ctx) {
      const cx = 28
      const cy = 28
      const r = 17

      // Crisp cool-blue contrast shadow so snow never disappears on light cream/white
      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * (r + 2)
        const y = cy + py * (r + 2)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.fillStyle = "rgba(86, 114, 148, 0.44)"
      ctx.filter = "blur(2.4px)"
      ctx.fill()
      ctx.restore()

      // Bright snow-white organic body
      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * r
        const y = cy + py * r
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      const grad = ctx.createRadialGradient(cx - 2, cy - 2, 1.5, cx, cy, r + 2)
      grad.addColorStop(0, "rgba(255, 255, 255, 1)")
      grad.addColorStop(0.68, "rgba(252, 254, 255, 0.96)")
      grad.addColorStop(1, "rgba(240, 247, 255, 0.15)")
      ctx.fillStyle = grad
      ctx.filter = "blur(1.1px)"
      ctx.fill()
      ctx.restore()
    }
    sprites.push(c)
  }

  // 3..4: Cinematic foreground bokeh snow flakes (soft out-of-focus depth)
  for (let b = 0; b < 2; b++) {
    const c = document.createElement("canvas")
    c.width = 128
    c.height = 128
    const ctx = c.getContext("2d")
    if (ctx) {
      const cx = 64
      const cy = 64
      const pts = organicSilhouettes[b]
      const r = 38

      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * (r + 2.5)
        const y = cy + py * (r + 2.5)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.fillStyle = "rgba(96, 124, 156, 0.28)"
      ctx.filter = "blur(7px)"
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
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r + 8)
      grad.addColorStop(0, "rgba(255, 255, 255, 0.95)")
      grad.addColorStop(0.6, "rgba(248, 252, 255, 0.65)")
      grad.addColorStop(1, "rgba(255, 255, 255, 0)")
      ctx.fillStyle = grad
      ctx.filter = "blur(6px)"
      ctx.fill()
      ctx.restore()
    }
    sprites.push(c)
  }

  // 5: Distant crisp snow grain (clearly visible even on cream/white walls)
  const speck = document.createElement("canvas")
  speck.width = 20
  speck.height = 20
  const sctx = speck.getContext("2d")
  if (sctx) {
    const grad = sctx.createRadialGradient(10, 10, 0.6, 10, 10, 8.5)
    grad.addColorStop(0, "rgba(255, 255, 255, 1)")
    grad.addColorStop(0.48, "rgba(252, 254, 255, 0.95)")
    grad.addColorStop(0.76, "rgba(86, 114, 148, 0.48)")
    grad.addColorStop(1, "rgba(255, 255, 255, 0)")
    sctx.fillStyle = grad
    sctx.fillRect(0, 0, 20, 20)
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

    const sprites = createRealisticSnowSprites()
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
    // Truly dense, unmistakable realistic winter snowfall
    const distantCount = isMobile ? 120 : 280
    const midCount = isMobile ? 110 : 260
    const nearCount = isMobile ? 38 : 85
    const bokehCount = isMobile ? 10 : 25

    const makeFlake = (depth: number, randomY: boolean): Flake => {
      const z =
        depth === 0
          ? 0.45 + Math.random() * 0.3
          : depth === 1
            ? 0.8 + Math.random() * 0.4
            : depth === 2
              ? 1.25 + Math.random() * 0.4
              : 1.7 + Math.random() * 0.45

      const size =
        depth === 0
          ? 3.2 + Math.random() * 2.4 // 3.2..5.6px
          : depth === 1
            ? 6.0 + Math.random() * 5.2 // 6.0..11.2px
            : depth === 2
              ? 12.0 + Math.random() * 8.0 // 12..20px
              : isMobile
                ? 22 + Math.random() * 20
                : 28 + Math.random() * 30 // 28..58px soft bokeh

      const baseVy =
        depth === 0
          ? 36 + Math.random() * 24
          : depth === 1
            ? 64 + Math.random() * 40
            : depth === 2
              ? 110 + Math.random() * 52
              : 145 + Math.random() * 60

      const alpha =
        depth === 0
          ? 0.72 + Math.random() * 0.26
          : depth === 1
            ? 0.76 + Math.random() * 0.24
            : depth === 2
              ? 0.68 + Math.random() * 0.26
              : 0.26 + Math.random() * 0.24

      const spriteIndex =
        depth === 0
          ? 5
          : depth === 3
            ? 3 + Math.floor(Math.random() * 2)
            : Math.floor(Math.random() * 3)

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -size - Math.random() * 60,
        vx: 0,
        vy: baseVy,
        baseVy,
        size,
        alpha,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * (depth === 3 ? 0.4 : 1.4),
        tumblePhase: Math.random() * Math.PI * 2,
        tumbleSpeed: 1.2 + Math.random() * 2.0,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.55 + Math.random() * 0.9,
        swayAmp: depth === 0 ? 10 + Math.random() * 12 : 20 + Math.random() * 24,
        depth,
        z,
        spriteIndex,
      }
    }

    const flakes: Flake[] = [
      ...Array.from({ length: distantCount }, () => makeFlake(0, true)),
      ...Array.from({ length: midCount }, () => makeFlake(1, true)),
      ...Array.from({ length: nearCount }, () => makeFlake(2, true)),
      ...Array.from({ length: bokehCount }, () => makeFlake(3, true)),
    ]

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
        pointer.vx = Math.max(-70, Math.min(70, dx))
        pointer.vy = Math.max(-50, Math.min(50, dy))
        sweepImpulseX = Math.max(-340, Math.min(340, sweepImpulseX * 0.68 + dx * 7.5))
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
        sweepImpulseX *= Math.pow(0.28, dt)
        pointer.vx *= Math.pow(0.08, dt)
        pointer.vy *= Math.pow(0.08, dt)
      }

      // Pronounced natural breeze + strong mouse-steered wind direction
      const steadyBreeze = pointer.active ? pointer.normX * 185 : -18
      const targetWind = steadyBreeze + sweepImpulseX
      currentWindX += (targetWind - currentWindX) * Math.min(1, dt * 5.0)

      ctx.clearRect(0, 0, width, height)

      const swirlRadius = 220
      const swirlRadiusSq = swirlRadius * swirlRadius

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.swayPhase += f.swaySpeed * dt
        f.rotation += f.rotSpeed * dt
        f.tumblePhase += f.tumbleSpeed * dt

        const naturalSway = Math.sin(f.swayPhase) * f.swayAmp
        const desiredVx = currentWindX * f.z + naturalSway

        if (pointer.active && idleMs < 260) {
          const dx = f.x - pointer.x
          const dy = f.y - pointer.y
          const distSq = dx * dx + dy * dy
          if (distSq < swirlRadiusSq && distSq > 1) {
            const dist = Math.sqrt(distSq)
            const falloff = (1 - dist / swirlRadius) ** 2
            f.vx += pointer.vx * falloff * 26 * f.z * dt
            f.vy += pointer.vy * falloff * 14 * f.z * dt
          }
        }

        f.vx += (desiredVx - f.vx) * Math.min(1, dt * 4.0)
        f.vy += (f.baseVy - f.vy) * Math.min(1, dt * 3.0)

        f.x += f.vx * dt
        f.y += Math.max(14, f.vy) * dt

        const margin = f.size + 28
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
        } else if (f.depth === 1 || f.depth === 2) {
          const tumbleScaleX = 0.48 + 0.52 * Math.abs(Math.cos(f.tumblePhase))
          ctx.translate(f.x, f.y)
          ctx.rotate(f.rotation)
          ctx.scale(tumbleScaleX, 1)
          ctx.drawImage(sprite, -f.size * 0.5, -f.size * 0.5, f.size, f.size)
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
