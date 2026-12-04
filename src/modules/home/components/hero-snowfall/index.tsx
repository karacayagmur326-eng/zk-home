"use client"

import type { CSSProperties } from "react"
import styles from "./snowfall.module.css"

type Flake = {
  x: number
  size: number
  dur: number
  delay: number
  drift: number
  alpha: number
  blur: number
}

// Deterministic particle field (SSR/hydration safe, zero runtime Math.random)
const TOTAL_FLAKES = 150

const FLAKES: Flake[] = Array.from({ length: TOTAL_FLAKES }, (_, i) => {
  const s1 = ((i * 37 + 13) % 97) / 97
  const s2 = ((i * 53 + 29) % 89) / 89
  const s3 = ((i * 71 + 7) % 83) / 83
  const layer = i % 3 // 0: distant, 1: mid, 2: near
  const size =
    layer === 2
      ? 4.4 + s1 * 2.8
      : layer === 1
        ? 3.0 + s1 * 1.7
        : 1.9 + s1 * 1.1
  const dur =
    layer === 2
      ? 6.2 + s2 * 3.4
      : layer === 1
        ? 8.5 + s2 * 3.8
        : 11.2 + s2 * 4.4
  const alpha =
    layer === 2
      ? 0.88 + s3 * 0.12
      : layer === 1
        ? 0.72 + s3 * 0.22
        : 0.52 + s3 * 0.2
  const blur = layer === 0 ? 0.5 : layer === 2 && i % 5 === 2 ? 0.4 : 0
  const drift = (i % 2 === 0 ? 1 : -1) * (12 + s3 * 22)

  return {
    x: Number(((i / TOTAL_FLAKES) * 100 + (s1 - 0.5) * 1.8).toFixed(2)),
    size: Number(size.toFixed(2)),
    dur: Number(dur.toFixed(2)),
    delay: Number((-(s2 * dur)).toFixed(2)),
    drift: Number(drift.toFixed(1)),
    alpha: Number(alpha.toFixed(2)),
    blur,
  }
})

// Deterministic settled snow grains along the bottom edge (natural powdery drift)
const SETTLED_COUNT = 110

type SettledGrain = {
  x: number
  y: number
  size: number
  alpha: number
  blur: number
}

const SETTLED_GRAINS: SettledGrain[] = Array.from({ length: SETTLED_COUNT }, (_, i) => {
  const s1 = ((i * 41 + 17) % 97) / 97
  const s2 = ((i * 61 + 31) % 89) / 89
  const s3 = ((i * 79 + 11) % 83) / 83
  // Concentrate more densely toward the very bottom edge (y = 0..26px from bottom)
  const y = Number((Math.pow(s2, 1.8) * 26).toFixed(1))
  const size = Number((1.6 + s1 * 3.6 + (y < 7 ? 1.4 : 0)).toFixed(1))
  const alpha = Number((0.45 + (1 - y / 28) * 0.45 + s3 * 0.1).toFixed(2))
  const blur = s3 > 0.65 ? 0.8 : 0

  return {
    x: Number(((i / SETTLED_COUNT) * 100 + (s1 - 0.5) * 1.8).toFixed(2)),
    y,
    size,
    alpha: Math.min(0.98, alpha),
    blur,
  }
})

export default function HeroSnowfall({
  enabled,
  variant = "stage",
}: {
  enabled?: boolean
  variant?: "stage" | "compact"
}) {
  if (!enabled) return null

  // Pick every 2nd item on mobile so flakes & settled grains span 0%..100% evenly
  const items = variant === "compact" ? FLAKES.filter((_, idx) => idx % 2 === 0) : FLAKES
  const grains =
    variant === "compact"
      ? SETTLED_GRAINS.filter((_, idx) => idx % 2 === 0)
      : SETTLED_GRAINS

  return (
    <div
      className={`${styles.layer} ${variant === "compact" ? styles.compact : styles.stage}`}
      aria-hidden="true"
    >
      {items.map((flake, idx) => (
        <span
          key={idx}
          className={styles.flake}
          style={
            {
              "--x": `${flake.x}%`,
              "--size": `${flake.size}px`,
              "--dur": `${flake.dur}s`,
              "--delay": `${flake.delay}s`,
              "--drift": `${flake.drift}px`,
              "--alpha": flake.alpha,
              "--blur": flake.blur ? `${flake.blur}px` : "0px",
            } as CSSProperties
          }
        />
      ))}

      {/* Natural powdery snow accumulation with a few subtle small snow mounds */}
      <div className={styles.snowBank}>
        <div className={styles.snowMist} />
        <div className={styles.snowMounds}>
          <span className={`${styles.mound} ${styles.mound1}`} />
          <span className={`${styles.mound} ${styles.mound2}`} />
          <span className={`${styles.mound} ${styles.mound3}`} />
          <span className={`${styles.mound} ${styles.mound4}`} />
          <span className={`${styles.mound} ${styles.mound5}`} />
        </div>
        <div className={styles.snowGrains}>
          {grains.map((g, idx) => (
            <span
              key={idx}
              className={styles.grain}
              style={
                {
                  "--gx": `${g.x}%`,
                  "--gy": `${g.y}px`,
                  "--gsize": `${g.size}px`,
                  "--galpha": g.alpha,
                  "--gblur": g.blur ? `${g.blur}px` : "0px",
                } as CSSProperties
              }
            />
          ))}
        </div>
      </div>
    </div>
  )
}
