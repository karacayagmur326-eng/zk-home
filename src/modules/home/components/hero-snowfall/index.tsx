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
const TOTAL_FLAKES = 96

const FLAKES: Flake[] = Array.from({ length: TOTAL_FLAKES }, (_, i) => {
  const s1 = ((i * 37 + 13) % 97) / 97
  const s2 = ((i * 53 + 29) % 89) / 89
  const s3 = ((i * 71 + 7) % 83) / 83
  const layer = i % 3 // 0: distant, 1: mid, 2: near
  const size =
    layer === 2
      ? 4.2 + s1 * 2.6
      : layer === 1
        ? 2.8 + s1 * 1.6
        : 1.8 + s1 * 1.0
  const dur =
    layer === 2
      ? 6.8 + s2 * 3.6
      : layer === 1
        ? 9.2 + s2 * 4.2
        : 12.2 + s2 * 4.8
  const alpha =
    layer === 2
      ? 0.86 + s3 * 0.14
      : layer === 1
        ? 0.68 + s3 * 0.22
        : 0.48 + s3 * 0.2
  const blur = layer === 0 ? 0.5 : layer === 2 && i % 5 === 2 ? 0.4 : 0
  const drift = (i % 2 === 0 ? 1 : -1) * (12 + s3 * 22)

  return {
    x: Number(((i / TOTAL_FLAKES) * 100 + (s1 - 0.5) * 2.2).toFixed(2)),
    size: Number(size.toFixed(2)),
    dur: Number(dur.toFixed(2)),
    delay: Number((-(s2 * dur)).toFixed(2)),
    drift: Number(drift.toFixed(1)),
    alpha: Number(alpha.toFixed(2)),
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

  const items = variant === "compact" ? FLAKES.slice(0, 48) : FLAKES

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
    </div>
  )
}
