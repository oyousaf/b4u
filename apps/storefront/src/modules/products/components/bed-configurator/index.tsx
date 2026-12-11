"use client"

import { addToCart } from "@lib/data/cart"
import { notifyCartSettled, notifyCartUpdated } from "@lib/util/cart-events"
import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import WishlistHeart from "@modules/products/components/wishlist-heart"
import dynamic from "next/dynamic"
import Image from "next/image"
import { useParams, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import {
  BED_SIZES,
  bedFootprint,
  bedKindFor,
  featureFor,
  finishFor,
} from "./bed-spec"

type Props = {
  product: HttpTypes.StoreProduct
  /** Every product in the same collection, current one included. */
  colourways: HttpTypes.StoreProduct[]
}

const sizeOptionId = (product: HttpTypes.StoreProduct) =>
  product.options?.find((o) => o.title?.toLowerCase() === "size")?.id

const sizesOf = (product: HttpTypes.StoreProduct) => {
  const id = sizeOptionId(product)
  const values = product.options?.find((o) => o.id === id)?.values ?? []
  // Keep sizes in UK order (Single → Super King) whatever order they're stored in.
  const order = Object.keys(BED_SIZES)
  return values
    .map((v) => v.value)
    .sort((a, b) => order.indexOf(a) - order.indexOf(b))
}

const variantFor = (product: HttpTypes.StoreProduct, size: string) => {
  const id = sizeOptionId(product)
  return product.variants?.find((v) =>
    v.options?.some((o) => o.option_id === id && o.value === size)
  )
}

const sizeOfVariant = (
  product: HttpTypes.StoreProduct,
  variantId?: string | null
) => {
  const id = sizeOptionId(product)
  const variant = product.variants?.find((v) => v.id === variantId)
  return variant?.options?.find((o) => o.option_id === id)?.value
}

const inStock = (variant?: HttpTypes.StoreProductVariant) =>
  !!variant &&
  (!variant.manage_inventory ||
    !!variant.allow_backorder ||
    (variant.inventory_quantity ?? 0) > 0)

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReduced(query.matches)
    const onChange = () => setReduced(query.matches)
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])
  return reduced
}

function useWebGL() {
  const [supported, setSupported] = useState<boolean | null>(null)
  useEffect(() => {
    try {
      const canvas = document.createElement("canvas")
      setSupported(
        !!(canvas.getContext("webgl2") || canvas.getContext("webgl"))
      )
    } catch {
      setSupported(false)
    }
  }, [])
  return supported
}

// Three.js only loads on pages that show a bed, and only in the browser.
const BedStage = dynamic(() => import("./bed-stage"), {
  ssr: false,
  loading: () => null,
})

export default function BedConfigurator({ product, colourways }: Props) {
  const countryCode = useParams().countryCode as string
  const searchParams = useSearchParams()
  const reducedMotion = usePrefersReducedMotion()
  const webgl = useWebGL()

  const [activeId, setActiveId] = useState(product.id)
  const active = colourways.find((p) => p.id === activeId) ?? product
  const sizes = useMemo(() => sizesOf(active), [active])

  const [size, setSize] = useState(() => {
    const fromUrl = sizeOfVariant(product, searchParams.get("v_id"))
    const available = sizesOf(product)
    return (
      fromUrl ??
      (available.includes("Double") ? "Double" : available[0]) ??
      "Double"
    )
  })
  const [featureOn, setFeatureOn] = useState(false)
  const [showDimensions, setShowDimensions] = useState(false)
  const [view, setView] = useState<"3d" | "photos">("3d")
  const [resetSignal, setResetSignal] = useState(0)
  const [interacted, setInteracted] = useState(false)
  const [stageVisible, setStageVisible] = useState(true)
  const [justAdded, setJustAdded] = useState(false)
  const [addError, setAddError] = useState(false)

  const stageRef = useRef<HTMLDivElement>(null)

  const variant = variantFor(active, size)
  const finish = finishFor(active.handle)
  const kind = bedKindFor(active.collection?.handle, active.handle) ?? "ottoman"
  const feature = featureFor(kind, active.handle)
  const footprint = bedFootprint(size, kind)
  const { variantPrice, cheapestPrice } = getProductPrice({
    product: active,
    variantId: variant?.id,
  })
  const price = variant ? variantPrice : cheapestPrice
  const available = inStock(variant)

  // Pause rendering whenever the stage is scrolled out of view.
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => setStageVisible(entry.isIntersecting),
      { rootMargin: "120px" }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Keep the address bar on the colourway and size being shown, so the page
  // can be shared or reloaded as configured, without a navigation.
  useEffect(() => {
    if (!variant) return
    const url = `/products/${active.handle}?v_id=${variant.id}`
    if (window.location.pathname + window.location.search !== url) {
      window.history.replaceState(null, "", url)
    }
    document.title = `${active.title} | Beds4u`
  }, [active.handle, active.title, variant])

  const chooseColourway = (next: HttpTypes.StoreProduct) => {
    setActiveId(next.id)
    setFeatureOn(false)
    const nextSizes = sizesOf(next)
    if (!nextSizes.includes(size) && nextSizes[0]) setSize(nextSizes[0])
  }

  const onInteract = useCallback(() => setInteracted(true), [])

  const handleAddToCart = async () => {
    if (!variant?.id) return
    setAddError(false)
    setJustAdded(true)
    notifyCartUpdated(1)
    window.setTimeout(() => setJustAdded(false), 1500)
    try {
      await addToCart({ variantId: variant.id, quantity: 1, countryCode })
    } catch {
      notifyCartUpdated(-1, { rollback: true })
      setJustAdded(false)
      setAddError(true)
      window.setTimeout(() => setAddError(false), 2500)
    } finally {
      notifyCartSettled()
    }
  }

  const images = active.images ?? []
  const show3d = view === "3d" && webgl !== false

  return (
    <section
      className="content-container grid grid-cols-1 gap-8 py-6 small:grid-cols-[minmax(0,1fr)_380px] small:gap-12 small:py-10"
      data-testid="product-container"
    >
      {/* ── Stage ─────────────────────────────────────────── */}
      <div
        ref={stageRef}
        className="relative aspect-4/5 overflow-hidden rounded-large bg-[radial-gradient(ellipse_at_50%_35%,#fbf1ec_0%,#efe8e1_55%,#e3dbd2_100%)] ring-1 ring-ui-border-base xsmall:aspect-4/3 small:sticky small:top-28 small:aspect-auto small:h-[min(76vh,760px)] dark:bg-[radial-gradient(ellipse_at_50%_35%,#3a3430_0%,#24201d_60%,#1a1715_100%)]"
      >
        {show3d ? (
          <>
            {webgl && (
              <BedStage
                model={{
                  kind,
                  handle: active.handle,
                  finish,
                  size,
                  feature: !!feature && featureOn,
                  showDimensions,
                  reducedMotion,
                }}
                active={stageVisible}
                resetSignal={resetSignal}
                onInteract={onInteract}
                autoRotate={!interacted}
              />
            )}
            <p className="sr-only">
              Interactive 3D model of the {active.title} in{" "}
              {size.toLowerCase()} size, {footprint.width} by {footprint.length}{" "}
              centimetres.
            </p>
          </>
        ) : (
          <div className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto">
            {images.map((image, i) => (
              <div
                key={image.id}
                className="relative h-full w-full shrink-0 snap-center"
              >
                <Image
                  src={image.url}
                  alt={`${active.title}, photo ${i + 1} of ${images.length}`}
                  fill
                  priority={i === 0}
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4 small:p-5">
          <span className="rounded-full bg-white/80 dark:bg-stone-900/70 px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-ui-fg-subtle backdrop-blur-sm">
            {show3d ? (interacted ? "3D view" : "Drag to turn") : "Photos"}
          </span>
        </div>
        <WishlistHeart productId={active.id} />

        {/* Stage controls */}
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-1.5 p-3 xsmall:gap-2 small:p-5">
          {webgl !== false && (
            <div className="flex rounded-full bg-white/85 dark:bg-stone-900/80 p-1 shadow-xs ring-1 ring-ui-border-base backdrop-blur-sm">
              {(["3d", "photos"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  aria-pressed={view === v}
                  className={clx(
                    "min-h-10 rounded-full px-3 text-xs font-medium transition-colors xsmall:px-4 xsmall:text-sm",
                    view === v
                      ? "bg-stone-800 text-white dark:bg-stone-100 dark:text-stone-900"
                      : "text-ui-fg-subtle hover:text-ui-fg-base"
                  )}
                >
                  {v === "3d" ? "3D" : "Photos"}
                </button>
              ))}
            </div>
          )}
          {show3d && (
            <>
              {feature && (
                <StageToggle
                  pressed={featureOn}
                  onClick={() => setFeatureOn((o) => !o)}
                >
                  {featureOn ? feature.on : feature.off}
                </StageToggle>
              )}
              <StageToggle
                pressed={showDimensions}
                onClick={() => setShowDimensions((d) => !d)}
              >
                Dimensions
              </StageToggle>
              <button
                type="button"
                onClick={() => setResetSignal((n) => n + 1)}
                aria-label="Reset the 3D view"
                title="Reset view"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/85 text-ui-fg-base shadow-xs ring-1 ring-ui-border-base backdrop-blur-sm transition-colors hover:bg-white dark:bg-stone-900/80 dark:hover:bg-stone-900"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M3 12a9 9 0 1 0 3-6.7" />
                  <path d="M3 4v5h5" />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Configurator panel ───────────────────────────── */}
      <div className="flex flex-col gap-8 small:sticky small:top-28 small:self-start">
        <div className="flex flex-col gap-3">
          {active.collection && (
            <LocalizedClientLink
              href={`/collections/${active.collection.handle}`}
              className="text-xs font-medium uppercase tracking-[0.18em] text-clay-600 hover:text-clay-700 dark:text-clay-300"
            >
              {active.collection.title}
            </LocalizedClientLink>
          )}
          <h1
            className="font-serif text-4xl leading-tight text-ui-fg-base"
            data-testid="product-title"
          >
            {active.title}
          </h1>
          <p className="text-ui-fg-subtle" data-testid="product-price">
            {price ? (
              <span className="text-2xl text-ui-fg-base">
                {!variant && "From "}
                {price.calculated_price}
              </span>
            ) : (
              <span className="inline-block h-8 w-28 animate-pulse rounded-sm bg-ui-bg-subtle" />
            )}
          </p>
          {active.description && (
            <p
              className="text-sm leading-relaxed text-ui-fg-subtle"
              data-testid="product-description"
            >
              {active.description}
            </p>
          )}
        </div>

        {colourways.length > 1 && (
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 flex w-full justify-between text-sm">
              <span className="font-medium text-ui-fg-base">Finish</span>
              <span className="text-ui-fg-subtle">{finish.label}</span>
            </legend>
            <div className="flex flex-wrap gap-3">
              {colourways.map((c) => {
                const f = finishFor(c.handle)
                const selected = c.id === active.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => chooseColourway(c)}
                    aria-pressed={selected}
                    aria-label={`${f.label}: ${c.title}`}
                    title={f.label}
                    className={clx(
                      "h-11 w-11 rounded-full p-1 ring-offset-2 ring-offset-ui-bg-base transition-shadow",
                      selected
                        ? "ring-2 ring-clay-600"
                        : "ring-1 ring-ui-border-base hover:ring-ui-border-strong"
                    )}
                  >
                    <span
                      className="block h-full w-full rounded-full shadow-inner"
                      style={{
                        background: `radial-gradient(circle at 35% 30%, ${f.sheen}66, ${f.colour} 60%)`,
                      }}
                    />
                  </button>
                )
              })}
            </div>
          </fieldset>
        )}

        <fieldset className="flex flex-col">
          <legend className="mb-3 flex w-full justify-between text-sm">
            <span className="font-medium text-ui-fg-base">Size</span>
            <span className="text-ui-fg-subtle">
              Mattress {BED_SIZES[size]?.width} × {BED_SIZES[size]?.length} cm
            </span>
          </legend>
          <div className="grid grid-cols-3 gap-2" data-testid="product-options">
            {sizes.map((s) => {
              const selected = s === size
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  aria-pressed={selected}
                  data-testid="option-button"
                  className={clx(
                    "flex min-h-16 flex-col items-center justify-center rounded-rounded border px-2 text-center transition-colors",
                    selected
                      ? "border-stone-800 bg-stone-800 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900"
                      : "border-ui-border-base bg-ui-bg-subtle text-ui-fg-base hover:border-ui-border-strong"
                  )}
                >
                  <span className="text-sm font-medium">{s}</span>
                  {BED_SIZES[s] && (
                    <span
                      className={clx(
                        "text-xs",
                        selected ? "opacity-75" : "text-ui-fg-subtle"
                      )}
                    >
                      {BED_SIZES[s].width}×{BED_SIZES[s].length}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </fieldset>

        <dl className="grid grid-cols-3 divide-x divide-ui-border-base rounded-rounded border border-ui-border-base text-center">
          {[
            ["Width", footprint.width],
            ["Length", footprint.length],
            ["Height", footprint.height],
          ].map(([label, value]) => (
            <div key={label} className="px-2 py-3">
              <dt className="text-xs uppercase tracking-[0.12em] text-ui-fg-subtle">
                {label}
              </dt>
              <dd className="mt-1 font-serif text-lg text-ui-fg-base">
                {value} cm
              </dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!variant || !available}
            data-testid="add-product-button"
            className="flex h-14 w-full items-center justify-center rounded-full bg-clay-600 text-base font-medium text-white transition-colors hover:bg-clay-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-clay-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {!variant
              ? "Choose a size"
              : !available
              ? "Out of stock"
              : addError
              ? "Couldn't add — try again"
              : justAdded
              ? "Added ✓"
              : `Add to basket${price ? ` — ${price.calculated_price}` : ""}`}
          </button>
          <p className="text-center text-xs text-ui-fg-subtle">
            Made to order in our UK workshop
            {feature ? ` · ${feature.note}` : ""}
          </p>
        </div>
      </div>
    </section>
  )
}

function StageToggle({
  pressed,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pressed: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      {...props}
      className={clx(
        "min-h-11 rounded-full px-3 text-xs font-medium shadow-xs xsmall:px-4 xsmall:text-sm ring-1 backdrop-blur-sm transition-colors",
        pressed
          ? "bg-clay-600 text-white ring-clay-600"
          : "bg-white/85 dark:bg-stone-900/80 text-ui-fg-base ring-ui-border-base hover:bg-white dark:hover:bg-stone-900"
      )}
    >
      {children}
    </button>
  )
}
