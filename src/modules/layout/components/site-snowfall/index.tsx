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
  depth: number // 0: fine crisp flake, 1: mid crystalline snowflake, 2: foreground soft bokeh
  z: number // 0.35..1.85 depth factor for 3D parallax & mouse wind
  spriteIndex: number
}

// Pre-render real 6-branch delicate snowflakes, irregular crystalline flecks, and soft bokeh
// tuned specifically so white snow reads clearly over ZK Home's light cream/marble & white backgrounds.
function createSnowSprites(): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = []

  // 0..1: Delicate 6-point crystalline snowflakes
  for (let variant = 0; variant < 2; variant++) {
    const c = document.createElement("canvas")
    c.width = 48
    c.height = 48
    const ctx = c.getContext("2d")
    if (ctx) {
      const cx = 24
      const cy = 24
      const armLen = variant === 0 ? 17 : 15

      const drawCrystal = (stroke: string, lineWidth: number, blurPx: number) => {
        ctx.save()
        ctx.translate(cx, cy)
        ctx.strokeStyle = stroke
        ctx.lineCap = "round"
        ctx.lineWidth = lineWidth
        if (blurPx > 0) ctx.filter = `blur(${blurPx}px)`
        for (let a = 0; a < 6; a++) {
          ctx.save()
          ctx.rotate((a * Math.PI) / 3)
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(0, -armLen)
          // Two delicate side branches per arm
          ctx.moveTo(0, -armLen * 0.52)
          ctx.lineTo(-armLen * 0.28, -armLen * 0.74)
          ctx.moveTo(0, -armLen * 0.52)
          ctx.lineTo(armLen * 0.28, -armLen * 0.74)
          if (variant === 0) {
            ctx.moveTo(0, -armLen * 0.78)
            ctx.lineTo(-armLen * 0.18, -armLen * 0.92)
            ctx.moveTo(0, -armLen * 0.78)
            ctx.lineTo(armLen * 0.18, -armLen * 0.92)
          }
          ctx.stroke()
          ctx.restore()
        }
        ctx.restore()
      }

      // Cool icy contrast halo so crystal reads clearly on light cream/white
      drawCrystal("rgba(105, 132, 165, 0.42)", 3.4, 1.5)
      // Bright pure snow-white crystal core
      drawCrystal("rgba(255, 255, 255, 0.98)", 1.9, 0)
    }
    sprites.push(c)
  }

  // 2..3: Organic irregular crystalline snow flecks (Cartier-style asymmetric flakes)
  const organicShapes = [
    [
      [0.0, -0.96], [0.36, -0.58], [0.88, -0.34], [0.62, 0.22],
      [0.44, 0.84], [-0.18, 0.74], [-0.74, 0.52], [-0.88, -0.14], [-0.42, -0.68],
    ],
    [
      [0.12, -0.94], [0.62, -0.48], [0.92, 0.12], [0.42, 0.68],
      [-0.14, 0.92], [-0.66, 0.46], [-0.88, -0.18], [-0.38, -0.64],
    ],
  ]

  for (const pts of organicShapes) {
    const c = document.createElement("canvas")
    c.width = 40
    c.height = 40
    const ctx = c.getContext("2d")
    if (ctx) {
      const cx = 20
      const cy = 20
      const r = 13

      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * (r + 1.5)
        const y = cy + py * (r + 1.5)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.fillStyle = "rgba(105, 132, 165, 0.36)"
      ctx.filter = "blur(1.8px)"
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
      const grad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, r + 1)
      grad.addColorStop(0, "rgba(255, 255, 255, 1)")
      grad.addColorStop(0.7, "rgba(252, 254, 255, 0.95)")
      grad.addColorStop(1, "rgba(240, 246, 252, 0.25)")
      ctx.fillStyle = grad
      ctx.filter = "blur(0.5px)"
      ctx.fill()
      ctx.restore()
    }
    sprites.push(c)
  }

  // 4: Soft foreground camera-lens bokeh flake
  const bokeh = document.createElement("canvas")
  bokeh.width = 160
  bokeh.height = 160
  const bctx = bokeh.getContext("2d")
  if (bctx) {
    const cx = 80
    const cy = 80
    const pts = organicShapes[1]
    const r = 50
    bctx.save()
    bctx.beginPath()
    pts.forEach(([px, py], i) => {
      const x = cx + px * r
      const y = cy + py * r
      if (i === 0) bctx.moveTo(x, y)
      else bctx.lineTo(x, y)
    })
    bctx.closePath()
    const grad = bctx.createRadialGradient(cx, cy, 6, cx, cy, r + 12)
    grad.addColorStop(0, "rgba(255, 255, 255, 0.92)")
    grad.addColorStop(0.58, "rgba(242, 247, 252, 0.52)")
    grad.addColorStop(1, "rgba(255, 255, 255, 0)")
    bctx.fillStyle = grad
    bctx.filter = "blur(9px)"
    bctx.fill()
    bctx.restore()
  }
  sprites.push(bokeh)

  // 5: Crisp visible background snow speck (with subtle cool rim so it shows on cream/white)
  const speck = document.createElement("canvas")
  speck.width = 18
  speck.height = 18
  const sctx = speck.getContext("2d")
  if (sctx) {
    const grad = sctx.createRadialGradient(9, 9, 0.5, 9, 9, 7.5)
    grad.addColorStop(0, "rgba(255, 255, 255, 1)")
    grad.addColorStop(0.48, "rgba(252, 254, 255, 0.94)")
    grad.addColorStop(0.76, "rgba(105, 132, 165, 0.4)")
    grad.addColorStop(1, "rgba(255, 255, 255, 0)")
    sctx.fillStyle = grad
    sctx.fillRect(0, 0, 18, 18)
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
    const count = isMobile ? 170 : 380

    const makeFlake = (randomY: boolean, forceBokeh = false): Flake => {
      const r = Math.random()
      // 38% crisp fine flakes, 60% tumbling crystalline snowflakes & flecks, ~2% soft bokeh
      const depth = forceBokeh ? 2 : r < 0.38 ? 0 : 1
      const z =
        depth === 0
          ? 0.4 + Math.random() * 0.45
          : depth === 1
            ? 0.85 + Math.random() * 0.7
            : 1.55 + Math.random() * 0.4

      const size =
        depth === 0
          ? 3.8 + Math.random() * 2.8 // clearly visible fine flakes (3.8..6.6px)
          : depth === 1
            ? 7.5 + Math.random() * 9.5 // delicate 6-point crystals & flecks (7.5..17px)
            : isMobile
              ? 34 + Math.random() * 26
              : 48 + Math.random() * 44

      const baseVy =
        depth === 0
          ? 28 + Math.random() * 24
          : depth === 1
            ? 42 + Math.random() * 34
            : 58 + Math.random() * 32

      const alpha =
        depth === 0
          ? 0.72 + Math.random() * 0.28
          : depth === 1
            ? 0.75 + Math.random() * 0.25
            : 0.22 + Math.random() * 0.18

      const spriteIndex =
        depth === 0
          ? 5
          : depth === 1
            ? Math.floor(Math.random() * 4) // mix of 6-point crystals + organic flecks
            : 4

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -size - Math.random() * 60,
        vx: 0,
        vy: baseVy,
        baseVy,
        size,
        alpha,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * (depth === 2 ? 0.3 : 1.3),
        tumblePhase: Math.random() * Math.PI * 2,
        tumbleSpeed: 1.2 + Math.random() * 1.9,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.5 + Math.random() * 0.85,
        swayAmp: depth === 0 ? 12 + Math.random() * 14 : 22 + Math.random() * 22,
        depth,
        z,
        spriteIndex,
      }
    }

    const bokehCount = isMobile ? 3 : 6
    const flakes: Flake[] = [
      ...Array.from({ length: count - bokehCount }, () => makeFlake(true, false)),
      ...Array.from({ length: bokehCount }, () => makeFlake(true, true)),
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
        pointer.vx = Math.max(-65, Math.min(65, dx))
        pointer.vy = Math.max(-45, Math.min(45, dy))
        sweepImpulseX = Math.max(-280, Math.min(280, sweepImpulseX * 0.65 + dx * 6.5))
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
        sweepImpulseX *= Math.pow(0.24, dt)
        pointer.vx *= Math.pow(0.08, dt)
        pointer.vy *= Math.pow(0.08, dt)
      }

      // Strong, fluid mouse wind direction across entire viewport
      const steadyBreeze = pointer.active ? pointer.normX * 145 : 0
      const targetWind = steadyBreeze + sweepImpulseX
      currentWindX += (targetWind - currentWindX) * Math.min(1, dt * 4.8)

      ctx.clearRect(0, 0, width, height)

      const swirlRadius = 210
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
            f.vx += pointer.vx * falloff * 24 * f.z * dt
            f.vy += pointer.vy * falloff * 14 * f.z * dt
          }
        }

        f.vx += (desiredVx - f.vx) * Math.min(1, dt * 3.8)
        f.vy += (f.baseVy - f.vy) * Math.min(1, dt * 2.8)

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
        if (f.depth === 0) {
          ctx.globalAlpha = f.alpha
          ctx.drawImage(sprite, f.x - f.size * 0.5, f.y - f.size * 0.5, f.size, f.size)
        } else if (f.depth === 1) {
          const tumbleScaleX = 0.42 + 0.58 * Math.abs(Math.cos(f.tumblePhase))
          ctx.globalAlpha = f.alpha
          ctx.translate(f.x, f.y)
          ctx.rotate(f.rotation)
          ctx.scale(tumbleScaleX, 1)
          ctx.drawImage(sprite, -f.size * 0.5, -f.size * 0.5, f.size, f.size)
        } else {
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
