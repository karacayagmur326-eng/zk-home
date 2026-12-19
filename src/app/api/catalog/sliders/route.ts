import { NextResponse } from "next/server"
import { listActiveSliders } from "@lib/data/sliders"

export const revalidate = 86400

export async function GET() {
  return NextResponse.json({ sliders: await listActiveSliders() }, {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800" },
  })
}
