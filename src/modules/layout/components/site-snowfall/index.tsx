"use client"

import { useEffect, useRef } from "react"

type Flake = {
  x: number
  y: number
  vx: number
  vy: number
  baseVy: number
  baseSize: number
  alpha: number
  rotation: number
  rotSpeed: number
  tumblePhase: number
  tumbleSpeed: number
  swayPhase: number
  swaySpeed: number
  swayAmp: number
  depth: number // 0: distant, 1: mid crystal/flake, 2: near fluffy lapa-lapa crystal, 3: soft bokeh
  z: number
  spriteIndex: number
  spawnAt: number // seconds after page load when this flake joins the snowfall (progressive intensification)
  active: boolean
}

// Pre-render realistic dendritic 6-point ice crystals, fluffy lapa-lapa snow clusters,
// organic flecks, and soft bokeh once for smooth 60fps rendering.
function createRealisticSnowSprites(): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = []

  // Helper to draw crisp dendritic 6-branch ice crystals with subtle cool contrast halo
  const drawDendriticCrystal = (
    variant: 0 | 1 | 2
  ): HTMLCanvasElement => {
    const c = document.createElement("canvas")
    c.width = 64
    c.height = 64
    const ctx = c.getContext("2d")
    if (!ctx) return c

    const cx = 32
    const cy = 32
    const arm = variant === 0 ? 23 : variant === 1 ? 21 : 20

    const renderPass = (stroke: string, fill: string, widthScale: number, blurPx: number) => {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.strokeStyle = stroke
      ctx.fillStyle = fill
      ctx.lineCap = "round"
      ctx.lineJoin = "round"
      if (blurPx > 0) ctx.filter = `blur(${blurPx}px)`

      // Delicate central hexagon plate
      ctx.beginPath()
      const hexR = variant === 2 ? 6.2 : 4.2
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3
        const hx = Math.cos(ang) * hexR
        const hy = Math.sin(ang) * hexR
        if (i === 0) ctx.moveTo(hx, hy)
        else ctx.lineTo(hx, hy)
      }
      ctx.closePath()
      ctx.fill()

      for (let a = 0; a < 6; a++) {
        ctx.save()
        ctx.rotate((a * Math.PI) / 3)
        ctx.lineWidth = (variant === 2 ? 2.4 : 1.75) * widthScale

        // Main branch
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(0, -arm)

        // Inner side branches
        ctx.moveTo(0, -arm * 0.42)
        ctx.lineTo(-arm * 0.3, -arm * 0.64)
        ctx.moveTo(0, -arm * 0.42)
        ctx.lineTo(arm * 0.3, -arm * 0.64)

        // Outer side branches
        ctx.moveTo(0, -arm * 0.72)
        ctx.lineTo(-arm * 0.22, -arm * 0.9)
        ctx.moveTo(0, -arm * 0.72)
        ctx.lineTo(arm * 0.22, -arm * 0.9)

        // Extra lacy micro-twigs on variant 0
        if (variant === 0) {
          ctx.moveTo(-arm * 0.16, -arm * 0.54)
          ctx.lineTo(-arm * 0.28, -arm * 0.5)
          ctx.moveTo(arm * 0.16, -arm * 0.54)
          ctx.lineTo(arm * 0.28, -arm * 0.5)
        }
        ctx.stroke()

        // Fluffy snow-puff tips on variant 2 (lapa-lapa cluster crystal)
        if (variant === 2) {
          ctx.beginPath()
          ctx.arc(0, -arm * 0.88, 2.3 * widthScale, 0, Math.PI * 2)
          ctx.fill()
        }

        ctx.restore()
      }
      ctx.restore()
    }

    // Soft cool-blue rim so crystals stay vivid over cream/white backgrounds
    renderPass("rgba(84, 114, 148, 0.44)", "rgba(84, 114, 148, 0.36)", 1.9, 2.0)
    // Pure crystalline white body
    renderPass("rgba(255, 255, 255, 0.98)", "rgba(255, 255, 255, 0.95)", 1.0, 0.25)
    return c
  }

  // 0, 1, 2: Three distinct realistic 6-branch crystalline snowflake sprites
  sprites.push(drawDendriticCrystal(0))
  sprites.push(drawDendriticCrystal(1))
  sprites.push(drawDendriticCrystal(2))

  // 3..7: Five truly irregular, asymmetrical, concave-notched snow-tuft clumps (non-round!)
  // Modeled after real clumped snow flecks with ragged indentations and uneven proportions
  const irregularClumps: Array<{
    pts: Array<[number, number]>
    subLobes: Array<[number, number, number]> // [ox, oy, radius]
  }> = [
    // Clump 0: Diagonal torn wedge with deep notch
    {
      pts: [
        [-0.18, -0.96], [0.42, -0.68], [0.88, -0.34], [0.54, 0.08],
        [0.92, 0.46], [0.22, 0.88], [-0.28, 0.56], [-0.82, 0.62],
        [-0.96, 0.04], [-0.52, -0.22], [-0.74, -0.72],
      ],
      subLobes: [[0.45, -0.25, 0.28], [-0.42, 0.3, 0.24]],
    },
    // Clump 1: Elongated slanted snow tuft
    {
      pts: [
        [-0.45, -0.92], [0.16, -0.58], [0.76, -0.74], [0.98, -0.14],
        [0.62, 0.28], [0.72, 0.76], [0.06, 0.62], [-0.54, 0.92],
        [-0.86, 0.34], [-0.48, -0.06], [-0.9, -0.48],
      ],
      subLobes: [[0.52, 0.42, 0.22], [-0.36, -0.45, 0.25]],
    },
    // Clump 2: Three-lobed cottony snow aggregate
    {
      pts: [
        [0.08, -0.98], [0.52, -0.44], [0.96, -0.26], [0.78, 0.36],
        [0.36, 0.44], [0.24, 0.94], [-0.34, 0.82], [-0.46, 0.32],
        [-0.94, 0.24], [-0.82, -0.38], [-0.32, -0.48],
      ],
      subLobes: [[0.04, -0.52, 0.24], [-0.54, -0.04, 0.22], [0.48, 0.04, 0.24]],
    },
    // Clump 3: Jagged crescent / kidney flake
    {
      pts: [
        [-0.28, -0.9], [0.36, -0.84], [0.84, -0.42], [0.74, 0.24],
        [0.92, 0.66], [0.3, 0.92], [-0.12, 0.54], [-0.66, 0.72],
        [-0.94, 0.16], [-0.54, -0.18], [-0.68, -0.64],
      ],
      subLobes: [[0.44, -0.32, 0.24], [0.38, 0.48, 0.2]],
    },
    // Clump 4: Narrow ragged shard / blown snow fleck
    {
      pts: [
        [0.24, -0.98], [0.76, -0.52], [0.58, 0.02], [0.86, 0.56],
        [0.26, 0.94], [-0.22, 0.66], [-0.68, 0.8], [-0.74, 0.18],
        [-0.44, -0.18], [-0.78, -0.62], [-0.18, -0.56],
      ],
      subLobes: [[0.18, -0.34, 0.24], [-0.28, 0.36, 0.22]],
    },
  ]

  const traceJaggedPath = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    pts: Array<[number, number]>,
    radius: number
  ) => {
    ctx.beginPath()
    pts.forEach(([px, py], i) => {
      const x = cx + px * radius
      const y = cy + py * radius
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.closePath()
  }

  for (const clump of irregularClumps) {
    const c = document.createElement("canvas")
    c.width = 56
    c.height = 56
    const ctx = c.getContext("2d")
    if (ctx) {
      const cx = 28
      const cy = 28
      const r = 18.5

      // Cool-blue contour rim following the exact jagged silhouette for light backgrounds
      ctx.save()
      traceJaggedPath(ctx, cx, cy, clump.pts, r + 1.6)
      ctx.fillStyle = "rgba(86, 114, 148, 0.42)"
      ctx.filter = "blur(1.8px)"
      ctx.fill()
      ctx.restore()

      // Crisp irregular snow tuft body with minimal blur so notches & jagged edges stay visible
      ctx.save()
      traceJaggedPath(ctx, cx, cy, clump.pts, r)
      const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r)
      grad.addColorStop(0, "rgba(255, 255, 255, 1)")
      grad.addColorStop(0.65, "rgba(251, 254, 255, 0.96)")
      grad.addColorStop(1, "rgba(235, 244, 252, 0.88)")
      ctx.fillStyle = grad
      ctx.filter = "blur(0.65px)"
      ctx.fill()

      // Subtle overlapping inner snow sub-clumps for organic cottony texture
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)"
      for (const [ox, oy, sr] of clump.subLobes) {
        ctx.beginPath()
        ctx.arc(cx + ox * r, cy + oy * r, sr * r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
    sprites.push(c)
  }

  // 8..9: Two irregular foreground depth-of-field bokeh snow clumps (non-circular!)
  for (const clumpIdx of [0, 2]) {
    const bokeh = document.createElement("canvas")
    bokeh.width = 128
    bokeh.height = 128
    const bctx = bokeh.getContext("2d")
    if (bctx) {
      const cx = 64
      const cy = 64
      const pts = irregularClumps[clumpIdx].pts
      const r = 39
      bctx.save()
      traceJaggedPath(bctx, cx, cy, pts, r + 2)
      bctx.fillStyle = "rgba(92, 120, 152, 0.24)"
      bctx.filter = "blur(5px)"
      bctx.fill()
      bctx.restore()

      bctx.save()
      traceJaggedPath(bctx, cx, cy, pts, r)
      const grad = bctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r)
      grad.addColorStop(0, "rgba(255, 255, 255, 0.92)")
      grad.addColorStop(0.6, "rgba(248, 252, 255, 0.72)")
      grad.addColorStop(1, "rgba(238, 246, 255, 0.42)")
      bctx.fillStyle = grad
      bctx.filter = "blur(4.2px)"
      bctx.fill()
      bctx.restore()
    }
    sprites.push(bokeh)
  }

  // 10..11: Two irregular distant snow flecks (jagged micro-clumps instead of round dots)
  const distantShapes: Array<Array<[number, number]>> = [
    [[-0.2, -0.95], [0.75, -0.45], [0.92, 0.32], [0.15, 0.88], [-0.82, 0.48], [-0.68, -0.35]],
    [[0.12, -0.96], [0.86, -0.2], [0.46, 0.84], [-0.38, 0.92], [-0.94, 0.14], [-0.52, -0.68]],
  ]
  for (const pts of distantShapes) {
    const speck = document.createElement("canvas")
    speck.width = 24
    speck.height = 24
    const sctx = speck.getContext("2d")
    if (sctx) {
      sctx.save()
      traceJaggedPath(sctx, 12, 12, pts, 8.2)
      sctx.fillStyle = "rgba(86, 114, 148, 0.44)"
      sctx.filter = "blur(1.1px)"
      sctx.fill()
      sctx.restore()

      sctx.save()
      traceJaggedPath(sctx, 12, 12, pts, 7.0)
      sctx.fillStyle = "rgba(255, 255, 255, 0.98)"
      sctx.filter = "blur(0.35px)"
      sctx.fill()
      sctx.restore()
    }
    sprites.push(speck)
  }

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
    // Starts fresh (~48% active at t=0), then rapidly intensifies & speeds up within ~6s
    const distantCount = isMobile ? 160 : 400
    const midCount = isMobile ? 150 : 370
    const nearCount = isMobile ? 55 : 145
    const bokehCount = isMobile ? 15 : 35

    const makeFlake = (depth: number, indexRatio: number): Flake => {
      // First 48% are falling right away; remaining 52% pour in quickly between 0.15s and 5.5s
      const initial = indexRatio < 0.48
      const spawnAt = initial ? 0 : 0.15 + ((indexRatio - 0.48) / 0.52) * 5.35

      const z =
        depth === 0
          ? 0.45 + Math.random() * 0.3
          : depth === 1
            ? 0.8 + Math.random() * 0.4
            : depth === 2
              ? 1.25 + Math.random() * 0.4
              : 1.65 + Math.random() * 0.4

      const baseSize =
        depth === 0
          ? 2.8 + Math.random() * 2.2 // 2.8..5.0px
          : depth === 1
            ? 6.5 + Math.random() * 6.5 // 6.5..13px
            : depth === 2
              ? 12.5 + Math.random() * 9.5 // 12.5..22px
              : isMobile
                ? 24 + Math.random() * 18
                : 28 + Math.random() * 28 // 28..56px bokeh

      // Brisk, natural winter snowfall speeds that pick up quickly after page load
      const baseVy =
        depth === 0
          ? 38 + Math.random() * 24
          : depth === 1
            ? 60 + Math.random() * 34
            : depth === 2
              ? 92 + Math.random() * 44
              : 118 + Math.random() * 48

      const alpha =
        depth === 0
          ? 0.72 + Math.random() * 0.26
          : depth === 1
            ? 0.78 + Math.random() * 0.22
            : depth === 2
              ? 0.76 + Math.random() * 0.24
              : 0.24 + Math.random() * 0.22

      // Natural balance: 5 irregular non-round snow-tuft clumps + 3 detailed 6-branch crystals
      const spriteIndex =
        depth === 0
          ? 10 + Math.floor(Math.random() * 2) // 2 irregular distant snow flecks
          : depth === 3
            ? 8 + Math.floor(Math.random() * 2) // 2 irregular bokeh clumps
            : Math.random() < 0.35
              ? Math.floor(Math.random() * 3) // detailed 6-branch ice crystal
              : 3 + Math.floor(Math.random() * 5) // 5 asymmetrical jagged snow tufts

      return {
        x: Math.random() * width,
        y: initial ? Math.random() * height : -baseSize - Math.random() * 40,
        vx: 0,
        vy: baseVy,
        baseVy,
        baseSize,
        alpha,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * (depth === 3 ? 0.35 : 1.15),
        tumblePhase: Math.random() * Math.PI * 2,
        tumbleSpeed: 1.0 + Math.random() * 1.6,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.5 + Math.random() * 0.85,
        swayAmp: depth === 0 ? 10 + Math.random() * 12 : 18 + Math.random() * 22,
        depth,
        z,
        spriteIndex,
        spawnAt,
        active: initial,
      }
    }

    const flakes: Flake[] = [
      ...Array.from({ length: distantCount }, (_, i) => makeFlake(0, i / distantCount)),
      ...Array.from({ length: midCount }, (_, i) => makeFlake(1, i / midCount)),
      ...Array.from({ length: nearCount }, (_, i) => makeFlake(2, i / nearCount)),
      ...Array.from({ length: bokehCount }, (_, i) => makeFlake(3, i / bokehCount)),
    ]

    const pointer = {
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      prevVx: 0,
      prevVy: 0,
      active: false,
      lastMove: 0,
    }

    // Persistent localized vortex state: sits at the center of the user's circular mouse motion
    // so fast circling genuinely whips nearby snow into a spinning miniature snow tornado!
    const vortex = {
      x: -9999,
      y: -9999,
      energy: 0, // signed angular intensity (-3.5..+3.5, CW vs CCW)
    }

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now()
      const dtMove = Math.max(0.006, Math.min(0.075, (now - pointer.lastMove) / 1000))
      if (pointer.active && now - pointer.lastMove < 160) {
        const rawVx = Math.max(-3400, Math.min(3400, (e.clientX - pointer.x) / dtMove))
        const rawVy = Math.max(-3000, Math.min(3000, (e.clientY - pointer.y) / dtMove))
        pointer.prevVx = pointer.vx
        pointer.prevVy = pointer.vy
        pointer.vx = pointer.vx * 0.22 + rawVx * 0.78
        pointer.vy = pointer.vy * 0.22 + rawVy * 0.78

        // Track circular mouse motion via 2D cross product of consecutive velocity vectors
        const cross = pointer.prevVx * pointer.vy - pointer.prevVy * pointer.vx
        const prevSpd = Math.hypot(pointer.prevVx, pointer.prevVy)
        const currSpd = Math.hypot(pointer.vx, pointer.vy)
        const speedProd = prevSpd * currSpd
        if (speedProd > 4500 && currSpd > 140) {
          const turn = Math.max(-1, Math.min(1, cross / speedProd))
          if (Math.abs(turn) > 0.08) {
            const intensity = Math.min(2.8, currSpd / 420)
            // Anchor vortex center smoothly toward the middle of the drawn circle
            if (Math.abs(vortex.energy) < 0.25) {
              vortex.x = e.clientX
              vortex.y = e.clientY
            } else {
              vortex.x += (e.clientX - vortex.x) * 0.16
              vortex.y += (e.clientY - vortex.y) * 0.16
            }
            vortex.energy = Math.max(
              -3.6,
              Math.min(3.6, vortex.energy * 0.86 + turn * intensity * 0.85)
            )
          }
        }
      } else {
        pointer.vx = 0
        pointer.vy = 0
      }
      pointer.x = e.clientX
      pointer.y = e.clientY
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
      if (idleMs > 45) {
        pointer.vx *= Math.pow(0.03, dt)
        pointer.vy *= Math.pow(0.03, dt)
        // Vortex lingers & spins gracefully for ~1.8s after circling stops
        vortex.energy *= Math.pow(0.32, dt)
        if (Math.abs(vortex.energy) < 0.04) vortex.energy = 0
      }

      // Fast "lapa lapa" ramp-up over 6 seconds:
      // starts fresh, then flake count, size, AND fall pace rapidly build up
      const lapaProgress = Math.min(1, elapsed / 6)
      const lapaSizeBoost = 1 + lapaProgress * 0.45 // up to +45% fluffier flakes
      const speedRampFactor = 0.85 + lapaProgress * 0.4 // accelerates quickly from 0.85x to 1.25x

      // Calm natural winter breeze waves (independent of mouse)
      const ambientBreeze =
        -8 +
        Math.sin(elapsed * 0.2) * 10 +
        Math.sin(elapsed * 0.52 + 1.4) * 5

      ctx.clearRect(0, 0, width, height)

      // Dynamic localized wind radius & nonlinear blast force for straight mouse flicks
      const pointerSpeed = Math.hypot(pointer.vx, pointer.vy)
      const speedNorm = Math.min(3.0, pointerSpeed / 460)
      const forceBoost = Math.pow(Math.max(0.25, speedNorm), 1.55)
      const windRadius = 210 + Math.min(140, pointerSpeed * 0.065)
      const windRadiusSq = windRadius * windRadius

      const vortexStrength = Math.abs(vortex.energy)
      const hasVortex = vortexStrength > 0.12
      const vortexRadius = 250 + Math.min(110, vortexStrength * 36)
      const vortexRadiusSq = vortexRadius * vortexRadius

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        if (!f.active) {
          if (elapsed < f.spawnAt) continue
          f.active = true
          f.x = Math.random() * width
          f.y = -f.baseSize * 1.5 - Math.random() * 30
        }
        f.swayPhase += f.swaySpeed * dt
        f.rotation += f.rotSpeed * dt
        f.tumblePhase += f.tumbleSpeed * dt

        const layerLapa = f.depth === 0 ? 1 + lapaProgress * 0.18 : lapaSizeBoost
        const currentSize = f.baseSize * layerLapa

        const heightTurbulence = Math.sin(f.y * 0.006 + elapsed * 0.7 + f.swayPhase * 0.35) * 7
        const naturalSway = Math.sin(f.swayPhase) * (f.swayAmp * (0.72 + lapaProgress * 0.28)) + heightTurbulence
        const desiredVx = ambientBreeze * f.z + naturalSway
        const desiredVy = (f.baseVy * speedRampFactor) + Math.cos(f.swayPhase * 0.65) * 4

        let inVortex = false

        // 1) Localized straight/curved mouse wind blast right where the cursor moves
        if (pointer.active && idleMs < 320 && pointerSpeed > 20) {
          const dx = f.x - pointer.x
          const dy = f.y - pointer.y
          const distSq = dx * dx + dy * dy
          if (distSq < windRadiusSq && distSq > 1) {
            const dist = Math.sqrt(distSq)
            const norm = 1 - dist / windRadius
            const falloff = norm * norm
            const nx = dx / dist
            const ny = dy / dist

            // Sharp directional wind push matching mouse flick intensity
            const wakeMult = (0.75 + forceBoost * 0.95) * falloff * f.z * dt * 8.5
            f.vx += pointer.vx * wakeMult
            f.vy += pointer.vy * wakeMult * 0.82

            // Parting wave right at the moving cursor tip
            const partForce = (120 + forceBoost * 240) * falloff * norm * f.z
            f.vx += nx * partForce * dt * 3.6
            f.vy += ny * partForce * dt * 2.2
            f.rotation += (pointer.vx >= 0 ? 1 : -1) * forceBoost * falloff * 7.5 * dt
          }
        }

        // 2) True localized snow vortex (mini tornado) centered where the user spins the mouse!
        if (hasVortex) {
          const vdx = f.x - vortex.x
          const vdy = f.y - vortex.y
          const vDistSq = vdx * vdx + vdy * vdy
          if (vDistSq < vortexRadiusSq && vDistSq > 1) {
            inVortex = true
            const dist = Math.sqrt(vDistSq)
            const norm = 1 - dist / vortexRadius
            // Peak tangential speed in a ring around the vortex eye, tapering smoothly at outer edge
            const ringProfile = Math.sin(Math.min(1, norm * 1.15) * Math.PI * 0.85) * norm
            const nx = vdx / dist
            const ny = vdy / dist
            const tx = -ny // tangential swirl vector
            const ty = nx

            // Strong orbital swirl in the exact direction the user spun the mouse
            const swirlAccel = vortex.energy * 1450 * ringProfile * (0.75 + f.z * 0.45)
            f.vx += tx * swirlAccel * dt * 3.8
            f.vy += ty * swirlAccel * dt * 3.8

            // Centripetal suction pulls nearby flakes into spiral orbit, while a small 34px eye prevents clumping
            if (dist > 34) {
              const suction = vortexStrength * 520 * norm * (1 - norm * 0.45)
              f.vx -= nx * suction * dt * 2.4
              f.vy -= ny * suction * dt * 2.4
            } else {
              const eyePush = vortexStrength * 340 * (1 - dist / 34)
              f.vx += nx * eyePush * dt * 3.0
              f.vy += ny * eyePush * dt * 3.0
            }

            // Rapid crystal tumbling inside the vortex
            f.rotation += vortex.energy * norm * 12 * dt
          }
        }

        // Clamp peak velocity so flakes stay crisp and fluid even during violent flicks
        const maxSpd = 1250
        const currSpd = Math.hypot(f.vx, f.vy)
        if (currSpd > maxSpd) {
          const s = maxSpd / currSpd
          f.vx *= s
          f.vy *= s
        }

        // Inside an active vortex, keep low damping so the swirling tornado stays vivid & unmistakable;
        // outside, relax smoothly back to calm natural snowfall
        const relaxX = inVortex ? 0.55 : 1.7
        const relaxY = inVortex ? 0.45 : 1.8
        f.vx += (desiredVx - f.vx) * Math.min(1, dt * relaxX)
        f.vy += (desiredVy - f.vy) * Math.min(1, dt * relaxY)

        f.x += f.vx * dt
        // Allow flakes inside vortex/upward flicks to actually lift upward!
        f.y += (inVortex || idleMs < 350 ? f.vy : Math.max(5, f.vy)) * dt

        const margin = currentSize + 30
        if (f.y > height + margin) {
          f.y = -margin
          f.x = Math.random() * width
        }
        if (f.x > width + margin) f.x = -margin
        else if (f.x < -margin) f.x = width + margin

        const sprite = sprites[f.spriteIndex]
        const glint = f.depth === 3 ? 1 : 0.86 + 0.14 * Math.sin(f.tumblePhase * 1.3)
        const windTilt = Math.max(-0.55, Math.min(0.55, f.vx * 0.0014))

        ctx.save()
        ctx.globalAlpha = f.alpha * glint
        if (f.depth === 0) {
          ctx.translate(f.x, f.y)
          ctx.rotate(f.rotation)
          ctx.drawImage(sprite, -currentSize * 0.5, -currentSize * 0.5, currentSize, currentSize)
        } else if (f.depth === 1 || f.depth === 2) {
          const tumbleScaleX = 0.5 + 0.5 * Math.abs(Math.cos(f.tumblePhase))
          ctx.translate(f.x, f.y)
          ctx.rotate(f.rotation + windTilt)
          ctx.scale(tumbleScaleX, 1)
          ctx.drawImage(sprite, -currentSize * 0.5, -currentSize * 0.5, currentSize, currentSize)
        } else {
          ctx.translate(f.x, f.y)
          ctx.rotate(f.rotation + windTilt * 0.5)
          ctx.drawImage(sprite, -currentSize * 0.5, -currentSize * 0.5, currentSize, currentSize)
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
