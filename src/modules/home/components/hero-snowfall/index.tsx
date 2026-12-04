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

      {/* Subtle accumulated snowdrift along the bottom edge of the hero */}
      <div className={styles.snowBank}>
        <svg
          className={styles.snowBankSvg}
          viewBox="0 0 1440 56"
          preserveAspectRatio="none"
          focusable="false"
        >
          <defs>
            <linearGradient id={`zkSnowBack-${variant}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#eef3f8" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id={`zkSnowFront-${variant}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="68%" stopColor="#f8fafc" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#f6f7f8" stopOpacity="1" />
            </linearGradient>
          </defs>
          {/* Soft background drift layer */}
          <path
            d="M0,44 C95,30 185,46 290,34 C410,20 510,42 645,32 C780,22 885,40 1015,28 C1155,15 1280,38 1375,27 C1408,23 1428,28 1440,32 L1440,56 L0,56 Z"
            fill={`url(#zkSnowBack-${variant})`}
          />
          {/* Main foreground accumulated snow */}
          <path
            d="M0,48 C70,38 140,47 225,39 C315,31 390,46 495,38 C605,29 690,44 805,36 C915,28 1005,43 1115,34 C1215,26 1300,42 1380,34 C1408,31 1428,35 1440,38 L1440,56 L0,56 Z"
            fill={`url(#zkSnowFront-${variant})`}
          />
          {/* Subtle top frost highlight */}
          <path
            d="M0,48 C70,38 140,47 225,39 C315,31 390,46 495,38 C605,29 690,44 805,36 C915,28 1005,43 1115,34 C1215,26 1300,42 1380,34 C1408,31 1428,35 1440,38"
            fill="none"
            stroke="rgba(255,255,255,0.95)"
            strokeWidth="1.5"
          />
        </svg>
      </div>
    </div>
  )
}
