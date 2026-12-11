// Shared, render-free description of how each bed is drawn in 3D: which model
// a product uses, the UK sizes it can be built at, and the look of its finish.

export type BedKind =
  | "ottoman"
  | "divan"
  | "frame"
  | "sleigh"
  | "kids"
  | "bunk"
  | "trundle"
  | "foldaway"

export type MaterialKind = "fabric" | "velvet" | "wood" | "metal"

export type Finish = {
  material: MaterialKind
  /** Base colour of the upholstery, timber or metal. */
  colour: string
  /** Fabric sheen tint, or the grain/edge tint for wood. */
  sheen: string
  /** Swatch label shown in the configurator. */
  label: string
}

/** UK mattress sizes in centimetres (width × length). */
export const BED_SIZES: Record<string, { width: number; length: number }> = {
  Single: { width: 90, length: 190 },
  "Small Double": { width: 120, length: 190 },
  Double: { width: 135, length: 190 },
  King: { width: 150, length: 200 },
  "Super King": { width: 180, length: 200 },
}

/** The size the models are authored at; other sizes are scaled to fit. */
export const BASE_SIZE = BED_SIZES.Double

const COLLECTION_KIND: Record<string, BedKind> = {
  "ottoman-beds": "ottoman",
  "traditional-oak": "frame",
  "upholstered-sleigh": "sleigh",
  "divan-beds": "divan",
  "metal-frames": "frame",
  "kids-beds": "kids",
  "bunk-beds": "bunk",
  "guest-beds": "foldaway",
}

// Products whose shape differs from the rest of their collection.
const PRODUCT_KIND: Record<string, BedKind> = {
  "oak-sleigh-bed": "sleigh",
  "trundle-guest-bed": "trundle",
}

const f = (
  material: MaterialKind,
  colour: string,
  sheen: string,
  label: string
): Finish => ({ material, colour, sheen, label })

/**
 * Every colourway, grouped by model and in the order its swatches appear: the
 * lead colourway (what listings and first loads show) first, then light to
 * dark. Divans lead with the plain base and metal frames with matt black, the
 * staples of each range.
 */
const FINISHES: Record<string, Finish> = {
  "silver-ottoman": f("fabric", "#b8babd", "#f2f2f0", "Silver"),
  "grey-ottoman": f("fabric", "#4b4d52", "#9a9ca3", "Charcoal"),
  "navy-ottoman": f("fabric", "#29344d", "#7d8db3", "Navy"),
  "oak-bed": f("wood", "#b98a5a", "#d9b48a", "Heritage oak"),
  "oak-bed-dark": f("wood", "#5c3d26", "#7d5638", "Dark oak"),
  "oak-sleigh-bed": f("wood", "#a87a4c", "#cfa678", "Oak sleigh"),
  "blush-velvet-sleigh": f("velvet", "#d9a7a0", "#ffe4de", "Blush velvet"),
  "sage-boucle-sleigh": f("fabric", "#9aa58c", "#dfe6d3", "Sage bouclé"),
  "charcoal-linen-sleigh": f("fabric", "#4a4a4c", "#8d8d90", "Charcoal linen"),
  "classic-grey-divan": f("fabric", "#8e9094", "#d4d6da", "Classic grey"),
  "oatmeal-divan-storage": f("fabric", "#cbbfa9", "#f1ebdf", "Oatmeal"),
  "black-metal-frame": f("metal", "#1d1d1f", "#5b5b60", "Matt black"),
  "brushed-brass-frame": f("metal", "#b38b4b", "#e7cd92", "Brushed brass"),
  "meadow-single": f("fabric", "#e2a1b4", "#ffdbe5", "Meadow pink"),
  "rocket-single": f("fabric", "#3d6fb3", "#9cc0ec", "Rocket blue"),
  "classic-pine-bunk": f("wood", "#d8b07a", "#f0d3a6", "Natural pine"),
  "charcoal-pine-bunk": f("wood", "#3c3d40", "#5d5f63", "Charcoal pine"),
  "fold-away-guest-bed": f("metal", "#5f6166", "#9b9da3", "Fold-away"),
  "trundle-guest-bed": f("fabric", "#cbbfa9", "#f1ebdf", "Trundle"),
}

const FALLBACK_FINISH = f("fabric", "#9c9a96", "#e4e2dd", "Natural")

/** Headboard height (cm) of each model, for the dimensions readout. */
const HEIGHT: Record<BedKind, number> = {
  ottoman: 118,
  divan: 106,
  frame: 112,
  sleigh: 104,
  kids: 98,
  bunk: 152,
  trundle: 92,
  foldaway: 46,
}

/** The optional moving part each model has, if any. */
export const FEATURE: Partial<
  Record<BedKind, { on: string; off: string; note: string }>
> = {
  ottoman: {
    on: "Close storage",
    off: "Lift storage",
    note: "Gas-lift storage under the whole mattress",
  },
  trundle: {
    on: "Stow trundle",
    off: "Pull out trundle",
    note: "A second sleeping place slides out from beneath",
  },
  foldaway: {
    on: "Unfold",
    off: "Fold away",
    note: "Folds in half to roll into a cupboard",
  },
}

/** Divans with storage get drawers that slide open. */
export const hasDrawers = (handle?: string | null) =>
  !!handle && handle.includes("storage")

export const bedKindFor = (
  collectionHandle?: string | null,
  productHandle?: string | null
): BedKind | undefined =>
  (productHandle && PRODUCT_KIND[productHandle]) ||
  (collectionHandle ? COLLECTION_KIND[collectionHandle] : undefined)

/** The products, from one collection, that are built as the given model. */
export const sameModel = <
  T extends { handle?: string | null; collection?: { handle?: string | null } | null },
>(
  products: T[],
  kind: BedKind
) => products.filter((p) => bedKindFor(p.collection?.handle, p.handle) === kind)

const FINISH_RANK = new Map(Object.keys(FINISHES).map((handle, i) => [handle, i]))
const rankOf = (handle?: string | null) =>
  FINISH_RANK.get(handle ?? "") ?? Number.MAX_SAFE_INTEGER

/** Colourways in swatch order: by FINISHES, then by title for any not listed. */
export const byFinishOrder = <
  T extends { handle?: string | null; title?: string | null },
>(
  products: T[]
) =>
  [...products].sort(
    (a, b) =>
      rankOf(a.handle) - rankOf(b.handle) ||
      (a.title ?? "").localeCompare(b.title ?? "")
  )

/**
 * Colourways are separate products, so a listing would show the same bed once
 * per finish. Keep one product per collection and model, in the place of its
 * first colourway: the lead colourway, the one first in FINISHES.
 * Its card offers the other finishes as swatches. Products without a model
 * (mattresses) pass through untouched.
 */
export const collapseColourways = <
  T extends {
    handle?: string | null
    collection_id?: string | null
    collection?: { handle?: string | null } | null
  },
>(
  products: T[]
) => {
  const keyOf = (p: T) => {
    const kind = bedKindFor(p.collection?.handle, p.handle)
    return kind && p.collection_id ? `${p.collection_id}:${kind}` : null
  }

  const leads = new Map<string, T>()
  for (const p of products) {
    const key = keyOf(p)
    if (!key) continue
    const current = leads.get(key)
    if (!current || rankOf(p.handle) < rankOf(current.handle)) {
      leads.set(key, p)
    }
  }

  const placed = new Set<string>()
  return products.flatMap((p) => {
    const key = keyOf(p)
    if (!key) return [p]
    if (placed.has(key)) return []
    placed.add(key)
    return [leads.get(key)!]
  })
}

export const finishFor = (productHandle?: string | null): Finish =>
  (productHandle && FINISHES[productHandle]) || FALLBACK_FINISH

export const featureFor = (kind: BedKind, productHandle?: string | null) =>
  FEATURE[kind] ??
  (kind === "divan" && hasDrawers(productHandle)
    ? {
        on: "Close drawers",
        off: "Open drawers",
        note: "Two deep drawers in the base",
      }
    : undefined)

/** Outer footprint of the finished bed, in cm. */
export const bedFootprint = (size: string, kind: BedKind = "ottoman") => {
  const mattress = BED_SIZES[size] ?? BASE_SIZE
  return {
    width: mattress.width + (kind === "frame" || kind === "bunk" ? 10 : 8),
    length: mattress.length + (kind === "sleigh" ? 48 : 12),
    height: HEIGHT[kind],
  }
}
