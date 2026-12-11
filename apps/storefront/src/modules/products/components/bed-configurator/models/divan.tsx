"use client"

import { RoundedBox } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"

import { feltMaterial } from "../materials"
import { Bedding, L, Unscaled, W, useEased } from "../parts"
import { ModelBounds, ModelProps } from "./types"

const FW = W + 0.06
const FL = L + 0.04
const CASTOR = 0.04
const BASE_TOP = 0.4
const HEAD_TOP = 1.06

export const divanBounds: ModelBounds = {
  frameWidth: FW,
  frameLength: FL + 0.09,
  headZ: -FL / 2 - 0.09,
  height: HEAD_TOP,
}

export const kidsBounds: ModelBounds = { ...divanBounds, height: 0.98 }

const brass = new THREE.MeshStandardMaterial({
  color: "#b9975b",
  metalness: 0.9,
  roughness: 0.35,
})

function Drawer({
  z,
  open,
  material,
  reducedMotion,
}: {
  z: number
  open: boolean
  material: THREE.Material
  reducedMotion: boolean
}) {
  const ref = useRef<THREE.Group>(null)
  const slide = useEased(open ? 0.42 : 0, reducedMotion)
  useFrame(() => {
    if (ref.current) ref.current.position.x = FW / 2 + slide.current
  })
  return (
    <group ref={ref} position={[FW / 2, 0.24, z]}>
      {/* Drawer box, seen only once it slides out */}
      <mesh position={[-0.22, -0.01, 0]} material={feltMaterial}>
        <boxGeometry args={[0.42, 0.2, 0.58]} />
      </mesh>
      <RoundedBox
        args={[0.025, 0.24, 0.64]}
        radius={0.01}
        smoothness={3}
        position={[0.012, 0, 0]}
        material={material}
      />
      <Unscaled position={[0.03, 0.04, 0]}>
        <mesh material={brass} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.16, 12]} />
        </mesh>
      </Unscaled>
    </group>
  )
}

/** Deep-buttoned headboard on struts, standing behind a divan base. */
function ButtonedHeadboard({
  material,
  arch,
}: {
  material: THREE.Material
  arch: boolean
}) {
  const z = -FL / 2 - 0.05
  const height = arch ? 0.58 : HEAD_TOP - 0.44
  const centre = (arch ? 0.98 : HEAD_TOP) - height / 2
  const archGeometry = useMemo(() => {
    // A panel whose top corners round into a soft arch, extruded to depth.
    const hw = (FW + 0.02) / 2
    const r = 0.3
    const shape = new THREE.Shape()
    shape.moveTo(-hw, 0)
    shape.lineTo(hw, 0)
    shape.lineTo(hw, height - r)
    shape.quadraticCurveTo(hw, height, hw - r, height)
    shape.lineTo(-hw + r, height)
    shape.quadraticCurveTo(-hw, height, -hw, height - r)
    shape.closePath()
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 4,
      curveSegments: 24,
    })
    geometry.translate(0, 0, -0.03)
    return geometry
  }, [height])
  return (
    <group>
      {arch ? (
        <mesh geometry={archGeometry} position={[0, centre - height / 2, z]} material={material} />
      ) : (
        <RoundedBox
          args={[FW + 0.02, height, 0.08]}
          radius={0.025}
          smoothness={4}
          position={[0, centre, z]}
          material={material}
        />
      )}
      {!arch &&
        [0.62, 0.86].flatMap((y, row) =>
          Array.from({ length: 6 }, (_, i) => (
            <Unscaled
              key={`${row}-${i}`}
              position={[-FW / 2 + 0.16 + ((FW - 0.32) / 5) * i + (row ? 0 : 0.04), y, z + 0.042]}
            >
              <mesh material={material}>
                <sphereGeometry args={[0.013, 12, 8]} />
              </mesh>
            </Unscaled>
          ))
        )}
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[s * (FW / 2 - 0.12), (centre - height / 2) / 2, z]}
          material={material}
        >
          <boxGeometry args={[0.05, centre - height / 2, 0.03]} />
        </mesh>
      ))}
    </group>
  )
}

export function DivanBase({
  material,
  top = BASE_TOP,
}: {
  material: THREE.Material
  top?: number
}) {
  return (
    <group>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <Unscaled key={`${sx}${sz}`} position={[sx * (FW / 2 - 0.08), CASTOR / 2, sz * (FL / 2 - 0.08)]}>
            <mesh>
              <sphereGeometry args={[CASTOR / 2, 16, 12]} />
              <meshStandardMaterial color="#1f1f1f" roughness={0.5} />
            </mesh>
          </Unscaled>
        ))
      )}
      <RoundedBox
        args={[FW, top - CASTOR, FL]}
        radius={0.03}
        smoothness={4}
        position={[0, CASTOR + (top - CASTOR) / 2, 0]}
        material={material}
      />
    </group>
  )
}

export default function Divan({
  material,
  feature,
  drawers,
  reducedMotion,
  kids = false,
}: ModelProps & { kids?: boolean }) {
  return (
    <group>
      <DivanBase material={material} />
      {drawers &&
        [-0.36, 0.36].map((z) => (
          <Drawer
            key={z}
            z={z}
            open={feature}
            material={material}
            reducedMotion={reducedMotion}
          />
        ))}
      <ButtonedHeadboard material={material} arch={kids} />
      <Bedding y={BASE_TOP} pillows={kids ? 1 : 2} />
    </group>
  )
}
