import { getProductPrice } from "@lib/util/get-product-price"
import { listProducts } from "@lib/data/products"
import { HttpTypes } from "@medusajs/types"
import {
  bedKindFor,
  finishFor,
  sameModel,
} from "@modules/products/components/bed-configurator/bed-spec"
import MotionCard from "./motion-card"
import SwatchCard, { CardColourway } from "./swatch-card"

const toColourway = (
  product: HttpTypes.StoreProduct,
  withFinish: boolean
): CardColourway => {
  const { cheapestPrice } = getProductPrice({ product })
  const finish = withFinish ? finishFor(product.handle) : undefined

  return {
    id: product.id!,
    handle: product.handle!,
    title: product.title ?? "",
    image: product.thumbnail || product.images?.[0]?.url || null,
    price: cheapestPrice
      ? {
          calculated: cheapestPrice.calculated_price,
          original: cheapestPrice.original_price,
          onSale: cheapestPrice.price_type === "sale",
        }
      : null,
    swatch: finish
      ? { label: finish.label, colour: finish.colour, sheen: finish.sheen }
      : null,
  }
}

/**
 * Beds come in colourways that are separate products in one collection, so a
 * bed card offers the collection's finishes as swatches. The colourway query
 * matches the product page's, so the fetch cache serves both.
 */
async function colourwaysFor(
  product: HttpTypes.StoreProduct,
  region: HttpTypes.StoreRegion
) {
  const kind = bedKindFor(product.collection?.handle, product.handle)
  if (!kind || !product.collection_id) return []

  const { response } = await listProducts({
    regionId: region.id,
    queryParams: { collection_id: [product.collection_id], limit: 24 },
  }).catch(() => ({ response: { products: [] as HttpTypes.StoreProduct[] } }))

  return sameModel(response.products, kind)
    .filter((p) => p.id && p.handle)
    .sort((a, b) => (a.title ?? "").localeCompare(b.title ?? ""))
}

export default async function ProductPreview({
  product,
  isFeatured,
  region,
}: {
  product: HttpTypes.StoreProduct
  isFeatured?: boolean
  region: HttpTypes.StoreRegion
}) {
  const siblings = await colourwaysFor(product, region)
  const withSwatches = siblings.length > 1

  // Swatches keep the same order on every card; each card opens on the
  // colourway it was listed as.
  const colourways = withSwatches
    ? siblings.map((p) => toColourway(p.id === product.id ? product : p, true))
    : [toColourway(product, false)]
  if (!colourways.some((c) => c.id === product.id)) {
    colourways.unshift(toColourway(product, withSwatches))
  }

  return (
    <MotionCard>
      <SwatchCard
        colourways={colourways}
        initialId={product.id!}
        isFeatured={isFeatured}
      />
    </MotionCard>
  )
}
