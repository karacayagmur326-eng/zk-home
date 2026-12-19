import { indexingEnabled } from "@lib/seo/indexing"
import { getBaseURL } from "@lib/util/env"
import { MetadataRoute } from "next"
import { getThemeSettings } from "@lib/content/theme-settings"
import { sitemapEnabled } from "@lib/seo/sitemap-settings"

export const revalidate = 604800

const BLOCKED_SCRAPER_BOTS = [
  "GPTBot",
  "CCBot",
  "Bytespider",
  "ClaudeBot",
  "anthropic-ai",
  "Amazonbot",
  "Meta-ExternalAgent",
  "FacebookBot",
  "Applebot-Extended",
  "PerplexityBot",
  "Diffbot",
  "Scrapy",
  "AhrefsBot",
  "SemrushBot",
  "MJ12bot",
  "DotBot",
  "BLEXBot",
  "DataForSeoBot",
  "PetalBot",
  "ImagesiftBot",
  "Omgilibot",
]

const DISALLOWED_PATHS = [
  "/admin/",
  "/api/",
  "/sepet",
  "/checkout",
  "/hesabim/",
  "/favorilerim",
  "/siparis/",
  "/son-gezdiklerim",
  "/product-preview/",
  "/catalog-view/",
  "/*?*sort=",
  "/*?*fiyat=",
  "/*?*min=",
  "/*?*max=",
  "/*?*page=",
]

export default async function robots(): Promise<MetadataRoute.Robots> {
  const baseUrl = getBaseURL()
  const settings = await getThemeSettings().catch(() => null)
  const isPreview = process.env.VERCEL_ENV === "preview"
  const isIndexingDisabled = !indexingEnabled(settings) || isPreview

  if (isIndexingDisabled) {
    return {
      // Allow crawlers to observe the application's noindex directives.
      rules: [{ userAgent: "*", allow: "/" }],
      host: baseUrl,
    }
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: DISALLOWED_PATHS,
      },
      ...BLOCKED_SCRAPER_BOTS.map((userAgent) => ({
        userAgent,
        disallow: "/",
      })),
    ],
    sitemap: sitemapEnabled(settings) ? `${baseUrl}/sitemap.xml` : undefined,
    host: baseUrl,
  }
}
