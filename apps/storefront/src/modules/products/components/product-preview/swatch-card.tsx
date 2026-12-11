"use client"

import { useState } from "react"
import Image from "next/image"
import { Text, clx } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import PlaceholderImage from "@modules/common/icons/placeholder-image"
import WishlistHeart from "../wishlist-heart"

export type CardColourway = {
  id: string
  handle: string
  title: string
  image: string | null
  price: { calculated: string; original: string; onSale: boolean } | null
  swatch: { label: string; colour: string; sheen: string } | null
}

/**
 * A product card that can switch between colourways. Hovering or focusing a
 * swatch previews that finish; clicking it keeps it. The swatches sit outside
 * the card's link, so the buttons are never nested in an anchor.
 */
export default function SwatchCard({
  colourways,
  initialId,
  isFeatured,
}: {
  colourways: CardColourway[]
  initialId: string
  isFeatured?: boolean
}) {
  const [selectedId, setSelectedId] = useState(initialId)
  const [previewId, setPreviewId] = useState<string | null>(null)

  const shownId = previewId ?? selectedId
  const shown =
    colourways.find((c) => c.id === shownId) ??
    colourways.find((c) => c.id === initialId) ??
    colourways[0]
  const swatches = colourways.filter((c) => c.swatch)

  return (
    <div className="group" data-testid="product-wrapper">
      <LocalizedClientLink href={`/products/${shown.handle}`} className="block">
        <div
          className={clx(
            "relative w-full overflow-hidden rounded-large bg-ui-bg-subtle shadow-elevation-card-rest transition-shadow duration-150 ease-in-out group-hover:shadow-elevation-card-hover",
            isFeatured ? "aspect-[11/14]" : "aspect-[9/16]"
          )}
        >
          {colourways.some((c) => c.image) ? (
            colourways.map((c) =>
              c.image ? (
                <Image
                  key={c.id}
                  src={c.image}
                  alt={c.id === shown.id ? c.title : ""}
                  aria-hidden={c.id !== shown.id}
                  className={clx(
                    "absolute inset-0 object-cover object-center transition-opacity duration-300 motion-reduce:transition-none",
                    c.id === shown.id ? "opacity-100" : "opacity-0"
                  )}
                  draggable={false}
                  quality={65}
                  sizes="(max-width: 576px) 280px, (max-width: 768px) 360px, (max-width: 992px) 480px, 800px"
                  fill
                />
              ) : null
            )
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <PlaceholderImage size={24} />
            </div>
          )}
          <WishlistHeart productId={shown.id} />
        </div>
        <div className="txt-compact-large-plus mt-4 flex justify-between gap-x-4">
          <Text className="text-ui-fg-subtle" data-testid="product-title">
            {shown.title}
          </Text>
          {shown.price && (
            <div className="flex shrink-0 items-center gap-x-2">
              {shown.price.onSale && (
                <Text
                  className="text-ui-fg-muted line-through"
                  data-testid="original-price"
                >
                  {shown.price.original}
                </Text>
              )}
              <Text
                className={clx(
                  shown.price.onSale
                    ? "text-ui-fg-interactive"
                    : "text-ui-fg-muted"
                )}
                data-testid="price"
              >
                {shown.price.calculated}
              </Text>
            </div>
          )}
        </div>
      </LocalizedClientLink>

      {swatches.length > 1 && (
        <div
          role="group"
          aria-label="Finishes"
          className="mt-2 flex items-center gap-1"
          onMouseLeave={() => setPreviewId(null)}
        >
          {swatches.map((c) => {
            const selected = c.id === selectedId
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={selected}
                aria-label={`${c.swatch!.label}: ${c.title}`}
                title={c.swatch!.label}
                onClick={() => {
                  setSelectedId(c.id)
                  setPreviewId(null)
                }}
                onMouseEnter={() => setPreviewId(c.id)}
                onFocus={() => setPreviewId(c.id)}
                onBlur={() => setPreviewId(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-600"
              >
                <span
                  className={clx(
                    "block h-6 w-6 rounded-full p-0.5 ring-offset-1 ring-offset-ui-bg-base transition-shadow",
                    selected
                      ? "ring-2 ring-clay-600"
                      : "ring-1 ring-ui-border-base"
                  )}
                >
                  <span
                    className="block h-full w-full rounded-full shadow-inner"
                    style={{
                      background: `radial-gradient(circle at 35% 30%, ${c.swatch!.sheen}66, ${c.swatch!.colour} 60%)`,
                    }}
                  />
                </span>
              </button>
            )
          })}
          <span className="ml-1 text-xs text-ui-fg-muted">
            {shown.swatch?.label}
          </span>
        </div>
      )}
    </div>
  )
}
