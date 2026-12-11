import * as THREE from "three"

export type ModelProps = {
  /** The bed's main finish: upholstery, timber or metal. */
  material: THREE.Material
  /** Whether the model's moving part (storage, trundle, fold) is engaged. */
  feature: boolean
  /** Divans with storage drawers. */
  drawers: boolean
  reducedMotion: boolean
}

export type ModelBounds = {
  frameWidth: number
  frameLength: number
  /** z of the headboard's back face; the bed runs towards +z from here. */
  headZ: number
  /** Height of the tallest part, in metres. */
  height: number
}
