"use client"

import { useEffect, useRef, useState } from "react"
import { HttpTypes } from "@medusajs/types"
import { ArrowRight, ChevronLeft, ChevronRight } from "@lib/icons"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CategoryCard from "@modules/home/components/category-card"

const trailingCategoryHandles = new Set([
  "dekorasyon/dekoratif-objeler",
  "dekorasyon/duvar-dekorasyonu",
  "dekorasyon/mum-oda-kokusu",
  "mutfak-sofra/mutfak-saklama",
])

export default function CategoryStrip({
  categories = [],
}: {
  categories?: HttpTypes.StoreProductCategory[]
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const pausedRef = useRef(false)
  const resumeTimerRef = useRef<number | null>(null)
  const [canScroll, setCanScroll] = useState(false)

  // Match the illustrated category cards in the main navigation menus.
  const menuCategories = categories.flatMap(
    (category) => category.category_children || []
  )
  const selectedCategories = [
    ...menuCategories.filter((category) => !trailingCategoryHandles.has(category.handle)),
    ...menuCategories.filter((category) => trailingCategoryHandles.has(category.handle)),
  ]

  useEffect(() => {
    const el = scrollRef.current
    if (!el || selectedCategories.length === 0) return

    const updateCanScroll = () => {
      const halfWidth = el.scrollWidth / 2
      setCanScroll(halfWidth > el.clientWidth + 6)
    }

    updateCanScroll()
    window.addEventListener("resize", updateCanScroll)

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    if (reducedMotion) {
      return () => window.removeEventListener("resize", updateCanScroll)
    }

    let rafId = 0
    let lastTime = performance.now()
    let subpixel = 0
    const speedPxPerSec = 36

    const step = (now: number) => {
      rafId = window.requestAnimationFrame(step)
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000))
      lastTime = now

      if (pausedRef.current || document.hidden) return
      const halfWidth = el.scrollWidth / 2
      if (halfWidth <= el.clientWidth + 6) return

      subpixel += speedPxPerSec * dt
      if (subpixel >= 1) {
        const delta = Math.floor(subpixel)
        subpixel -= delta
        el.scrollLeft += delta
        if (el.scrollLeft >= halfWidth) {
          el.scrollLeft -= halfWidth
        }
      }
    }

    rafId = window.requestAnimationFrame(step)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener("resize", updateCanScroll)
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current)
    }
  }, [selectedCategories.length])

  // Hide only when the catalog has no active categories.
  if (selectedCategories.length === 0) {
    return null
  }

  const pauseTemporarily = (ms = 2600) => {
    pausedRef.current = true
    if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current)
    resumeTimerRef.current = window.setTimeout(() => {
      pausedRef.current = false
    }, ms)
  }

  const handleScroll = (direction: "left" | "right") => {
    const el = scrollRef.current
    if (!el) return
    pauseTemporarily(2600)
    const step = 280
    const halfWidth = el.scrollWidth / 2
    if (direction === "left" && el.scrollLeft < step && halfWidth > el.clientWidth) {
      el.scrollLeft += halfWidth
    } else if (direction === "right" && el.scrollLeft + step >= halfWidth && halfWidth > el.clientWidth) {
      el.scrollLeft -= halfWidth
    }
    el.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: "smooth",
    })
  }

  const circlePx = 88

  return (
    <section
      aria-labelledby="home-categories-title"
      className="relative border-b border-gray-100 bg-[#f8fafc] py-2 sm:py-3.5 select-none"
      onMouseEnter={() => {
        if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current)
        pausedRef.current = true
      }}
      onMouseLeave={() => {
        pausedRef.current = false
      }}
      onFocusCapture={() => {
        pausedRef.current = true
      }}
      onBlurCapture={() => {
        pausedRef.current = false
      }}
    >
      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
        }
        .no-scrollbar {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
        }
      `}</style>

      <div className="content-container px-2 sm:px-4">
        <div className="relative flex items-center justify-between gap-1 sm:gap-2">
          {/* Kategoriler Yatay Otomatik & Manuel Kaydırma Alanı */}
          <div
            ref={scrollRef}
            onTouchStart={() => pauseTemporarily(3500)}
            onWheel={() => pauseTemporarily(2500)}
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
            className="no-scrollbar touch-pan-x overflow-x-auto overscroll-x-contain flex-1 px-1 py-1"
          >
            <div className="flex w-max items-start justify-start">
              {[0, 1].map((copy) => (
                <div
                  key={copy}
                  aria-hidden={copy === 1 ? true : undefined}
                  className="flex shrink-0 items-start justify-start gap-2 py-1 pr-2 sm:gap-3 sm:pr-3 md:gap-3.5 md:pr-3.5 lg:gap-4.5 lg:pr-4.5"
                >
                  {selectedCategories.map((category) => (
                    <div key={`${copy}-${category.id}`} className="shrink-0">
                      <CategoryCard
                        category={category}
                        circlePx={circlePx}
                        singleLine={false}
                        tabIndex={copy === 1 ? -1 : undefined}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* ── SAĞ SABİT KONTROL ALANI: (<) (>) TÜMÜNÜ GÖR -> ── */}
          <div className="relative z-20 shrink-0 flex items-center gap-2.5 sm:gap-3 pl-3 sm:pl-4 bg-gradient-to-r from-transparent via-[#f8fafc] to-[#f8fafc]">
            <div className="h-8 w-[1px] bg-slate-200/80 hidden sm:block mr-1" />

            {/* Sol / Sağ Kaydırma Butonları */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleScroll("left")}
                disabled={!canScroll}
                aria-label="Önceki Kategoriler"
                className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors shadow-2xs cursor-pointer ${
                  canScroll
                    ? "border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 hover:border-[#C98484] hover:text-[#C98484]"
                    : "border-slate-200/60 bg-slate-100/70 text-slate-300 cursor-not-allowed"
                }`}
                title="Sola Kaydır"
              >
                <ChevronLeft className="w-4.5 h-4.5" />
              </button>
              <button
                type="button"
                onClick={() => handleScroll("right")}
                disabled={!canScroll}
                aria-label="Sonraki Kategoriler"
                className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors shadow-2xs cursor-pointer ${
                  canScroll
                    ? "border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 hover:border-[#C98484] hover:text-[#C98484]"
                    : "border-slate-200/60 bg-slate-100/70 text-slate-300 cursor-not-allowed"
                }`}
                title="Sağa Kaydır"
              >
                <ChevronRight className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Tümünü Gör Linki */}
            <LocalizedClientLink
              href="/magaza"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-black text-[#C98484] hover:underline transition-all ml-1 shrink-0"
            >
              <span>Tümünü Gör</span>
              <ArrowRight className="w-4 h-4" />
            </LocalizedClientLink>
          </div>
        </div>
      </div>
    </section>
  )
}
