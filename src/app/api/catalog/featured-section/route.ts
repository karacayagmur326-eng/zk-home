import { NextResponse } from "next/server"
import { cachedQuery } from "@lib/admin/db"

const fallbackSection = {
  title: "ÖNE ÇIKAN ÜRÜNLER",
  subtitle: "Atölyeniz için en güçlü seçimler.",
}

export const revalidate = 86400

export async function GET() {
  const [sections, tabs] = await Promise.all([
    cachedQuery<{ title: string; subtitle: string }>(
      "public-featured-section",
      "SELECT title, subtitle FROM featured_section WHERE id = 'main'",
      [],
      86400
    ).catch(() => []),
    cachedQuery<{
      id: string
      label: string
      tag_id: string
      position: number
      is_active: boolean
    }>(
      "public-featured-tabs",
      `SELECT id, label, tag_id, position, is_active
       FROM featured_tabs
       WHERE is_active = TRUE
       ORDER BY position ASC`,
      [],
      86400
    ).catch(() => []),
  ])

  return NextResponse.json(
    { section: sections[0] || fallbackSection, tabs },
    {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      },
    }
  )
}
