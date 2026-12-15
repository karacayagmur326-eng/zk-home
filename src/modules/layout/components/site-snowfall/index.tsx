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
  depth: number // 0: distant crisp specks, 1: mid organic flakes, 2: large Cartier bokeh flakes
  spriteIndex: number
}

type MistPuff = {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  alpha: number
  maxAlpha: number
  life: number
  maxLife: number
}

type BurstFlake = {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  life: number
  maxLife: number
  rotation: number
  rotSpeed: number
  spriteIndex: number
}

// Pre-render Cartier-style organic crystalline flakes, large out-of-focus bokeh flakes,
// and a soft frosted mist sprite once for smooth 60fps performance.
function createSnowAssets() {
  const sprites: HTMLCanvasElement[] = []

  const organicShapes = [
    [
      [0.0, -0.94], [0.44, -0.68], [0.9, -0.22], [0.78, 0.38],
      [0.32, 0.88], [-0.3, 0.9], [-0.8, 0.44], [-0.9, -0.18], [-0.46, -0.76],
    ],
    [
      [0.08, -0.96], [0.6, -0.54], [0.94, 0.06], [0.54, 0.7],
      [-0.08, 0.94], [-0.66, 0.58], [-0.92, -0.06], [-0.5, -0.7],
    ],
    [
      [-0.12, -0.9], [0.48, -0.78], [0.86, -0.14], [0.7, 0.54],
      [0.14, 0.92], [-0.5, 0.74], [-0.88, 0.18], [-0.64, -0.56],
    ],
  ]

  // 0..2: Mid organic crystalline flakes
  for (const pts of organicShapes) {
    const c = document.createElement("canvas")
    c.width = 64
    c.height = 64
    const ctx = c.getContext("2d")
    if (ctx) {
      const cx = 32
      const cy = 32
      const r = 21

      // Soft depth shadow so flakes pop clearly on light marble/white sections too
      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * (r + 2.5)
        const y = cy + py * (r + 2.5)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.fillStyle = "rgba(92, 112, 138, 0.32)"
      ctx.filter = "blur(2.8px)"
      ctx.fill()
      ctx.restore()

      // Luminous crystalline snow core
      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * r
        const y = cy + py * r
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      const grad = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, r + 3)
      grad.addColorStop(0, "rgba(255, 255, 255, 1)")
      grad.addColorStop(0.65, "rgba(253, 251, 254, 0.95)")
      grad.addColorStop(1, "rgba(246, 240, 244, 0.12)")
      ctx.fillStyle = grad
      ctx.filter = "blur(0.9px)"
      ctx.fill()
      ctx.restore()
    }
    sprites.push(c)
  }

  // 3..4: Large dramatic Cartier foreground depth-of-field bokeh flakes (40..105px on screen)
  for (let b = 0; b < 2; b++) {
    const c = document.createElement("canvas")
    c.width = 160
    c.height = 160
    const ctx = c.getContext("2d")
    if (ctx) {
      const cx = 80
      const cy = 80
      const pts = organicShapes[b]
      const r = 52

      // Subtle icy outer shadow ring for visibility on light backgrounds
      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * (r + 3)
        const y = cy + py * (r + 3)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.fillStyle = "rgba(116, 132, 154, 0.18)"
      ctx.filter = "blur(9px)"
      ctx.fill()
      ctx.restore()

      // Soft feathered white bokeh body
      ctx.save()
      ctx.beginPath()
      pts.forEach(([px, py], i) => {
        const x = cx + px * r
        const y = cy + py * r
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      const grad = ctx.createRadialGradient(cx - 6, cy - 6, 6, cx, cy, r + 8)
      grad.addColorStop(0, "rgba(255, 255, 255, 0.96)")
      grad.addColorStop(0.62, "rgba(252, 248, 250, 0.72)")
      grad.addColorStop(1, "rgba(255, 255, 255, 0)")
      ctx.fillStyle = grad
      ctx.filter = "blur(7.5px)"
      ctx.fill()
      ctx.restore()
    }
    sprites.push(c)
  }

  // 5: Crisp pinpoint distant snow speck
  const speck = document.createElement("canvas")
  speck.width = 20
  speck.height = 20
  const sctx = speck.getContext("2d")
  if (sctx) {
    const grad = sctx.createRadialGradient(10, 10, 0.6, 10, 10, 8.5)
    grad.addColorStop(0, "rgba(255, 255, 255, 1)")
    grad.addColorStop(0.45, "rgba(250, 252, 255, 0.92)")
    grad.addColorStop(0.75, "rgba(96, 116, 142, 0.36)")
    grad.addColorStop(1, "rgba(255, 255, 255, 0)")
    sctx.fillStyle = grad
    sctx.fillRect(0, 0, 20, 20)
  }
  sprites.push(speck)

  // Soft frosted mist puff sprite for Cartier-style luminous cursor trail
  const mist = document.createElement("canvas")
  mist.width = 180
  mist.height = 180
  const mctx = mist.getContext("2d")
  if (mctx) {
    const grad = mctx.createRadialGradient(90, 90, 4, 90, 90, 86)
    grad.addColorStop(0, "rgba(255, 255, 255, 0.72)")
    grad.addColorStop(0.35, "rgba(253, 244, 247, 0.42)")
    grad.addColorStop(0.68, "rgba(242, 232, 238, 0.14)")
    grad.addColorStop(1, "rgba(255, 255, 255, 0)")
    mctx.fillStyle = grad
    mctx.fillRect(0, 0, 180, 180)
  }

  return { sprites, mist }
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

    const { sprites, mist } = createSnowAssets()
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
    const count = isMobile ? 120 : 260

    const makeFlake = (randomY: boolean): Flake => {
      const r = Math.random()
      // 46% crisp distant specks, 46% organic mid flakes, 8% dramatic Cartier foreground bokeh flakes
      const depth = r < 0.46 ? 0 : r < 0.92 ? 1 : 2
      const size =
        depth === 0
          ? 2.8 + Math.random() * 2.6
          : depth === 1
            ? 6.5 + Math.random() * 9.5
            : isMobile
              ? 28 + Math.random() * 34
              : 42 + Math.random() * 64
      const baseVy =
        depth === 0
          ? 18 + Math.random() * 18
          : depth === 1
            ? 32 + Math.random() * 28
            : 52 + Math.random() * 38
      const alpha =
        depth === 0
          ? 0.72 + Math.random() * 0.28
          : depth === 1
            ? 0.68 + Math.random() * 0.3
            : 0.34 + Math.random() * 0.32
      const spriteIndex =
        depth === 0 ? 5 : depth === 1 ? Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 2)

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -size - Math.random() * 60,
        vx: 0,
        vy: baseVy,
        baseVy,
        size,
        alpha,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * (depth === 2 ? 0.35 : 0.95),
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.45 + Math.random() * 0.85,
        swayAmp: depth === 0 ? 12 + Math.random() * 14 : 22 + Math.random() * 26,
        depth,
        spriteIndex,
      }
    }

    const flakes: Flake[] = Array.from({ length: count }, () => makeFlake(true))
    const mistPuffs: MistPuff[] = []
    const burstFlakes: BurstFlake[] = []

    // Mouse-driven wind, local swirl & Cartier luminous frosted trail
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
    let lastTrailTime = 0

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now()
      const dx = e.clientX - pointer.prevX
      const dy = e.clientY - pointer.prevY
      const speed = Math.hypot(dx, dy)
      pointer.prevX = pointer.x
      pointer.prevY = pointer.y
      pointer.x = e.clientX
      pointer.y = e.clientY

      if (pointer.active && now - pointer.lastMove < 140) {
        pointer.vx = Math.max(-60, Math.min(60, dx))
        pointer.vy = Math.max(-45, Math.min(45, dy))
        // Strong, graceful wind direction driven by mouse sweep + cursor side
        const normalizedX = (e.clientX / Math.max(width, 1) - 0.5) * 2
        targetWindX = Math.max(-240, Math.min(240, targetWindX * 0.5 + dx * 6.8 + normalizedX * 55))

        // Spawn Cartier-style luminous frosted mist cloud & extra snow sparkles along cursor path
        if (speed > 2.5 && now - lastTrailTime > 22) {
          lastTrailTime = now
          if (mistPuffs.length < 36) {
            mistPuffs.push({
              x: e.clientX + (Math.random() - 0.5) * 18,
              y: e.clientY + (Math.random() - 0.5) * 18,
              vx: pointer.vx * 1.6 + (Math.random() - 0.5) * 16,
              vy: pointer.vy * 1.1 + 10 + Math.random() * 14,
              radius: 54 + Math.min(68, speed * 1.8) + Math.random() * 24,
              alpha: 0,
              maxAlpha: Math.min(0.42, 0.16 + speed * 0.008),
              life: 0,
              maxLife: 0.9 + Math.random() * 0.55,
            })
          }
          // Spawn 1-2 sparkling snow flecks swept off the cursor
          const spawnCount = speed > 14 ? 2 : 1
          for (let s = 0; s < spawnCount && burstFlakes.length < 48; s++) {
            burstFlakes.push({
              x: e.clientX + (Math.random() - 0.5) * 24,
              y: e.clientY + (Math.random() - 0.5) * 24,
              vx: pointer.vx * (2.2 + Math.random() * 2.0) + (Math.random() - 0.5) * 35,
              vy: pointer.vy * 1.4 + 18 + Math.random() * 34,
              size: 4 + Math.random() * 7.5,
              alpha: 0.85,
              life: 0,
              maxLife: 0.95 + Math.random() * 0.7,
              rotation: Math.random() * Math.PI * 2,
              rotSpeed: (Math.random() - 0.5) * 2.4,
              spriteIndex: Math.floor(Math.random() * 3),
            })
          }
        }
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
      if (!paused) lastTime = performance.now()
    }
    document.addEventListener("visibilitychange", onVisibility)

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick)
      if (paused) return

      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000))
      lastTime = now

      const idleMs = now - pointer.lastMove
      if (idleMs > 90) {
        targetWindX *= Math.pow(0.32, dt)
        pointer.vx *= Math.pow(0.08, dt)
        pointer.vy *= Math.pow(0.08, dt)
      }
      globalWindX += (targetWindX - globalWindX) * Math.min(1, dt * 5.2)

      ctx.clearRect(0, 0, width, height)

      // 1. Draw Cartier-style luminous frosted mist trail underneath particles
      for (let i = mistPuffs.length - 1; i >= 0; i--) {
        const m = mistPuffs[i]
        m.life += dt
        if (m.life >= m.maxLife) {
          mistPuffs.splice(i, 1)
          continue
        }
        const t = m.life / m.maxLife
        m.x += m.vx * dt
        m.y += m.vy * dt
        m.vx *= Math.pow(0.18, dt)
        m.vy *= Math.pow(0.45, dt)
        m.radius += 28 * dt
        // Smooth fade-in then diffuse fade-out
        const env = t < 0.18 ? t / 0.18 : 1 - (t - 0.18) / 0.82
        m.alpha = m.maxAlpha * Math.max(0, env)

        ctx.save()
        ctx.globalAlpha = m.alpha
        ctx.drawImage(mist, m.x - m.radius, m.y - m.radius, m.radius * 2, m.radius * 2)
        ctx.restore()
      }

      // 2. Draw ambient multi-depth snowfield reacting to mouse wind + local vortex
      const interactionRadius = 210
      const interactionRadiusSq = interactionRadius * interactionRadius

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.swayPhase += f.swaySpeed * dt
        f.rotation += f.rotSpeed * dt

        const depthFactor = f.depth === 0 ? 0.55 : f.depth === 1 ? 1.05 : 1.65
        const naturalSway = Math.sin(f.swayPhase) * f.swayAmp
        const desiredVx = globalWindX * depthFactor + naturalSway

        if (pointer.active && idleMs < 280) {
          const dx = f.x - pointer.x
          const dy = f.y - pointer.y
          const distSq = dx * dx + dy * dy
          if (distSq < interactionRadiusSq && distSq > 1) {
            const dist = Math.sqrt(distSq)
            const falloff = (1 - dist / interactionRadius) ** 2
            f.vx += pointer.vx * falloff * 24 * depthFactor * dt
            f.vy += pointer.vy * falloff * 14 * depthFactor * dt
          }
        }

        f.vx += (desiredVx - f.vx) * Math.min(1, dt * 3.6)
        f.vy += (f.baseVy - f.vy) * Math.min(1, dt * 2.6)

        f.x += f.vx * dt
        f.y += Math.max(8, f.vy) * dt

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

      // 3. Draw extra cursor-swept sparkling snow flecks
      for (let i = burstFlakes.length - 1; i >= 0; i--) {
        const b = burstFlakes[i]
        b.life += dt
        if (b.life >= b.maxLife) {
          burstFlakes.splice(i, 1)
          continue
        }
        const t = b.life / b.maxLife
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.vx *= Math.pow(0.25, dt)
        b.rotation += b.rotSpeed * dt

        ctx.save()
        ctx.globalAlpha = b.alpha * (1 - t)
        ctx.translate(b.x, b.y)
        ctx.rotate(b.rotation)
        ctx.drawImage(sprites[b.spriteIndex], -b.size * 0.5, -b.size * 0.5, b.size, b.size)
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
