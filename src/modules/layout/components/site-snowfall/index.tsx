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
  depth: number // 0: fine dust speck (1-3px), 1: tumbling irregular crystal fleck (4-8px), 2: rare soft bokeh
  z: number // continuous 0.25..1.8 depth factor for smooth 3D parallax & wind response
  spriteIndex: number
}

// Pre-render sharp irregular crystalline flecks (NOT round polka-dots) and rare ultra-soft bokeh.
function createCartierSprites(): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = []

  // 0..3: Sharp, angular, asymmetric crystalline snow flecks (irregular polygon flakes)
  const crystalShapes = [
    [
      [0.0, -1.0], [0.28, -0.52], [0.86, -0.45], [0.46, 0.08],
      [0.72, 0.72], [0.08, 0.56], [-0.45, 0.92], [-0.52, 0.24], [-0.95, -0.18], [-0.36, -0.46],
    ],
    [
      [0.12, -0.96], [0.68, -0.44], [0.92, 0.14], [0.34, 0.62],
      [-0.14, 0.96], [-0.62, 0.42], [-0.92, -0.12], [-0.38, -0.58],
    ],
    [
      [-0.18, -0.92], [0.48, -0.68], [0.88, -0.05], [0.54, 0.58],
      [0.02, 0.88], [-0.58, 0.64], [-0.86, 0.04], [-0.42, -0.62],
    ],
    [
      [0.0, -0.95], [0.52, -0.22], [0.96, 0.18], [0.28, 0.48],
      [-0.08, 0.96], [-0.44, 0.36], [-0.94, 0.06], [-0.46, -0.34],
    ],
  ]

  for (const pts of crystalShapes) {
    const c = document.createElement("canvas")
    c.width = 40
    c.height = 40
    const ctx = c.getContext("2d")
    if (ctx) {
      const cx = 20
      const cy = 20
      const r = 13

      // Very delicate crisp edge shadow (no muddy gray ring)
      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * (r + 0.8)
        const y = cy + py * (r + 0.8)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.fillStyle = "rgba(125, 138, 156, 0.16)"
      ctx.filter = "blur(1.2px)"
      ctx.fill()
      ctx.restore()

      // Pure crisp snow crystal body
      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * r
        const y = cy + py * r
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      const grad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, r + 1)
      grad.addColorStop(0, "rgba(255, 255, 255, 1)")
      grad.addColorStop(0.75, "rgba(255, 253, 255, 0.92)")
      grad.addColorStop(1, "rgba(255, 250, 252, 0.2)")
      ctx.fillStyle = grad
      ctx.filter = "blur(0.4px)"
      ctx.fill()
      ctx.restore()
    }
    sprites.push(c)
  }

  // 4: Ultra-soft rare foreground camera-lens bokeh (ghostly, never a hard circle)
  const bokeh = document.createElement("canvas")
  bokeh.width = 180
  bokeh.height = 180
  const bctx = bokeh.getContext("2d")
  if (bctx) {
    const cx = 90
    const cy = 90
    const pts = crystalShapes[1]
    const r = 56
    bctx.save()
    bctx.beginPath()
    pts.forEach(([px, py], i) => {
      const x = cx + px * r
      const y = cy + py * r
      if (i === 0) bctx.moveTo(x, y)
      else bctx.lineTo(x, y)
    })
    bctx.closePath()
    const grad = bctx.createRadialGradient(cx, cy, 8, cx, cy, r + 12)
    grad.addColorStop(0, "rgba(255, 255, 255, 0.9)")
    grad.addColorStop(0.55, "rgba(255, 252, 254, 0.45)")
    grad.addColorStop(1, "rgba(255, 255, 255, 0)")
    bctx.fillStyle = grad
    bctx.filter = "blur(11px)"
    bctx.fill()
    bctx.restore()
  }
  sprites.push(bokeh)

  // 5: Ultra-fine luminous pinpoint snow dust speck (Cartier signature background sparkle)
  const speck = document.createElement("canvas")
  speck.width = 12
  speck.height = 12
  const sctx = speck.getContext("2d")
  if (sctx) {
    const grad = sctx.createRadialGradient(6, 6, 0.3, 6, 6, 5)
    grad.addColorStop(0, "rgba(255, 255, 255, 1)")
    grad.addColorStop(0.45, "rgba(255, 255, 255, 0.85)")
    grad.addColorStop(0.75, "rgba(140, 152, 168, 0.14)")
    grad.addColorStop(1, "rgba(255, 255, 255, 0)")
    sctx.fillStyle = grad
    sctx.fillRect(0, 0, 12, 12)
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

    const sprites = createCartierSprites()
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
    // Airy, refined Cartier density: mostly ultra-fine dust + delicate tumbling flecks + 3-4 rare bokeh
    const count = isMobile ? 110 : 240

    const makeFlake = (randomY: boolean, forceBokeh = false): Flake => {
      const r = Math.random()
      const depth = forceBokeh ? 2 : r < 0.74 ? 0 : 1
      const z =
        depth === 0
          ? 0.3 + Math.random() * 0.55
          : depth === 1
            ? 0.85 + Math.random() * 0.65
            : 1.55 + Math.random() * 0.45

      const size =
        depth === 0
          ? 1.6 + Math.random() * 2.2 // fine crisp snow dust (1.6..3.8px)
          : depth === 1
            ? 4.2 + Math.random() * 4.8 // delicate tumbling crystal flecks (4.2..9px)
            : isMobile
              ? 36 + Math.random() * 28
              : 54 + Math.random() * 52 // rare ghostly foreground bokeh

      const baseVy =
        depth === 0
          ? 14 + Math.random() * 18
          : depth === 1
            ? 24 + Math.random() * 22
            : 38 + Math.random() * 24

      const alpha =
        depth === 0
          ? 0.55 + Math.random() * 0.45
          : depth === 1
            ? 0.58 + Math.random() * 0.34
            : 0.18 + Math.random() * 0.16

      const spriteIndex =
        depth === 0 ? 5 : depth === 1 ? Math.floor(Math.random() * 4) : 4

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -size - Math.random() * 60,
        vx: 0,
        vy: baseVy,
        baseVy,
        size,
        alpha,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * (depth === 2 ? 0.25 : 1.1),
        tumblePhase: Math.random() * Math.PI * 2,
        tumbleSpeed: 1.1 + Math.random() * 1.8,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.4 + Math.random() * 0.75,
        swayAmp: depth === 0 ? 8 + Math.random() * 10 : 16 + Math.random() * 18,
        depth,
        z,
        spriteIndex,
      }
    }

    const bokehCount = isMobile ? 2 : 4
    const flakes: Flake[] = [
      ...Array.from({ length: count - bokehCount }, () => makeFlake(true, false)),
      ...Array.from({ length: bokehCount }, () => makeFlake(true, true)),
    ]

    // Continuous mouse wind steering + smooth sweep impulse + local swirl
    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      prevX: width * 0.5,
      prevY: height * 0.5,
      vx: 0,
      vy: 0,
      normX: 0, // -1 (left) .. +1 (right) continuously steers fall angle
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
        pointer.vx = Math.max(-55, Math.min(55, dx))
        pointer.vy = Math.max(-40, Math.min(40, dy))
        // Sweeping mouse adds immediate wind gust in the exact direction of movement
        sweepImpulseX = Math.max(-220, Math.min(220, sweepImpulseX * 0.65 + dx * 5.2))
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
        sweepImpulseX *= Math.pow(0.22, dt)
        pointer.vx *= Math.pow(0.08, dt)
        pointer.vy *= Math.pow(0.08, dt)
      }

      // Mouse X position smoothly steers continuous diagonal breeze (-95..+95 px/s) + sweep gust
      const steadyBreeze = pointer.active ? pointer.normX * 95 : 0
      const targetWind = steadyBreeze + sweepImpulseX
      currentWindX += (targetWind - currentWindX) * Math.min(1, dt * 4.2)

      ctx.clearRect(0, 0, width, height)

      const swirlRadius = 185
      const swirlRadiusSq = swirlRadius * swirlRadius

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.swayPhase += f.swaySpeed * dt
        f.rotation += f.rotSpeed * dt
        f.tumblePhase += f.tumbleSpeed * dt

        // 3D parallax wind: closer flakes drift faster than distant snow dust
        const naturalSway = Math.sin(f.swayPhase) * f.swayAmp
        const desiredVx = currentWindX * f.z + naturalSway

        // Gentle cursor vortex/deflection as mouse passes through the snow
        if (pointer.active && idleMs < 240) {
          const dx = f.x - pointer.x
          const dy = f.y - pointer.y
          const distSq = dx * dx + dy * dy
          if (distSq < swirlRadiusSq && distSq > 1) {
            const dist = Math.sqrt(distSq)
            const falloff = (1 - dist / swirlRadius) ** 2
            f.vx += pointer.vx * falloff * 18 * f.z * dt
            f.vy += pointer.vy * falloff * 10 * f.z * dt
          }
        }

        f.vx += (desiredVx - f.vx) * Math.min(1, dt * 3.4)
        f.vy += (f.baseVy - f.vy) * Math.min(1, dt * 2.4)

        f.x += f.vx * dt
        f.y += Math.max(6, f.vy) * dt

        const margin = f.size + 24
        if (f.y > height + margin) {
          f.y = -margin
          f.x = Math.random() * width
        }
        if (f.x > width + margin) f.x = -margin
        else if (f.x < -margin) f.x = width + margin

        const sprite = sprites[f.spriteIndex]
        ctx.save()
        if (f.depth === 0) {
          // Subtle twinkle on fine dust specks
          const twinkle = 0.8 + 0.2 * Math.sin(f.tumblePhase)
          ctx.globalAlpha = f.alpha * twinkle
          ctx.drawImage(sprite, f.x - f.size * 0.5, f.y - f.size * 0.5, f.size, f.size)
        } else if (f.depth === 1) {
          // 3D tumbling crystal flake (flattens & glints as it turns in the air)
          const tumbleScaleX = 0.35 + 0.65 * Math.abs(Math.cos(f.tumblePhase))
          ctx.globalAlpha = f.alpha * (0.75 + 0.25 * tumbleScaleX)
          ctx.translate(f.x, f.y)
          ctx.rotate(f.rotation)
          ctx.scale(tumbleScaleX, 1)
          ctx.drawImage(sprite, -f.size * 0.5, -f.size * 0.5, f.size, f.size)
        } else {
          // Rare ghostly foreground bokeh
          ctx.globalAlpha = f.alpha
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
