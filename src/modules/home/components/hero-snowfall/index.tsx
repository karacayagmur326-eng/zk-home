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
const TOTAL_FLAKES = 240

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
        : 2.0 + s1 * 1.1
  const dur =
    layer === 2
      ? 5.6 + s2 * 3.0
      : layer === 1
        ? 7.8 + s2 * 3.4
        : 10.2 + s2 * 3.8
  const alpha =
    layer === 2
      ? 0.9 + s3 * 0.1
      : layer === 1
        ? 0.74 + s3 * 0.22
        : 0.56 + s3 * 0.2
  const blur = layer === 0 ? 0.45 : layer === 2 && i % 5 === 2 ? 0.35 : 0
  const drift = (i % 2 === 0 ? 1 : -1) * (12 + s3 * 22)

  return {
    x: Number(((i / TOTAL_FLAKES) * 100 + (s1 - 0.5) * 1.5).toFixed(2)),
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
  showFlakes = true,
}: {
  enabled?: boolean
  variant?: "stage" | "compact"
  showFlakes?: boolean
}) {
  if (!enabled) return null

  // Pick every 2nd item on mobile so flakes & settled grains span 0%..100% evenly
  const items = showFlakes
    ? (variant === "compact" ? FLAKES.filter((_, idx) => idx % 2 === 0) : FLAKES)
    : []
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

      {/* Natural asymmetric powdery snow mounds with organic fractal-noise edges */}
      <div className={styles.snowBank}>
        <div className={styles.snowMist} />
        <svg
          className={styles.snowMoundsSvg}
          viewBox="0 0 1440 64"
          preserveAspectRatio="none"
          focusable="false"
        >
          <defs>
            {/* Organic rough snow-edge displacement so mounds look naturally wind-swept, never geometric */}
            <filter
              id={`zkSnowTexture-${variant}`}
              x="-2%"
              y="-25%"
              width="104%"
              height="150%"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.035 0.14"
                numOctaves="3"
                seed="11"
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="6.5"
                xChannelSelector="R"
                yChannelSelector="G"
                result="rough"
              />
              <feGaussianBlur in="rough" stdDeviation="0.9" />
            </filter>
            <linearGradient id={`zkSnowMoundBack-${variant}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
              <stop offset="65%" stopColor="#eef2f6" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#f6f7f8" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id={`zkSnowMoundFront-${variant}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="55%" stopColor="#f7f9fb" stopOpacity="0.99" />
              <stop offset="100%" stopColor="#f6f7f8" stopOpacity="1" />
            </linearGradient>
          </defs>

          <g filter={`url(#zkSnowTexture-${variant})`}>
            {/* Subtle back ridges for natural depth */}
            <path
              d="M-10,64 L-10,44 C22,38 44,24 68,26 C95,28 118,46 162,54 C215,62 280,58 328,44 C362,34 390,32 426,42 C464,52 505,58 575,58 C640,58 688,52 738,40 C782,30 822,36 864,48 C912,60 970,58 1030,54 C1082,50 1126,34 1168,30 C1204,27 1234,46 1276,54 C1325,62 1368,42 1408,24 C1424,17 1438,22 1450,28 L1450,64 Z"
              fill={`url(#zkSnowMoundBack-${variant})`}
            />

            {/* Main asymmetric wind-swept snow piles (matching natural uneven spacing) */}
            <path
              d="M-10,64 L-10,50 C14,44 36,22 54,28 C76,35 94,45 124,54 C162,64 260,60 318,52 C352,47 374,35 398,38 C428,42 454,54 495,58 C570,64 676,58 746,50 C788,45 814,34 848,40 C882,46 912,56 968,60 C1038,64 1094,54 1140,42 C1172,33 1192,26 1212,34 C1232,42 1252,54 1296,58 C1346,62 1384,48 1414,28 C1428,19 1438,24 1450,30 L1450,64 Z"
              fill={`url(#zkSnowMoundFront-${variant})`}
            />
          </g>
        </svg>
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
