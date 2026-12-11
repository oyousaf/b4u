"use client"

import { RoundedBox } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import * as THREE from "three"

import { linenMaterial, slatMaterial } from "../materials"
import { Bedding, L, Leg, Unscaled, W, useEased } from "../parts"
import { ModelBounds, ModelProps } from "./types"

/* ── Trundle: a daybed-style frame with a second bed rolling out beneath ── */

const TW = W + 0.08
const TL = L + 0.06
const T_DECK = 0.36
const T_HEAD = 0.92

export const trundleBounds: ModelBounds = {
  frameWidth: TW,
  frameLength: TL + 0.08,
  headZ: -TL / 2 - 0.08,
  height: T_HEAD,
}

export function Trundle({ material, feature, reducedMotion }: ModelProps) {
  const drawer = useRef<THREE.Group>(null)
  const out = useEased(feature ? W * 0.95 : 0, reducedMotion)
  useFrame(() => {
    if (drawer.current) drawer.current.position.x = out.current
  })
  return (
    <group>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <Leg
            key={`${sx}${sz}`}
            position={[sx * (TW / 2 - 0.05), 0, sz * (TL / 2 - 0.05)]}
            height={T_DECK - 0.1}
            radius={0.03}
          />
        ))
      )}
      {/* Upholstered rails and a low headboard */}
      {[-1, 1].map((sx) => (
        <RoundedBox
          key={sx}
          args={[0.05, 0.12, TL]}
          radius={0.02}
          smoothness={3}
          position={[sx * (TW / 2 - 0.025), T_DECK - 0.04, 0]}
          material={material}
        />
      ))}
      <RoundedBox
        args={[TW + 0.02, T_HEAD - 0.1, 0.08]}
        radius={0.03}
        smoothness={4}
        position={[0, 0.1 + (T_HEAD - 0.1) / 2, -TL / 2 - 0.04]}
        material={material}
      />
      <mesh position={[0, T_DECK, 0]} material={slatMaterial}>
        <boxGeometry args={[W, 0.025, L]} />
      </mesh>
      <Bedding y={T_DECK + 0.012} depth={0.2} pillows={1} />

      {/* The trundle itself, on castors, tucked underneath */}
      <group ref={drawer}>
        <RoundedBox
          args={[W - 0.06, 0.1, L - 0.1]}
          radius={0.02}
          smoothness={3}
          position={[0, 0.08, 0]}
          material={material}
        />
        <RoundedBox
          args={[W - 0.1, 0.11, L - 0.14]}
          radius={0.04}
          smoothness={4}
          position={[0, 0.185, 0]}
          material={linenMaterial}
        />
      </group>
    </group>
  )
}

/* ── Fold-away: a metal frame that folds in half over its own mattress ── */

const FW = W + 0.06
const FL = L + 0.04
const DECK = 0.3

export const foldawayBounds: ModelBounds = {
  frameWidth: FW,
  frameLength: FL,
  headZ: -FL / 2,
  height: DECK + 0.16,
}

function Half({
  material,
  length,
  pillow,
}: {
  material: THREE.Material
  length: number
  pillow: boolean
}) {
  return (
    <group>
      {/* Tubular perimeter */}
      {[-1, 1].map((sx) => (
        <Unscaled key={sx} position={[sx * (FW / 2 - 0.015), 0, length / 2]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={material}>
            <cylinderGeometry args={[0.014, 0.014, length, 12]} />
          </mesh>
        </Unscaled>
      ))}
      <mesh position={[0, 0, length - 0.015]} rotation={[0, 0, Math.PI / 2]} material={material}>
        <cylinderGeometry args={[0.014, 0.014, FW, 12]} />
      </mesh>
      {/* Folding leg at the outer end */}
      {[-1, 1].map((sx) => (
        <Unscaled key={`leg${sx}`} position={[sx * (FW / 2 - 0.05), -DECK / 2, length - 0.12]}>
          <mesh material={material}>
            <cylinderGeometry args={[0.012, 0.012, DECK, 10]} />
          </mesh>
        </Unscaled>
      ))}
      <mesh position={[0, 0.01, length / 2]} material={slatMaterial}>
        <boxGeometry args={[W, 0.012, length - 0.03]} />
      </mesh>
      <RoundedBox
        args={[W - 0.02, 0.1, length - 0.03]}
        radius={0.035}
        smoothness={4}
        position={[0, 0.065, length / 2]}
        material={linenMaterial}
      />
      {pillow && (
        <RoundedBox
          args={[W * 0.55, 0.1, 0.34]}
          radius={0.045}
          smoothness={4}
          position={[0, 0.16, 0.26]}
          rotation={[-0.12, 0, 0]}
          material={linenMaterial}
        />
      )}
    </group>
  )
}

export function Foldaway({ material, feature, reducedMotion }: ModelProps) {
  const foot = useRef<THREE.Group>(null)
  // Engaged means folded in half, as it would be stored.
  const angle = useEased(feature ? -Math.PI * 0.94 : 0, reducedMotion, 2.6)
  useFrame(() => {
    if (foot.current) foot.current.rotation.x = angle.current
  })
  const half = FL / 2
  return (
    <group position={[0, DECK, 0]}>
      <group position={[0, 0, -half]}>
        <Half material={material} length={half} pillow />
      </group>
      {/* The foot half hinges at the middle, folding up and over the head half */}
      <group ref={foot} position={[0, 0.13, 0]}>
        <group position={[0, -0.13, 0]}>
          <Half material={material} length={half} pillow={false} />
        </group>
      </group>
      {/* Castors under the hinge */}
      {[-1, 1].map((sx) => (
        <Unscaled key={sx} position={[sx * (FW / 2 - 0.05), -DECK / 2, 0]}>
          <mesh material={material}>
            <cylinderGeometry args={[0.012, 0.012, DECK, 10]} />
          </mesh>
          <mesh position={[0, -DECK / 2 + 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, 0.02, 16]} />
            <meshStandardMaterial color="#1f1f1f" />
          </mesh>
        </Unscaled>
      ))}
    </group>
  )
}
