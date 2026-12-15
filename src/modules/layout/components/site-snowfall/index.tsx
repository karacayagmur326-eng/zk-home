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
  depth: number // 0: distant speck, 1: mid crystalline flake, 2: near bokeh flake
  spriteIndex: number
}

// Pre-render organic irregular crystalline snow sprites & soft bokeh flakes once
// for buttery 60fps rendering with negligible CPU/GPU cost.
function createSnowSprites(): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = []

  // 0..2: Organic irregular crystalline flakes (slightly jagged, never uniform circles)
  const organicShapes = [
    [
      [0.0, -0.92], [0.42, -0.66], [0.88, -0.24], [0.76, 0.36],
      [0.34, 0.86], [-0.28, 0.88], [-0.78, 0.42], [-0.88, -0.2], [-0.46, -0.74],
    ],
    [
      [0.08, -0.95], [0.58, -0.52], [0.92, 0.05], [0.52, 0.68],
      [-0.08, 0.92], [-0.64, 0.56], [-0.9, -0.08], [-0.48, -0.68],
    ],
    [
      [-0.12, -0.88], [0.46, -0.76], [0.84, -0.14], [0.68, 0.52],
      [0.14, 0.9], [-0.48, 0.72], [-0.86, 0.16], [-0.62, -0.54],
    ],
  ]

  for (const pts of organicShapes) {
    const c = document.createElement("canvas")
    c.width = 48
    c.height = 48
    const ctx = c.getContext("2d")
    if (ctx) {
      const cx = 24
      const cy = 24
      const r = 15

      // Very subtle cool contrast halo so white flakes stay crisp over light pages too
      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * (r + 1.8)
        const y = cy + py * (r + 1.8)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.fillStyle = "rgba(104, 122, 148, 0.34)"
      ctx.filter = "blur(2.2px)"
      ctx.fill()
      ctx.restore()

      // Luminous off-white organic flake core
      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * r
        const y = cy + py * r
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      const grad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, r + 2)
      grad.addColorStop(0, "rgba(255, 255, 255, 1)")
      grad.addColorStop(0.68, "rgba(252, 250, 253, 0.92)")
      grad.addColorStop(1, "rgba(246, 242, 245, 0.15)")
      ctx.fillStyle = grad
      ctx.filter = "blur(0.8px)"
      ctx.fill()
      ctx.restore()
    }
    sprites.push(c)
  }

  // 3..4: Foreground soft out-of-focus bokeh flakes (Cartier depth-of-field signature)
  for (let b = 0; b < 2; b++) {
    const c = document.createElement("canvas")
    c.width = 96
    c.height = 96
    const ctx = c.getContext("2d")
    if (ctx) {
      const cx = 48
      const cy = 48
      const pts = organicShapes[b]
      const r = 30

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
      grad.addColorStop(0, "rgba(255, 255, 255, 0.92)")
      grad.addColorStop(0.55, "rgba(250, 246, 248, 0.58)")
      grad.addColorStop(1, "rgba(255, 255, 255, 0)")
      ctx.fillStyle = grad
      ctx.filter = "blur(5.5px)"
      ctx.fill()
      ctx.restore()
    }
    sprites.push(c)
  }

  // 5: Tiny sharp pinpoint distant speck
  const speck = document.createElement("canvas")
  speck.width = 16
  speck.height = 16
  const sctx = speck.getContext("2d")
  if (sctx) {
    const grad = sctx.createRadialGradient(8, 8, 0.5, 8, 8, 6.5)
    grad.addColorStop(0, "rgba(255, 255, 255, 1)")
    grad.addColorStop(0.45, "rgba(248, 250, 252, 0.88)")
    grad.addColorStop(0.75, "rgba(104, 122, 148, 0.34)")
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

    const sprites = createSnowSprites()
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
    const count = isMobile ? 140 : 320

    const makeFlake = (randomY: boolean): Flake => {
      const r = Math.random()
      // 46% distant pinpoint specks, 44% mid organic flakes, 10% near bokeh flakes
      const depth = r < 0.46 ? 0 : r < 0.9 ? 1 : 2
      const size =
        depth === 0
          ? 2.8 + Math.random() * 2.8
          : depth === 1
            ? 6.5 + Math.random() * 6.8
            : 20 + Math.random() * 20
      const baseVy =
        depth === 0
          ? 20 + Math.random() * 20
          : depth === 1
            ? 34 + Math.random() * 28
            : 50 + Math.random() * 34
      const alpha =
        depth === 0
          ? 0.68 + Math.random() * 0.32
          : depth === 1
            ? 0.66 + Math.random() * 0.32
            : 0.32 + Math.random() * 0.28
      const spriteIndex =
        depth === 0 ? 5 : depth === 1 ? Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 2)

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -size - Math.random() * 40,
        vx: 0,
        vy: baseVy,
        baseVy,
        size,
        alpha,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * (depth === 2 ? 0.45 : 0.9),
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.45 + Math.random() * 0.85,
        swayAmp: depth === 0 ? 10 + Math.random() * 12 : 18 + Math.random() * 24,
        depth,
        spriteIndex,
      }
    }

    const flakes: Flake[] = Array.from({ length: count }, () => makeFlake(true))

    // Mouse-driven wind & local swirl state
    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      prevX: width * 0.5,
      prevY: height * 0.5,
      vx: 0,
      vy: 0,
      active: false,
      lastMove: 0,
    }

    let globalWindX = 0
    let targetWindX = 0

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now()
      const dx = e.clientX - pointer.prevX
      const dy = e.clientY - pointer.prevY
      pointer.prevX = pointer.x
      pointer.prevY = pointer.y
      pointer.x = e.clientX
      pointer.y = e.clientY

      // Smooth velocity clamping for graceful Cartier-like wind response
      if (pointer.active && now - pointer.lastMove < 120) {
        pointer.vx = Math.max(-45, Math.min(45, dx))
        pointer.vy = Math.max(-35, Math.min(35, dy))
        // Mouse horizontal sweep smoothly steers overall snowfall wind direction
        const normalizedX = (e.clientX / Math.max(width, 1) - 0.5) * 2 // -1..1
        targetWindX = Math.max(-190, Math.min(190, targetWindX * 0.55 + dx * 5.4 + normalizedX * 42))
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
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("pointerleave", onPointerLeave, { passive: true })
    window.addEventListener("resize", resize, { passive: true })

    let rafId = 0
    let lastTime = performance.now()
    let paused = document.hidden

    const onVisibility = () => {
      paused = document.hidden
      if (!paused) {
        lastTime = performance.now()
      }
    }
    document.addEventListener("visibilitychange", onVisibility)

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick)
      if (paused) return

      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000))
      lastTime = now

      // Gently relax wind and pointer impulse back to calm atmospheric drift
      const idleMs = now - pointer.lastMove
      if (idleMs > 90) {
        targetWindX *= Math.pow(0.28, dt)
        pointer.vx *= Math.pow(0.06, dt)
        pointer.vy *= Math.pow(0.06, dt)
      }
      globalWindX += (targetWindX - globalWindX) * Math.min(1, dt * 4.5)

      ctx.clearRect(0, 0, width, height)

      const interactionRadius = 175
      const interactionRadiusSq = interactionRadius * interactionRadius

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.swayPhase += f.swaySpeed * dt
        f.rotation += f.rotSpeed * dt

        // Depth-scaled wind response (near flakes react stronger to mouse wind)
        const depthFactor = f.depth === 0 ? 0.55 : f.depth === 1 ? 1.0 : 1.45
        const naturalSway = Math.sin(f.swayPhase) * f.swayAmp
        const desiredVx = globalWindX * depthFactor + naturalSway

        // Local cursor wake / swirl effect when mouse sweeps near particles
        if (pointer.active && idleMs < 260) {
          const dx = f.x - pointer.x
          const dy = f.y - pointer.y
          const distSq = dx * dx + dy * dy
          if (distSq < interactionRadiusSq && distSq > 1) {
            const dist = Math.sqrt(distSq)
            const falloff = (1 - dist / interactionRadius) ** 2
            f.vx += pointer.vx * falloff * 20 * depthFactor * dt
            f.vy += pointer.vy * falloff * 12 * depthFactor * dt
          }
        }

        f.vx += (desiredVx - f.vx) * Math.min(1, dt * 3.2)
        f.vy += (f.baseVy - f.vy) * Math.min(1, dt * 2.5)

        f.x += f.vx * dt
        f.y += Math.max(8, f.vy) * dt

        // Seamless wrap-around on all edges
        const margin = f.size + 16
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
