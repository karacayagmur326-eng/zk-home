"use client"

import NextImage, { type ImageProps } from "next/image"
import { useState } from "react"
import { preparedImage, preparedImagePath } from "@lib/media/prepared-images"

export default function SmartImage(props: ImageProps) {
  const [failedSource, setFailedSource] = useState<ImageProps["src"] | null>(null)
  const prepared = preparedImage(props.src)
  const src = prepared ? preparedImagePath(prepared) : props.src
  // Local WebP collections, /uploads/*, and Supabase Storage public uploads are
  // already compressed/optimized on upload and served from CDN; serving them
  // directly avoids /_next/image failures (quota/Shadow DOM) and saves Vercel quota.
  const directMedia =
    typeof src === "string" &&
    (
      /^\/(?:hero|category-images|editorial)\/.*\.webp(?:\?.*)?$/.test(src) ||
      /^\/uploads\//.test(src) ||
      /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//i.test(src)
    )
  const isFallback = failedSource === props.src
  const unoptimized = Boolean(props.unoptimized || directMedia || isFallback)

  return (
    <NextImage
      {...props}
      key={isFallback ? `raw-${String(src)}` : undefined}
      src={src}
      loader={prepared ? ({ width }) => preparedImagePath(prepared, width) : props.loader}
      unoptimized={unoptimized}
      onError={event => {
        // A quota or upstream optimizer failure must not hide an available image.
        if (!unoptimized && !prepared) setFailedSource(props.src)
        props.onError?.(event)
      }}
    />
  )
}
