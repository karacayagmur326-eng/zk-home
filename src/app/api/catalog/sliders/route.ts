import { NextResponse } from "next/server"
import { listActiveSliders } from "@lib/data/sliders"

export const revalidate = 3600

export async function GET() {
  return NextResponse.json({ sliders: await listActiveSliders() }, {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" },
  })
}
