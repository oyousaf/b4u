"use client"

import { RoundedBox } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import * as THREE from "three"

import { feltMaterial } from "../materials"
import { Bedding, L, Leg, W, useEased } from "../parts"
import { ModelProps } from "./types"

const FW = W + 0.08
const FL = L + 0.06
const FEET = 0.05
const BASE_TOP = 0.33
const WALL = 0.04
const HEADBOARD_TOP = 1.18
const CHANNELS = 7
// The hinge sits level with the mattress top, so the head end swings forward
// and clear of the headboard as the foot end lifts.
const HINGE_RISE = 0.29

export const ottomanBounds = {
  frameWidth: FW,
  frameLength: FL + 0.07,
  headZ: -FL / 2 - 0.07,
  height: HEADBOARD_TOP,
}

/** Upholstered headboard with vertical channels, shared by several beds. */
export function ChannelHeadboard({
  material,
  width,
  top,
  z,
  channels = CHANNELS,
  bottom = FEET,
}: {
  material: THREE.Material
  width: number
  top: number
  z: number
  channels?: number
  bottom?: number
}) {
  const channelWidth = (width - 0.08) / channels
  const channelHeight = Math.min(0.72, top - bottom - 0.4)
  return (
    <group>
      <RoundedBox
        args={[width + 0.02, top - bottom, 0.07]}
        radius={0.02}
        smoothness={3}
        position={[0, bottom + (top - bottom) / 2, z - 0.035]}
        material={material}
      />
      {Array.from({ length: channels }, (_, i) => (
        <RoundedBox
          key={i}
          args={[channelWidth - 0.008, channelHeight, 0.05]}
          radius={0.022}
          smoothness={4}
          position={[
            -width / 2 + 0.04 + channelWidth * (i + 0.5),
            top - 0.06 - channelHeight / 2,
            z + 0.02,
          ]}
          material={material}
        />
      ))}
    </group>
  )
}

export default function Ottoman({ material, feature, reducedMotion }: ModelProps) {
  const lid = useRef<THREE.Group>(null)
  const angle = useEased(feature ? -0.62 : 0, reducedMotion)
  useFrame(() => {
    if (lid.current) lid.current.rotation.x = angle.current
  })

  return (
    <group>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <Leg
            key={`${sx}${sz}`}
            position={[sx * (FW / 2 - 0.07), 0, sz * (FL / 2 - 0.07)]}
            height={FEET}
          />
        ))
      )}

      {/* Storage well: four upholstered walls around a felt-lined floor */}
      {[-1, 1].map((side) => (
        <RoundedBox
          key={`side${side}`}
          args={[WALL, BASE_TOP - FEET, FL]}
          radius={0.014}
          smoothness={3}
          position={[side * (FW / 2 - WALL / 2), FEET + (BASE_TOP - FEET) / 2, 0]}
          material={material}
        />
      ))}
      {[-1, 1].map((end) => (
        <RoundedBox
          key={`end${end}`}
          args={[FW - WALL * 2, BASE_TOP - FEET, WALL]}
          radius={0.014}
          smoothness={3}
          position={[0, FEET + (BASE_TOP - FEET) / 2, end * (FL / 2 - WALL / 2)]}
          material={material}
        />
      ))}
      <mesh position={[0, FEET + 0.012, 0]} material={feltMaterial}>
        <boxGeometry args={[FW - WALL * 2, 0.012, FL - WALL * 2]} />
      </mesh>

      {/* Lift-up platform carrying the bedding */}
      <group ref={lid} position={[0, BASE_TOP + HINGE_RISE, -FL / 2 + WALL]}>
        <group position={[0, -HINGE_RISE, (FL - WALL) / 2]}>
          <RoundedBox
            args={[FW, 0.05, FL - WALL]}
            radius={0.018}
            smoothness={3}
            position={[0, 0.025, 0]}
            material={material}
          />
          <Bedding y={0.05} z={0.01} />
        </group>
      </group>

      <ChannelHeadboard material={material} width={FW} top={HEADBOARD_TOP} z={-FL / 2} />
    </group>
  )
}
