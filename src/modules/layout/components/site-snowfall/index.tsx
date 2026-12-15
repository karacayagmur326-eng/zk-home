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
    // Rich, calm, realistic snowfall density across all 4 depth layers
    const distantCount = isMobile ? 150 : 360
    const midCount = isMobile ? 130 : 320
    const nearCount = isMobile ? 45 : 110
    const bokehCount = isMobile ? 12 : 30

    const makeFlake = (depth: number, randomY: boolean): Flake => {
      const z =
        depth === 0
          ? 0.45 + Math.random() * 0.3
          : depth === 1
            ? 0.8 + Math.random() * 0.4
            : depth === 2
              ? 1.25 + Math.random() * 0.4
              : 1.65 + Math.random() * 0.4

      const size =
        depth === 0
          ? 3.0 + Math.random() * 2.2 // 3.0..5.2px
          : depth === 1
            ? 5.6 + Math.random() * 4.8 // 5.6..10.4px
            : depth === 2
              ? 11.2 + Math.random() * 7.2 // 11.2..18.4px
              : isMobile
                ? 22 + Math.random() * 18
                : 26 + Math.random() * 28 // 26..54px soft bokeh

      // Calm, unhurried, realistic winter snowfall speeds
      const baseVy =
        depth === 0
          ? 24 + Math.random() * 18
          : depth === 1
            ? 42 + Math.random() * 26
            : depth === 2
              ? 70 + Math.random() * 35
              : 94 + Math.random() * 40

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
      x: -9999,
      y: -9999,
      prevX: -9999,
      prevY: -9999,
      vx: 0,
      vy: 0,
      prevVx: 0,
      prevVy: 0,
      spin: 0, // localized rotational vortex energy (-1..+1, CW vs CCW)
      active: false,
      lastMove: 0,
    }

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now()
      const dtMove = Math.max(0.008, Math.min(0.08, (now - pointer.lastMove) / 1000))
      if (pointer.active && now - pointer.lastMove < 140) {
        const rawVx = Math.max(-1400, Math.min(1400, (e.clientX - pointer.x) / dtMove))
        const rawVy = Math.max(-1100, Math.min(1100, (e.clientY - pointer.y) / dtMove))
        pointer.prevVx = pointer.vx
        pointer.prevVy = pointer.vy
        pointer.vx = pointer.vx * 0.35 + rawVx * 0.65
        pointer.vy = pointer.vy * 0.35 + rawVy * 0.65

        // Detect circular mouse motion (2D cross product of velocity turning direction)
        const cross = pointer.prevVx * pointer.vy - pointer.prevVy * pointer.vx
        const speedProd = Math.hypot(pointer.prevVx, pointer.prevVy) * Math.hypot(pointer.vx, pointer.vy)
        if (speedProd > 8000) {
          const turn = Math.max(-1, Math.min(1, cross / speedProd))
          pointer.spin = Math.max(-1.6, Math.min(1.6, pointer.spin * 0.72 + turn * 0.95))
        }
      } else {
        pointer.vx = 0
        pointer.vy = 0
      }
      pointer.prevX = pointer.x
      pointer.prevY = pointer.y
      pointer.x = e.clientX
      pointer.y = e.clientY
      pointer.active = true
      pointer.lastMove = now
    }

    const onPointerLeave = () => {
      pointer.active = false
      pointer.vx = 0
      pointer.vy = 0
      pointer.spin = 0
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("pointerleave", onPointerLeave, { passive: true })
    window.addEventListener("resize", resize, { passive: true })

    let rafId = 0
    let lastTime = performance.now()
    let elapsed = 0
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
      elapsed += dt

      const idleMs = now - pointer.lastMove
      if (idleMs > 50) {
        pointer.vx *= Math.pow(0.05, dt)
        pointer.vy *= Math.pow(0.05, dt)
        pointer.spin *= Math.pow(0.16, dt)
      }

      // Calm, gentle natural winter breeze (never globally controlled by mouse)
      const ambientBreeze =
        -8 +
        Math.sin(elapsed * 0.2) * 10 +
        Math.sin(elapsed * 0.52 + 1.4) * 5

      ctx.clearRect(0, 0, width, height)

      // Localized cursor wind & rotational vortex radius
      const windRadius = 230
      const windRadiusSq = windRadius * windRadius
      const pointerSpeed = Math.hypot(pointer.vx, pointer.vy)
      const hasVortex = Math.abs(pointer.spin) > 0.08

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.swayPhase += f.swaySpeed * dt
        f.rotation += f.rotSpeed * dt
        f.tumblePhase += f.tumbleSpeed * dt

        // Calm natural flutter + subtle height air current
        const heightTurbulence = Math.sin(f.y * 0.006 + elapsed * 0.7 + f.swayPhase * 0.35) * 7
        const naturalSway = Math.sin(f.swayPhase) * (f.swayAmp * 0.72) + heightTurbulence
        const desiredVx = ambientBreeze * f.z + naturalSway
        const desiredVy = f.baseVy + Math.cos(f.swayPhase * 0.65) * 4

        // Localized mouse effect: bends snow along cursor path & spins nearby snow into a vortex when circling
        if (pointer.active && (idleMs < 380 || hasVortex)) {
          const dx = f.x - pointer.x
          const dy = f.y - pointer.y
          const distSq = dx * dx + dy * dy
          if (distSq < windRadiusSq && distSq > 1) {
            const dist = Math.sqrt(distSq)
            const norm = 1 - dist / windRadius
            const falloff = norm * norm
            const nx = dx / dist
            const ny = dy / dist
            // Tangential unit vector around cursor center
            const tx = -ny
            const ty = nx

            // 1) Local wind wake following cursor sweep
            if (pointerSpeed > 15) {
              f.vx += pointer.vx * falloff * 0.55 * f.z * dt * 6
              f.vy += pointer.vy * falloff * 0.38 * f.z * dt * 6
            }

            // 2) True rotational vortex when user circles/spins the mouse in an area
            if (hasVortex) {
              const swirlPower = pointer.spin * 620 * falloff * f.z
              f.vx += tx * swirlPower * dt * 2.6
              f.vy += ty * swirlPower * dt * 2.6
              // Slight inward centripetal pull keeps spinning flakes gracefully orbiting the swirl
              const pull = Math.abs(pointer.spin) * 110 * falloff * (1 - norm * 0.6) * f.z
              f.vx -= nx * pull * dt * 2.0
              f.vy -= ny * pull * dt * 2.0
              f.rotation += pointer.spin * falloff * 6.5 * dt
            } else if (pointerSpeed > 25) {
              // Subtle local edge-curl on straight mouse sweeps
              const curlDir = pointer.vx >= 0 ? 1 : -1
              const curlStrength = Math.min(220, pointerSpeed * 0.18) * falloff * f.z
              f.vx += tx * curlDir * curlStrength * dt * 2.0
              f.vy += ty * curlDir * curlStrength * dt * 1.4
            }

            // 3) Gentle parting right under cursor tip
            const partForce = 95 * falloff * norm * f.z
            f.vx += nx * partForce * dt * 2.8
            f.vy += ny * partForce * dt * 1.4
          }
        }

        // Smooth aerodynamic return to calm natural snowfall once mouse moves away
        f.vx += (desiredVx - f.vx) * Math.min(1, dt * 2.2)
        f.vy += (desiredVy - f.vy) * Math.min(1, dt * 2.1)

        f.x += f.vx * dt
        f.y += Math.max(6, f.vy) * dt

        const margin = f.size + 28
        if (f.y > height + margin) {
          f.y = -margin
          f.x = Math.random() * width
        }
        if (f.x > width + margin) f.x = -margin
        else if (f.x < -margin) f.x = width + margin

        const sprite = sprites[f.spriteIndex]
        // Subtle natural glint as crystals turn in ambient light
        const glint = f.depth === 3 ? 1 : 0.86 + 0.14 * Math.sin(f.tumblePhase * 1.3)
        // Slight velocity-driven lean when bent by local wind
        const windTilt = Math.max(-0.45, Math.min(0.45, f.vx * 0.0014))

        ctx.save()
        ctx.globalAlpha = f.alpha * glint
        if (f.depth === 0) {
          ctx.drawImage(sprite, f.x - f.size * 0.5, f.y - f.size * 0.5, f.size, f.size)
        } else if (f.depth === 1 || f.depth === 2) {
          const tumbleScaleX = 0.46 + 0.54 * Math.abs(Math.cos(f.tumblePhase))
          ctx.translate(f.x, f.y)
          ctx.rotate(f.rotation + windTilt)
          ctx.scale(tumbleScaleX, 1)
          ctx.drawImage(sprite, -f.size * 0.5, -f.size * 0.5, f.size, f.size)
        } else {
          ctx.translate(f.x, f.y)
          ctx.rotate(f.rotation + windTilt * 0.5)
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
