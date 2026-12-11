"use client"

import * as THREE from "three"

import { slatMaterial } from "../materials"
import { Bedding, L, Unscaled, W } from "../parts"
import { ModelBounds, ModelProps } from "./types"

const FW = W + 0.1
const FL = L + 0.08
const POST = 0.07
const TOP = 1.52
const LOWER = 0.3
const UPPER = 1.08

export const bunkBounds: ModelBounds = {
  frameWidth: FW,
  frameLength: FL,
  headZ: -FL / 2,
  height: TOP,
}

const box = (
  key: string,
  position: [number, number, number],
  size: [number, number, number],
  material: THREE.Material
) => (
  <mesh key={key} position={position} material={material}>
    <boxGeometry args={size} />
  </mesh>
)

function Deck({ y, material }: { y: number; material: THREE.Material }) {
  const endZ = FL / 2 - POST / 2
  return (
    <group>
      {[-1, 1].map((sx) =>
        box(`side${sx}`, [sx * (FW / 2 - 0.025), y, 0], [0.03, 0.15, FL - POST * 2], material)
      )}
      {[-1, 1].map((sz) =>
        box(`end${sz}`, [0, y, sz * endZ], [FW, 0.15, 0.03], material)
      )}
      {box("platform", [0, y + 0.04, 0], [W, 0.02, L], slatMaterial)}
      <Bedding y={y + 0.05} depth={0.16} pillows={1} />
    </group>
  )
}

export default function Bunk({ material }: ModelProps) {
  const endZ = FL / 2 - POST / 2
  const ladderX = FW / 2 + 0.035
  const ladderZ = [FL / 2 - 0.62, FL / 2 - 0.22]
  return (
    <group>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <Unscaled key={`${sx}${sz}`} position={[sx * (FW / 2 - POST / 2), TOP / 2, sz * endZ]}>
            <mesh material={material}>
              <boxGeometry args={[POST, TOP, POST]} />
            </mesh>
          </Unscaled>
        ))
      )}
      <Deck y={LOWER} material={material} />
      <Deck y={UPPER} material={material} />

      {/* Head and foot rails above the top bunk */}
      {[-1, 1].map((sz) =>
        box(`top${sz}`, [0, TOP - 0.06, sz * endZ], [FW, 0.08, 0.035], material)
      )}
      {/* Guard rail along the far side, and on the near side short of the ladder */}
      {box("guardFar", [-(FW / 2 - 0.025), UPPER + 0.3, 0], [0.03, 0.08, FL - POST * 2], material)}
      {box(
        "guardNear",
        [FW / 2 - 0.025, UPPER + 0.3, -0.24],
        [0.03, 0.08, FL - POST * 2 - 0.5],
        material
      )}

      {/* Ladder hooked onto the near side */}
      {ladderZ.map((z) => (
        <Unscaled key={z} position={[ladderX, (UPPER + 0.3) / 2, z]}>
          <mesh material={material}>
            <boxGeometry args={[0.04, UPPER + 0.3, 0.05]} />
          </mesh>
        </Unscaled>
      ))}
      {[0.28, 0.56, 0.84].map((y) => (
        <Unscaled key={y} position={[ladderX, y, (ladderZ[0] + ladderZ[1]) / 2]}>
          <mesh material={material}>
            <boxGeometry args={[0.035, 0.03, ladderZ[1] - ladderZ[0]]} />
          </mesh>
        </Unscaled>
      ))}
    </group>
  )
}
