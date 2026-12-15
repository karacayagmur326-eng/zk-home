import { getSiteSeoMetadata } from "@lib/seo/templates"
import { CategoryStrip } from "@modules/home/components/desktop-home-components"
import { getRegion } from "@lib/data/regions"
import { listCategories } from "@lib/data/categories"
import { listProducts } from "@lib/data/products"
import { listActiveSliders } from "@lib/data/sliders"

import { isStoreReady } from "@lib/security/store-readiness"
import { getMobileSettings } from "@lib/content/mobile-settings"
import MobileHomeExperience from "@modules/home/components/mobile-home-experience"
import { compactProductsForCards } from "@lib/util/product-card"
import { Metadata } from "next"
import { getBaseURL } from "@lib/util/env"
import { socialImageUrl } from "@lib/seo/entity"
import { getThemeSettings } from "@lib/content/theme-settings"
import { getContactInfo } from "@lib/content/contact-info"
import { serializeJsonLd } from "@lib/security/html"
import { cachedQuery } from "@lib/admin/db"
import { defaultHomeEditorialContent, type HomeEditorialContent } from "@lib/content/home-editorial"
import HomeEditorial, { type HomeArticle } from "@modules/home/components/home-editorial"
import HomeBrandIntro from "@modules/home/components/home-brand-intro"
import ProductStageSlider from "@modules/home/components/product-stage-slider"

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getThemeSettings()
  const { title, description, siteName } = getSiteSeoMetadata(settings)
  return {
    title: { absolute: title }, description,
    alternates: { canonical: getBaseURL() },
    openGraph: {
      title, description, url: getBaseURL(), siteName, locale: "tr_TR", type: "website",
      images: [{ url: socialImageUrl(settings?.seo_og_image_url || "/opengraph-image"), alt: siteName }],
    },
  }
}

export default async function Home() {
  const countryCode = "tr"

  // Start all independent database & content reads concurrently to minimize TTFB
  const regionPromise = getRegion(countryCode).catch(() => null)
  const mobileSettingsPromise = getMobileSettings()
  const categoriesPromise = listCategories().catch(() => [])
  const editorialPromise = cachedQuery<{ content: Partial<HomeEditorialContent> }>(
    "homepage-editorial",
    "SELECT content FROM homepage_editorial WHERE id = 'main' LIMIT 1"
  ).then((rows) => ({ ...defaultHomeEditorialContent, ...(rows[0]?.content || {}) })).catch(() => defaultHomeEditorialContent)
  const articlesPromise = cachedQuery<HomeArticle>(
    "homepage-articles",
    "SELECT id, title, slug, excerpt, image, published_at FROM blog_posts WHERE status = 'published' ORDER BY featured DESC, published_at DESC, created_at DESC LIMIT 3"
  ).catch(() => [])
  // Render both variants so a resized mobile browser can reveal the desktop hero.
  const slidersPromise = listActiveSliders().catch(() => [])

  const productsPromise = regionPromise.then((requestedRegion) => {
    const region =
      requestedRegion ||
      ({ id: "local-fallback", currency_code: "try" } as any)
    return listProducts({
      regionId: region.id,
      countryCode,
      queryParams: { limit: 9 },
    })
      .then(({ response }) => ({ region, products: response.products }))
      .catch(() => ({ region, products: [] }))
  })

  const [mobileSettings, categories, sliders, productsData, editorialContent, articles] =
    await Promise.all([
      mobileSettingsPromise,
      categoriesPromise,
      slidersPromise,
      productsPromise,
      editorialPromise,
      articlesPromise,
    ])

  const region = productsData.region
  const initialProducts = compactProductsForCards(productsData.products)
  const publicSliders = isStoreReady()
    ? sliders
    : sliders.map(({ top_bar_features: _topBar, ...slider }) => slider)
  const [themeSettings, contactInfo] = await Promise.all([
    getThemeSettings(),
    getContactInfo(),
  ])
  const { siteName, title, description } = getSiteSeoMetadata(themeSettings)
  const homeUrl = `${getBaseURL()}/`
  const configuredLogo = String(themeSettings?.header_logo_url || "")
  const logoUrl = configuredLogo
    ? (/^https?:\/\//.test(configuredLogo) ? configuredLogo : `${getBaseURL()}${configuredLogo}`)
    : `${homeUrl}brand/placeholder.svg`

  const socialLinks = [
    themeSettings?.social_instagram,
    themeSettings?.social_facebook,
    themeSettings?.social_youtube,
    themeSettings?.social_linkedin,
  ].filter(Boolean)

  const homeSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${homeUrl}#organization`,
        name: siteName || "ZK Home",
        alternateName: ["ZK Home", "ZK HOME", "zk-home.com"],
        url: homeUrl,
        logo: {
          "@type": "ImageObject",
          url: logoUrl,
        },
        ...(contactInfo?.email ? { email: contactInfo.email } : {}),
        ...(contactInfo?.phone ? { telephone: contactInfo.phone } : {}),
        ...(contactInfo?.full_address
          ? {
              address: {
                "@type": "PostalAddress",
                streetAddress: contactInfo.street_address || contactInfo.full_address,
                addressLocality: contactInfo.district || contactInfo.city || "İstanbul",
                addressRegion: contactInfo.city || "İstanbul",
                addressCountry: "TR",
              },
            }
          : {}),
        ...(socialLinks.length > 0 ? { sameAs: socialLinks } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${homeUrl}#website`,
        name: siteName,
        alternateName: ["ZK Home", "ZK HOME", "zk-home.com"],
        url: homeUrl,
        inLanguage: "tr-TR",
        publisher: { "@id": `${homeUrl}#organization` },
      },
      {
        "@type": "WebPage",
        "@id": `${homeUrl}#webpage`,
        url: homeUrl,
        name: title,
        description,
        inLanguage: "tr-TR",
        isPartOf: { "@id": `${homeUrl}#website` },
        about: { "@id": `${homeUrl}#organization` },
      },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(homeSchema) }} />
      {mobileSettings.enabled && (
        <MobileHomeExperience
          prioritizeHero={false}
          settings={mobileSettings}
          categories={categories}
          snowEffect={Boolean(themeSettings?.hero_snow_effect)}
          snowFlakes={false}
        />
      )}
      <div className={mobileSettings.enabled ? "hidden md:block" : "block"}>
        <ProductStageSlider
          slides={publicSliders}
          snowEffect={Boolean(themeSettings?.hero_snow_effect)}
          snowFlakes={false}
        />
      </div>
      <div className={`bg-[#f6f7f8] ${mobileSettings.enabled ? "hidden md:block" : "block"}`}>
        <CategoryStrip categories={categories} />
      </div>
      <HomeEditorial content={editorialContent} products={initialProducts} region={region} articles={articles} />
      <HomeBrandIntro />
    </>
  )
}
