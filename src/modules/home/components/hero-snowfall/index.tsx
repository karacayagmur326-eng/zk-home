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

      {/* Prominent 3-layer accumulated snowdrift along the bottom edge */}
      <div className={styles.snowBank}>
        <svg
          className={styles.snowBankSvg}
          viewBox="0 0 1440 96"
          preserveAspectRatio="none"
          focusable="false"
        >
          <defs>
            {/* Distant tall icy snow mounds */}
            <linearGradient id={`zkSnowBack-${variant}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#eef6ff" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#d3e3f3" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#c2d6ea" stopOpacity="0.98" />
            </linearGradient>
            {/* Mid layer fluffy snow mounds */}
            <linearGradient id={`zkSnowMid-${variant}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="48%" stopColor="#e5f0fb" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#cfdfef" stopOpacity="1" />
            </linearGradient>
            {/* Foreground bright snow pillow with subtle icy base shadow */}
            <linearGradient id={`zkSnowFront-${variant}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="52%" stopColor="#f5f9ff" stopOpacity="1" />
              <stop offset="86%" stopColor="#e3edf7" stopOpacity="1" />
              <stop offset="100%" stopColor="#d7e4f2" stopOpacity="1" />
            </linearGradient>
          </defs>

          {/* Layer 1: Back tall snowdrift mounds (stronger on corners & right side) */}
          <path
            d="M0,44 C65,20 145,26 225,52 C305,74 390,34 490,46 C590,58 665,24 775,38 C885,52 965,18 1085,34 C1195,48 1275,10 1370,22 C1405,27 1425,34 1440,38 L1440,96 L0,96 Z"
            fill={`url(#zkSnowBack-${variant})`}
          />

          {/* Layer 2: Middle fluffy snow mounds */}
          <path
            d="M0,56 C85,34 175,64 275,54 C375,44 450,66 565,50 C675,35 765,64 880,48 C995,32 1085,60 1200,40 C1295,24 1370,42 1440,32 L1440,96 L0,96 Z"
            fill={`url(#zkSnowMid-${variant})`}
          />
          <path
            d="M0,56 C85,34 175,64 275,54 C375,44 450,66 565,50 C675,35 765,64 880,48 C995,32 1085,60 1200,40 C1295,24 1370,42 1440,32"
            fill="none"
            stroke="rgba(255,255,255,0.9)"
            strokeWidth="2"
          />

          {/* Layer 3: Foreground puffy snowdrifts */}
          <path
            d="M0,66 C60,46 130,68 215,64 C305,60 365,42 465,60 C565,78 655,48 755,62 C860,76 945,42 1055,58 C1160,74 1250,40 1350,54 C1392,60 1420,50 1440,46 L1440,96 L0,96 Z"
            fill={`url(#zkSnowFront-${variant})`}
          />
          {/* Crisp bright snow crest highlight */}
          <path
            d="M0,66 C60,46 130,68 215,64 C305,60 365,42 465,60 C565,78 655,48 755,62 C860,76 945,42 1055,58 C1160,74 1250,40 1350,54 C1392,60 1420,50 1440,46"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.5"
          />
        </svg>
      </div>
    </div>
  )
}
