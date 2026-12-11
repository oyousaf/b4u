"use client"

import * as THREE from "three"

import { slatMaterial } from "../materials"
import { Bedding, L, Unscaled, W } from "../parts"
import { ModelBounds, ModelProps } from "./types"

const FW = W + 0.1
const FL = L + 0.08
const RAIL_Y = 0.3

export const frameBounds: ModelBounds = {
  frameWidth: FW,
  frameLength: FL,
  headZ: -FL / 2,
  height: 1.12,
}

/** A box along x that stretches with the bed's width. */
const Rail = ({
  y,
  z,
  height,
  depth,
  material,
  width = FW,
}: {
  y: number
  z: number
  height: number
  depth: number
  material: THREE.Material
  width?: number
}) => (
  <mesh position={[0, y, z]} material={material}>
    <boxGeometry args={[width, height, depth]} />
  </mesh>
)

/** A tube along x that stretches with the bed's width. */
const Tube = ({
  y,
  z,
  radius,
  material,
}: {
  y: number
  z: number
  radius: number
  material: THREE.Material
}) => (
  <mesh position={[0, y, z]} rotation={[0, 0, Math.PI / 2]} material={material}>
    <cylinderGeometry args={[radius, radius, FW, 16]} />
  </mesh>
)

function WoodFrame({ material }: { material: THREE.Material }) {
  const post = 0.075
  const headZ = -FL / 2 + post / 2
  const footZ = FL / 2 - post / 2
  const slats = 7
  return (
    <group>
      {[-1, 1].flatMap((sx) =>
        [
          [headZ, 1.12],
          [footZ, 0.58],
        ].map(([z, h]) => (
          <Unscaled key={`${sx}${z}`} position={[sx * (FW / 2 - post / 2), h / 2, z]}>
            <mesh material={material}>
              <boxGeometry args={[post, h, post]} />
            </mesh>
            {/* Chamfered cap */}
            <mesh position={[0, h / 2 + 0.012, 0]} material={material}>
              <cylinderGeometry args={[0.028, post * 0.68, 0.024, 4, 1, false, Math.PI / 4]} />
            </mesh>
          </Unscaled>
        ))
      )}
      {/* Side rails */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (FW / 2 - 0.03), RAIL_Y, 0]} material={material}>
          <boxGeometry args={[0.035, 0.17, FL - post * 2]} />
        </mesh>
      ))}
      {/* Headboard: top rail, lower rail and slats between */}
      <Rail y={1.04} z={headZ} height={0.1} depth={0.05} material={material} />
      <Rail y={0.56} z={headZ} height={0.08} depth={0.045} material={material} />
      {Array.from({ length: slats }, (_, i) => (
        <Unscaled
          key={i}
          position={[-FW / 2 + post + ((FW - post * 2) / (slats + 1)) * (i + 1), 0.8, headZ]}
        >
          <mesh material={material}>
            <boxGeometry args={[0.055, 0.4, 0.025]} />
          </mesh>
        </Unscaled>
      ))}
      {/* Footboard: a low panel between the foot posts */}
      <Rail y={0.52} z={footZ} height={0.07} depth={0.05} material={material} />
      <Rail y={0.36} z={footZ} height={0.25} depth={0.025} material={material} />
      {/* Slatted platform */}
      <mesh position={[0, RAIL_Y + 0.05, 0]} material={slatMaterial}>
        <boxGeometry args={[W, 0.025, L]} />
      </mesh>
      <Bedding y={RAIL_Y + 0.065} />
    </group>
  )
}

function MetalFrame({ material }: { material: THREE.Material }) {
  const r = 0.019
  const headZ = -FL / 2 + 0.03
  const footZ = FL / 2 - 0.03
  const bars = 9
  const posts: [number, number][] = [
    [headZ, 1.08],
    [footZ, 0.64],
  ]
  return (
    <group>
      {[-1, 1].flatMap((sx) =>
        posts.map(([z, h]) => (
          <Unscaled key={`${sx}${z}`} position={[sx * (FW / 2 - 0.03), 0, z]}>
            <mesh position={[0, h / 2, 0]} material={material}>
              <cylinderGeometry args={[r, r, h, 16]} />
            </mesh>
            <mesh position={[0, h + 0.025, 0]} material={material}>
              <sphereGeometry args={[0.032, 20, 14]} />
            </mesh>
          </Unscaled>
        ))
      )}
      <Tube y={1.02} z={headZ} radius={0.015} material={material} />
      <Tube y={0.6} z={headZ} radius={0.012} material={material} />
      <Tube y={0.58} z={footZ} radius={0.015} material={material} />
      <Tube y={0.34} z={footZ} radius={0.012} material={material} />
      {[
        [headZ, 0.6, 1.02],
        [footZ, 0.34, 0.58],
      ].flatMap(([z, from, to]) =>
        Array.from({ length: bars }, (_, i) => (
          <Unscaled
            key={`${z}-${i}`}
            position={[-FW / 2 + 0.03 + ((FW - 0.06) / (bars + 1)) * (i + 1), (from + to) / 2, z]}
          >
            <mesh material={material}>
              <cylinderGeometry args={[0.007, 0.007, to - from, 10]} />
            </mesh>
          </Unscaled>
        ))
      )}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (FW / 2 - 0.03), RAIL_Y, 0]} material={material}>
          <boxGeometry args={[0.03, 0.05, FL - 0.06]} />
        </mesh>
      ))}
      <mesh position={[0, RAIL_Y + 0.03, 0]} material={material}>
        <boxGeometry args={[W, 0.012, L]} />
      </mesh>
      <Bedding y={RAIL_Y + 0.037} />
    </group>
  )
}

export default function Frame({ material }: ModelProps) {
  const metal = (material as THREE.MeshStandardMaterial).metalness > 0.5
  return metal ? <MetalFrame material={material} /> : <WoodFrame material={material} />
}
