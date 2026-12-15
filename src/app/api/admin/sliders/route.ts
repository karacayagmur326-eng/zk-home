import { ensureSliderSchema, sanitizeSliderTextColors } from "@lib/content/slider-schema"
import { ensureDatabaseFeature } from "@lib/admin/schema-check"
import { NextRequest, NextResponse } from "next/server"
import { getAdminSession } from "@lib/admin/auth"
import { query } from "@lib/admin/db"
import { flushAllSiteCache } from "@lib/cache"
import { isSafePublicImageUrl } from "@lib/security/public-assets"
import { persistInlineImageUrl } from "@lib/storage/persist-inline-image"
import { sliderRevealEnd, sliderTransitions } from "@lib/content/slider-reveal"
import { revalidatePath } from "next/cache"

async function ensureHeroSnowColumn() {
  return ensureDatabaseFeature(
    "hero-snow-effect-v1",
    ["SELECT hero_snow_effect FROM theme_settings LIMIT 0"],
    async () => {
      await query(
        `ALTER TABLE theme_settings ADD COLUMN IF NOT EXISTS hero_snow_effect BOOLEAN DEFAULT FALSE`
      )
    }
  )
}

export async function GET() {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: "Yetkisiz işlem." }, { status: 401 })

  try {
    await Promise.all([ensureSliderSchema(), ensureHeroSnowColumn()])
    const [rows, themeRows] = await Promise.all([
      query<any>(
        `SELECT * FROM slider WHERE deleted_at IS NULL ORDER BY order_index ASC, created_at DESC`
      ),
      query<{ hero_snow_effect?: boolean }>(
        `SELECT hero_snow_effect FROM theme_settings WHERE id = 1 LIMIT 1`
      ).catch(() => []),
    ])
    const sliders = rows.map(({ image_url_light: legacyLightImage, ...slider }) => ({
      ...slider,
      image_url: legacyLightImage || slider.image_url || "",
    }))
    return NextResponse.json({
      sliders,
      hero_snow_effect: Boolean(themeRows[0]?.hero_snow_effect),
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: "Yetkisiz işlem." }, { status: 401 })

  try {
    await ensureHeroSnowColumn()
    const body = await req.json()
    const enabled = Boolean(body?.hero_snow_effect)
    await query(
      `INSERT INTO theme_settings (id, hero_snow_effect)
       VALUES (1, $1)
       ON CONFLICT (id) DO UPDATE SET hero_snow_effect = EXCLUDED.hero_snow_effect`,
      [enabled]
    )
    await flushAllSiteCache()
    revalidatePath("/", "layout")
    return NextResponse.json({ success: true, hero_snow_effect: enabled })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Ayar güncellenemedi." }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: "Yetkisiz işlem." }, { status: 401 })

  try {
    await ensureSliderSchema()
    const body = await req.json()
    const {
      title,
      image_url,
      heading,
      subheading,
      description,
      badge_text,
      badge_color,
      bg_color,
      image_reveal_end,
      image_reveal_enabled,
      image_reveal_settings,
      button_text,
      button_link,
      button_color,
      button2_text,
      button2_link,
      button2_color,
      text_color,
      features,
      right_features,
      top_bar_features,
      top_bar_color,
      is_active,
      order_index,
      product_title,
      product_detail,
      product_url,
      theme,
      text_colors,
    } = body

    const cleanTextColors = sanitizeSliderTextColors(text_colors)

    const persistedImageUrl = await persistInlineImageUrl(
      image_url,
      title || heading || "slider",
    ) as string

    if (persistedImageUrl && !isSafePublicImageUrl(persistedImageUrl)) {
      return NextResponse.json(
        { error: "Görsel önce medya kütüphanesine yüklenmelidir." },
        { status: 400 }
      )
    }

    const id = `slider_${Date.now()}`
    const now = new Date().toISOString()

    const [slider] = await query(
      `INSERT INTO slider (
        id, title, image_url, heading, subheading, description, badge_text, badge_color, 
        bg_color, button_text, button_link, button_color, button2_text, button2_link, 
        button2_color, text_color, features, right_features, top_bar_features, top_bar_color, is_active, order_index, 
        created_at, updated_at, image_reveal_end, image_reveal_enabled, image_reveal_settings,
        product_title, product_detail, product_url, theme, text_colors
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $23, $24, $25, $26::jsonb, $27, $28, $29, $30, $31::jsonb)
      RETURNING *`,
      [
        id,
        title || heading || "İsimsiz Slider",
        persistedImageUrl || "",
        heading || null,
        subheading || null,
        description || null,
        badge_text || null,
        badge_color || null,
        bg_color || null,
        button_text || null,
        button_link || null,
        button_color || null,
        button2_text || null,
        button2_link || null,
        button2_color || null,
        text_color || null,
        features || null,
        right_features || null,
        top_bar_features || null,
        top_bar_color || null,
        is_active ?? true,
        order_index || 0,
        now,
        sliderRevealEnd(image_reveal_end),
        image_reveal_enabled !== false,
        image_reveal_settings == null ? null : JSON.stringify(sliderTransitions(image_reveal_settings, image_reveal_end)),
        product_title || null,
        product_detail || null,
        product_url || null,
        theme || "warm",
        cleanTextColors ? JSON.stringify(cleanTextColors) : null,
      ]
    )

    revalidatePath("/", "layout")
    return NextResponse.json({ slider })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
