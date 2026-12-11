"use client"

import { RoundedBox } from "@react-three/drei"
import { useMemo } from "react"
import * as THREE from "three"

import { Bedding, L, Leg, W } from "../parts"
import { ModelBounds, ModelProps } from "./types"

const FW = W + 0.08
const FL = L + 0.04
const RAIL_TOP = 0.4
const HEAD_TOP = 1.04
const FOOT_TOP = 0.62

export const sleighBounds: ModelBounds = {
  frameWidth: FW,
  frameLength: FL + 0.44,
  headZ: -FL / 2 - 0.22,
  height: HEAD_TOP,
}

/**
 * A board whose top rolls outward into a scroll, drawn as a side profile
 * (x = outward from the mattress, y = up) and extruded across the bed.
 */
function scrollProfile(top: number) {
  const s = new THREE.Shape()
  s.moveTo(0, 0)
  s.lineTo(0.085, 0)
  s.lineTo(0.085, top * 0.58)
  s.bezierCurveTo(0.1, top * 0.86, 0.15, top * 0.94, 0.19, top * 0.97)
  s.bezierCurveTo(0.22, top, 0.21, top + 0.035, 0.17, top + 0.02)
  s.bezierCurveTo(0.09, top * 0.99, 0.02, top * 0.9, 0, top * 0.66)
  s.closePath()
  return s
}

function useScrollBoard(top: number) {
  return useMemo(() => {
    const geometry = new THREE.ExtrudeGeometry(scrollProfile(top), {
      depth: FW,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 5,
      curveSegments: 32,
    })
    geometry.translate(0, 0, -FW / 2)
    return geometry
  }, [top])
}

export default function Sleigh({ material }: ModelProps) {
  const head = useScrollBoard(HEAD_TOP)
  const foot = useScrollBoard(FOOT_TOP)
  return (
    <group>
      {/* Rotating the profile turns its "outward" x into −z at the head and +z at the foot. */}
      <mesh geometry={head} material={material} position={[0, 0, -FL / 2]} rotation={[0, Math.PI / 2, 0]} />
      <mesh geometry={foot} material={material} position={[0, 0, FL / 2]} rotation={[0, -Math.PI / 2, 0]} />
      {[-1, 1].map((sx) => (
        <RoundedBox
          key={sx}
          args={[0.08, RAIL_TOP - 0.08, FL]}
          radius={0.03}
          smoothness={4}
          position={[sx * (FW / 2 - 0.04), 0.08 + (RAIL_TOP - 0.08) / 2, 0]}
          material={material}
        />
      ))}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <Leg
            key={`${sx}${sz}`}
            position={[sx * (FW / 2 - 0.06), 0, sz * (FL / 2 - 0.12)]}
            height={0.08}
          />
        ))
      )}
      <mesh position={[0, RAIL_TOP - 0.1, 0]}>
        <boxGeometry args={[W, 0.03, L]} />
        <meshStandardMaterial color="#c9a77c" roughness={0.7} />
      </mesh>
      <Bedding y={RAIL_TOP - 0.085} />
    </group>
  )
}
