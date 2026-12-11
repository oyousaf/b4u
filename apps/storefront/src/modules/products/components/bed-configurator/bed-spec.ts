// Shared, render-free description of how each bed is drawn in 3D: the UK
// mattress sizes it can be built at and the colour/material of each finish.

export type BedKind = "ottoman"

export type FabricFinish = {
  /** Base colour of the upholstery. */
  colour: string
  /** Fabric sheen tint (lighter for silky weaves, darker for matte). */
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

/** The size the model's geometry is authored at; other sizes are scaled. */
export const BASE_SIZE = BED_SIZES.Double

const COLLECTION_KIND: Record<string, BedKind> = {
  "ottoman-beds": "ottoman",
}

const FINISHES: Record<string, FabricFinish> = {
  "silver-ottoman": { colour: "#b8babd", sheen: "#f2f2f0", label: "Silver" },
  "grey-ottoman": { colour: "#4b4d52", sheen: "#9a9ca3", label: "Charcoal" },
  "navy-ottoman": { colour: "#29344d", sheen: "#7d8db3", label: "Navy" },
}

const FALLBACK_FINISH: FabricFinish = {
  colour: "#9c9a96",
  sheen: "#e4e2dd",
  label: "Natural",
}

export const bedKindFor = (collectionHandle?: string | null) =>
  collectionHandle ? COLLECTION_KIND[collectionHandle] : undefined

export const finishFor = (productHandle?: string | null): FabricFinish =>
  (productHandle && FINISHES[productHandle]) || FALLBACK_FINISH

/** Outer footprint of the finished bed, rounded to the nearest cm. */
export const bedFootprint = (size: string) => {
  const mattress = BED_SIZES[size] ?? BASE_SIZE
  return {
    width: mattress.width + 8,
    length: mattress.length + 12,
    height: 118,
  }
}
