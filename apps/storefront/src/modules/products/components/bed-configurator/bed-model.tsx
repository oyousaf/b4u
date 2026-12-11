"use client"

import { ComponentType } from "react"

import { BedKind, Finish, bedFootprint, hasDrawers } from "./bed-spec"
import { useFinishMaterial } from "./materials"
import Bunk, { bunkBounds } from "./models/bunk"
import Divan, { divanBounds, kidsBounds } from "./models/divan"
import Frame, { frameBounds } from "./models/frame"
import { Foldaway, Trundle, foldawayBounds, trundleBounds } from "./models/guest"
import Ottoman, { ottomanBounds } from "./models/ottoman"
import Sleigh, { sleighBounds } from "./models/sleigh"
import { ModelBounds, ModelProps } from "./models/types"
import { Dimensions, ScaleRoot } from "./parts"

const Kids = (props: ModelProps) => <Divan {...props} kids />

const MODELS: Record<BedKind, [ComponentType<ModelProps>, ModelBounds]> = {
  ottoman: [Ottoman, ottomanBounds],
  divan: [Divan, divanBounds],
  kids: [Kids, kidsBounds],
  frame: [Frame, frameBounds],
  sleigh: [Sleigh, sleighBounds],
  bunk: [Bunk, bunkBounds],
  trundle: [Trundle, trundleBounds],
  foldaway: [Foldaway, foldawayBounds],
}

export type BedModelProps = {
  kind: BedKind
  handle?: string | null
  finish: Finish
  size: string
  feature: boolean
  showDimensions: boolean
  reducedMotion: boolean
}

export default function BedModel({
  kind,
  handle,
  finish,
  size,
  feature,
  showDimensions,
  reducedMotion,
}: BedModelProps) {
  const material = useFinishMaterial(finish, reducedMotion)
  const [Model, bounds] = MODELS[kind]

  return (
    <ScaleRoot size={size} reducedMotion={reducedMotion}>
      <Model
        material={material}
        feature={feature}
        drawers={hasDrawers(handle)}
        reducedMotion={reducedMotion}
      />
      {showDimensions && (
        <Dimensions {...bounds} footprint={bedFootprint(size, kind)} />
      )}
    </ScaleRoot>
  )
}
