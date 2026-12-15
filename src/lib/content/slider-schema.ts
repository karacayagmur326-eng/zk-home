import { ensureDatabaseFeature } from "@lib/admin/schema-check"
import { query } from "@lib/admin/db"

export type SliderTextColors = {
  badge?: string
  line1?: string
  line2?: string
  line3?: string
  subheading?: string
  product_title?: string
  product_detail?: string
}

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

export function sanitizeSliderTextColors(input: unknown): SliderTextColors | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null
  const raw = input as Record<string, unknown>
  const keys: Array<keyof SliderTextColors> = [
    "badge",
    "line1",
    "line2",
    "line3",
    "subheading",
    "product_title",
    "product_detail",
  ]
  const clean: SliderTextColors = {}
  let hasAny = false
  for (const key of keys) {
    const val = typeof raw[key] === "string" ? raw[key].trim() : ""
    if (val && HEX_COLOR_RE.test(val)) {
      clean[key] = val
      hasAny = true
    }
  }
  return hasAny ? clean : null
}

export function ensureSliderSchema() {
  return ensureDatabaseFeature("slider-presentation-v2", [
    "SELECT image_reveal_end,image_reveal_enabled,image_reveal_settings,product_title,product_detail,product_url,theme,text_colors FROM slider LIMIT 0",
  ], async () => {
    await query(`ALTER TABLE slider
      ADD COLUMN IF NOT EXISTS image_reveal_end INTEGER DEFAULT 65,
      ADD COLUMN IF NOT EXISTS image_reveal_enabled BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS image_reveal_settings JSONB,
      ADD COLUMN IF NOT EXISTS product_title TEXT,
      ADD COLUMN IF NOT EXISTS product_detail TEXT,
      ADD COLUMN IF NOT EXISTS product_url TEXT,
      ADD COLUMN IF NOT EXISTS theme TEXT DEFAULT 'warm',
      ADD COLUMN IF NOT EXISTS text_colors JSONB`)
  })
}
