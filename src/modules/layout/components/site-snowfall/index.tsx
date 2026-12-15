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

// Pre-render 6 authentic, high-resolution (96x96) real-world ice crystal morphologies
// (stellar dendrite, fernlike dendrite, sectored plate, rimed crystal, slender frost star,
// plus soft crystal bokeh & tiny distant ice glints) for hyper-realistic 60fps snowfall.
function createRealisticSnowSprites(): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = []

  const drawCrystal = (variant: 0 | 1 | 2 | 3 | 4): HTMLCanvasElement => {
    const c = document.createElement("canvas")
    c.width = 96
    c.height = 96
    const ctx = c.getContext("2d")
    if (!ctx) return c

    const cx = 48
    const cy = 48
    const arm = variant === 0 ? 36 : variant === 1 ? 35 : variant === 2 ? 32 : variant === 3 ? 34 : 33

    const renderGeometry = (
      stroke: string,
      fill: string,
      widthScale: number,
      blurPx: number
    ) => {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.strokeStyle = stroke
      ctx.fillStyle = fill
      ctx.lineCap = "round"
      ctx.lineJoin = "round"
      if (blurPx > 0) ctx.filter = `blur(${blurPx}px)`

      // Translucent hexagonal center plate
      const hexR = variant === 2 ? 12 : variant === 3 ? 7.5 : 5.5
      ctx.beginPath()
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3
        const hx = Math.cos(ang) * hexR
        const hy = Math.sin(ang) * hexR
        if (i === 0) ctx.moveTo(hx, hy)
        else ctx.lineTo(hx, hy)
      }
      ctx.closePath()
      if (variant === 2) {
        ctx.globalAlpha = 0.72
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.lineWidth = 1.6 * widthScale
        ctx.stroke()
      } else {
        ctx.fill()
      }

      // 6-fold symmetrical crystal arms
      for (let a = 0; a < 6; a++) {
        ctx.save()
        ctx.rotate((a * Math.PI) / 3)

        const baseW = variant === 3 ? 2.2 : variant === 4 ? 1.45 : 1.75
        ctx.lineWidth = baseW * widthScale

        // Main crystalline spine
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(0, -arm)
        ctx.stroke()

        if (variant === 0) {
          // Stellar Dendrite: classic lacy 6-branch snow crystal
          ctx.lineWidth = 1.35 * widthScale
          ctx.beginPath()
          // Lower branches
          ctx.moveTo(0, -arm * 0.34)
          ctx.lineTo(-arm * 0.28, -arm * 0.56)
          ctx.moveTo(0, -arm * 0.34)
          ctx.lineTo(arm * 0.28, -arm * 0.56)
          // Mid branches
          ctx.moveTo(0, -arm * 0.58)
          ctx.lineTo(-arm * 0.26, -arm * 0.78)
          ctx.moveTo(0, -arm * 0.58)
          ctx.lineTo(arm * 0.26, -arm * 0.78)
          // Tip chevrons
          ctx.moveTo(0, -arm * 0.8)
          ctx.lineTo(-arm * 0.14, -arm * 0.92)
          ctx.moveTo(0, -arm * 0.8)
          ctx.lineTo(arm * 0.14, -arm * 0.92)
          ctx.stroke()

          // Fine tertiary micro-needles
          ctx.lineWidth = 0.95 * widthScale
          ctx.beginPath()
          ctx.moveTo(-arm * 0.15, -arm * 0.46)
          ctx.lineTo(-arm * 0.16, -arm * 0.58)
          ctx.moveTo(arm * 0.15, -arm * 0.46)
          ctx.lineTo(arm * 0.16, -arm * 0.58)
          ctx.moveTo(-arm * 0.14, -arm * 0.69)
          ctx.lineTo(-arm * 0.23, -arm * 0.68)
          ctx.moveTo(arm * 0.14, -arm * 0.69)
          ctx.lineTo(arm * 0.23, -arm * 0.68)
          ctx.stroke()
        } else if (variant === 1) {
          // Fernlike Dendrite: feathery multi-ribbed winter crystal
          ctx.lineWidth = 1.2 * widthScale
          ctx.beginPath()
          const stops = [0.24, 0.4, 0.56, 0.72, 0.85]
          const spans = [0.2, 0.3, 0.27, 0.2, 0.12]
          for (let s = 0; s < stops.length; s++) {
            const y0 = -arm * stops[s]
            const dx = arm * spans[s]
            const y1 = y0 - dx * 0.72
            ctx.moveTo(0, y0)
            ctx.lineTo(-dx, y1)
            ctx.moveTo(0, y0)
            ctx.lineTo(dx, y1)
          }
          ctx.stroke()
        } else if (variant === 2) {
          // Sectored Plate / Star Crystal: diamond faceted tips
          ctx.beginPath()
          ctx.moveTo(0, -arm * 0.38)
          ctx.lineTo(-arm * 0.16, -arm * 0.66)
          ctx.lineTo(0, -arm)
          ctx.lineTo(arm * 0.16, -arm * 0.66)
          ctx.closePath()
          ctx.globalAlpha = 0.62
          ctx.fill()
          ctx.globalAlpha = 1
          ctx.lineWidth = 1.25 * widthScale
          ctx.stroke()

          ctx.beginPath()
          ctx.moveTo(0, -arm * 0.52)
          ctx.lineTo(-arm * 0.26, -arm * 0.68)
          ctx.moveTo(0, -arm * 0.52)
          ctx.lineTo(arm * 0.26, -arm * 0.68)
          ctx.stroke()
        } else if (variant === 3) {
          // Rimed Lapa-Lapa Crystal: 6-branch crystal dusted with soft frost droplets
          ctx.lineWidth = 1.65 * widthScale
          ctx.beginPath()
          ctx.moveTo(0, -arm * 0.42)
          ctx.lineTo(-arm * 0.28, -arm * 0.66)
          ctx.moveTo(0, -arm * 0.42)
          ctx.lineTo(arm * 0.28, -arm * 0.66)
          ctx.moveTo(0, -arm * 0.7)
          ctx.lineTo(-arm * 0.18, -arm * 0.88)
          ctx.moveTo(0, -arm * 0.7)
          ctx.lineTo(arm * 0.18, -arm * 0.88)
          ctx.stroke()

          // Delicate translucent frost rime beads on branch tips
          const beads: Array<[number, number, number]> = [
            [0, -arm * 0.92, 3.0],
            [-arm * 0.26, -arm * 0.65, 2.3],
            [arm * 0.26, -arm * 0.65, 2.3],
            [0, -arm * 0.55, 2.2],
          ]
          for (const [bx, by, br] of beads) {
            ctx.beginPath()
            ctx.arc(bx, by, br * widthScale, 0, Math.PI * 2)
            ctx.fill()
          }
        } else {
          // Slender Frost Star: crisp, airy, delicate crystalline needle star
          ctx.lineWidth = 1.2 * widthScale
          ctx.beginPath()
          ctx.moveTo(0, -arm * 0.48)
          ctx.lineTo(-arm * 0.24, -arm * 0.62)
          ctx.moveTo(0, -arm * 0.48)
          ctx.lineTo(arm * 0.24, -arm * 0.62)
          ctx.moveTo(0, -arm * 0.76)
          ctx.lineTo(-arm * 0.15, -arm * 0.88)
          ctx.moveTo(0, -arm * 0.76)
          ctx.lineTo(arm * 0.15, -arm * 0.88)
          ctx.stroke()
        }

        ctx.restore()
      }
      ctx.restore()
    }

    // Balanced cool-ice contrast shadow so delicate crystals pop cleanly on both light & dark scenes
    renderGeometry("rgba(68, 96, 130, 0.34)", "rgba(68, 96, 130, 0.26)", 2.0, 2.4)
    // Soft luminous frost aura
    renderGeometry("rgba(244, 250, 255, 0.68)", "rgba(244, 250, 255, 0.52)", 1.4, 1.0)
    // Crisp pure white ice crystal body
    renderGeometry("rgba(255, 255, 255, 1)", "rgba(255, 255, 255, 0.96)", 1.0, 0.15)
    return c
  }

  // 0..4: Five authentic high-res ice crystal varieties
  sprites.push(drawCrystal(0))
  sprites.push(drawCrystal(1))
  sprites.push(drawCrystal(2))
  sprites.push(drawCrystal(3))
  sprites.push(drawCrystal(4))

  // 5: Soft out-of-focus foreground crystal bokeh (genuine blurred snow crystal, not a solid circle)
  const bokeh = document.createElement("canvas")
  bokeh.width = 128
  bokeh.height = 128
  const bctx = bokeh.getContext("2d")
  if (bctx) {
    bctx.save()
    bctx.filter = "blur(5px)"
    bctx.globalAlpha = 0.85
    bctx.drawImage(sprites[3], 8, 8, 112, 112)
    bctx.restore()
  }
  sprites.push(bokeh)

  // 6: Distant tiny translucent ice grain glint (soft pinpoint snow powder in background)
  const glint = document.createElement("canvas")
  glint.width = 24
  glint.height = 24
  const gctx = glint.getContext("2d")
  if (gctx) {
    gctx.save()
    gctx.translate(12, 12)
    const grad = gctx.createRadialGradient(0, 0, 0.5, 0, 0, 9)
    grad.addColorStop(0, "rgba(255, 255, 255, 1)")
    grad.addColorStop(0.45, "rgba(248, 252, 255, 0.86)")
    grad.addColorStop(0.76, "rgba(82, 108, 140, 0.34)")
    grad.addColorStop(1, "rgba(255, 255, 255, 0)")
    gctx.fillStyle = grad
    gctx.fillRect(-12, -12, 24, 24)

    // Tiny 6-point crystalline star spark
    gctx.strokeStyle = "rgba(255, 255, 255, 0.96)"
    gctx.lineWidth = 1.05
    gctx.lineCap = "round"
    for (let a = 0; a < 3; a++) {
      gctx.save()
      gctx.rotate((a * Math.PI) / 3)
      gctx.beginPath()
      gctx.moveTo(0, -5.8)
      gctx.lineTo(0, 5.8)
      gctx.stroke()
      gctx.restore()
    }
    gctx.restore()
  }
  sprites.push(glint)

  // 7..8: Soft airy multi-grain snow flurries (tiny clustered frost puffs suspended between crystals)
  const flurryPatterns: Array<Array<[number, number, number]>> = [
    [
      [0, -4, 7.5],
      [6, 2, 6.2],
      [-5.5, 3.5, 6.5],
      [1, 6.5, 5.0],
    ],
    [
      [-3, -5, 6.8],
      [5, -2.5, 5.8],
      [-4, 4, 6.2],
      [4.5, 5, 5.6],
      [0.5, 0.5, 6.8],
    ],
  ]
  for (const puffs of flurryPatterns) {
    const fCanvas = document.createElement("canvas")
    fCanvas.width = 48
    fCanvas.height = 48
    const fctx = fCanvas.getContext("2d")
    if (fctx) {
      // Soft atmospheric shadow under the airy cluster
      fctx.save()
      fctx.translate(24, 24)
      fctx.filter = "blur(2.4px)"
      fctx.fillStyle = "rgba(74, 102, 134, 0.32)"
      for (const [px, py, pr] of puffs) {
        fctx.beginPath()
        fctx.arc(px, py, pr + 1.2, 0, Math.PI * 2)
        fctx.fill()
      }
      fctx.restore()

      // Soft translucent cottony snow-dust puffs
      fctx.save()
      fctx.translate(24, 24)
      fctx.filter = "blur(1.8px)"
      for (const [px, py, pr] of puffs) {
        const pGrad = fctx.createRadialGradient(px, py, 0.5, px, py, pr + 1.5)
        pGrad.addColorStop(0, "rgba(255, 255, 255, 0.98)")
        pGrad.addColorStop(0.6, "rgba(248, 252, 255, 0.8)")
        pGrad.addColorStop(1, "rgba(240, 248, 255, 0)")
        fctx.fillStyle = pGrad
        fctx.beginPath()
        fctx.arc(px, py, pr + 1.5, 0, Math.PI * 2)
        fctx.fill()
      }
      fctx.restore()
    }
    sprites.push(fCanvas)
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
    // Desktop surges to a lush ~1780-flake heavy snowfall right after the first 1-2s;
    // mobile stays airy & proportional (~144 flakes) for narrow screens
    const distantCount = isMobile ? 65 : 700
    const midCount = isMobile ? 55 : 720
    const nearCount = isMobile ? 18 : 300
    const bokehCount = isMobile ? 6 : 60

    const makeFlake = (depth: number, indexRatio: number): Flake => {
      // Desktop starts lively (~45% active) and pours in the remaining 55% rapidly between 0.25s and 2.4s
      const initialRatio = isMobile ? 0.75 : 0.45
      const initial = indexRatio < initialRatio
      const spawnAt = initial
        ? 0
        : (isMobile ? 0.04 : 0.25) + ((indexRatio - initialRatio) / (1 - initialRatio)) * (isMobile ? 1.16 : 2.15)

      const z =
        depth === 0
          ? 0.45 + Math.random() * 0.3
          : depth === 1
            ? 0.8 + Math.random() * 0.4
            : depth === 2
              ? 1.25 + Math.random() * 0.4
              : 1.65 + Math.random() * 0.4

      // Rich multi-scale snow spectrum: fine powder dust -> crisp mid crystals -> dramatic near crystals -> soft bokeh
      // Scale sizes down proportionally on mobile so crystals never crowd product photos
      const isHeroCrystal = depth === 2 && Math.random() < (isMobile ? 0.18 : 0.28)
      const mobileSizeScale = isMobile ? 0.62 : 1
      const baseSize =
        (depth === 0
          ? 2.2 + Math.random() * 3.0 // 2.2..5.2px fine snow powder & micro-glints
          : depth === 1
            ? 5.5 + Math.random() * 8.5 // 5.5..14px varied mid crystals & airy snow flurries
            : depth === 2
              ? isHeroCrystal
                ? 22 + Math.random() * 9 // 22..31px dramatic close-up ice crystals
                : 12 + Math.random() * 10 // 12..22px near crystals & flurries
              : isMobile
                ? 26 + Math.random() * 18
                : 34 + Math.random() * 32) * mobileSizeScale

      // Energetic, crisp winter snowfall speeds that accelerate quickly right after page load
      const baseVy =
        depth === 0
          ? 52 + Math.random() * 32
          : depth === 1
            ? 82 + Math.random() * 44
            : depth === 2
              ? 122 + Math.random() * 56
              : 155 + Math.random() * 60

      const alpha =
        depth === 0
          ? 0.72 + Math.random() * 0.26
          : depth === 1
            ? 0.78 + Math.random() * 0.22
            : depth === 2
              ? 0.76 + Math.random() * 0.24
              : 0.24 + Math.random() * 0.22

      // Realistic winter mix: 5 high-res ice crystals interwoven with soft airy frost flurries & fine snow powder
      const spriteIndex =
        depth === 0
          ? Math.random() < 0.72
            ? 6 // fine crystalline snow powder glint
            : 7 + Math.floor(Math.random() * 2) // tiny distant airy flurry
          : depth === 3
            ? 5 // soft out-of-focus foreground crystal bokeh
            : Math.random() < 0.72
              ? Math.floor(Math.random() * 5) // 5 authentic 6-branch real-world ice crystals
              : 7 + Math.floor(Math.random() * 2) // soft airy multi-grain snow flurries between crystals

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

      // Ultra-fast acceleration over 1.4 seconds so snowfall picks up pace almost immediately
      const lapaProgress = Math.min(1, elapsed / 1.4)
      const lapaSizeBoost = 1 + lapaProgress * (isMobile ? 0.22 : 0.45) // gentler growth on narrow mobile screens
      const speedRampFactor = 0.78 + lapaProgress * 0.57 // visibly accelerates from 0.78x to 1.35x in 1.4s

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
