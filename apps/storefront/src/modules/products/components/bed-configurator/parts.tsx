"use client"

import { Html, Line, RoundedBox } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import {
  ReactNode,
  RefObject,
  createContext,
  useContext,
  useMemo,
  useRef,
} from "react"
import * as THREE from "three"

import { BASE_SIZE, BED_SIZES } from "./bed-spec"
import {
  footMaterial,
  linenMaterial,
  pillowMaterial,
  pipingMaterial,
  throwMaterial,
} from "./materials"

// Models are authored for a UK Double in metres and stretched on x/z to the
// chosen size. Round or fixed-width parts (legs, posts, slats) sit inside
// <Unscaled> so they move to the new corners without being squashed.

export const W = BASE_SIZE.width / 100
export const L = BASE_SIZE.length / 100

const ScaleContext = createContext<RefObject<THREE.Group | null> | null>(null)

/** Eases a ref'd value towards a target every frame. */
export function useEased(
  target: number,
  reducedMotion: boolean,
  rate = 3.5
) {
  const value = useRef(target)
  useFrame((_, delta) => {
    const k = reducedMotion ? 1 : 1 - Math.exp(-rate * delta)
    value.current += (target - value.current) * k
  })
  return value
}

export function ScaleRoot({
  size,
  reducedMotion,
  children,
}: {
  size: string
  reducedMotion: boolean
  children: ReactNode
}) {
  const ref = useRef<THREE.Group>(null)
  const mattress = BED_SIZES[size] ?? BASE_SIZE
  const target = useMemo(
    () => ({
      x: mattress.width / BASE_SIZE.width,
      z: mattress.length / BASE_SIZE.length,
    }),
    [mattress]
  )

  useFrame((_, delta) => {
    const g = ref.current
    if (!g) return
    const k = reducedMotion ? 1 : 1 - Math.exp(-6 * delta)
    g.scale.x += (target.x - g.scale.x) * k
    g.scale.z += (target.z - g.scale.z) * k
  })

  return (
    <ScaleContext.Provider value={ref}>
      <group ref={ref} scale={[target.x, 1, target.z]}>
        {children}
      </group>
    </ScaleContext.Provider>
  )
}

/** Keeps its children at true size inside a stretched <ScaleRoot>. */
export function Unscaled({
  position,
  children,
}: {
  position?: [number, number, number]
  children: ReactNode
}) {
  const root = useContext(ScaleContext)
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const s = root?.current?.scale
    if (s && ref.current) ref.current.scale.set(1 / s.x, 1, 1 / s.z)
  })
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  )
}

export function Leg({
  position,
  height,
  radius = 0.026,
  material = footMaterial,
}: {
  position: [number, number, number]
  height: number
  radius?: number
  material?: THREE.Material
}) {
  return (
    <Unscaled position={[position[0], position[1] + height / 2, position[2]]}>
      <mesh material={material}>
        <cylinderGeometry args={[radius, radius * 0.8, height, 20]} />
      </mesh>
    </Unscaled>
  )
}

/** Mattress, pillows and a clay throw, sitting on a platform at `y`. */
export function Bedding({
  y,
  z = 0,
  width = W,
  length = L,
  depth = 0.24,
  pillows = 2,
}: {
  y: number
  z?: number
  width?: number
  length?: number
  depth?: number
  pillows?: number
}) {
  const top = y + depth
  return (
    <group position={[0, 0, z]}>
      <RoundedBox
        args={[width, depth, length - 0.02]}
        radius={Math.min(0.06, depth / 2 - 0.005)}
        smoothness={5}
        position={[0, y + depth / 2, 0]}
        material={linenMaterial}
      />
      <RoundedBox
        args={[width + 0.004, 0.012, length - 0.016]}
        radius={0.006}
        position={[0, y + depth * 0.83, 0]}
        material={pipingMaterial}
      />
      {Array.from({ length: pillows }, (_, i) => {
        const span = width / pillows
        return (
          <RoundedBox
            key={i}
            args={[span - 0.1, 0.12, 0.38]}
            radius={0.055}
            smoothness={5}
            position={[-width / 2 + span * (i + 0.5), top + 0.05, -length / 2 + 0.3]}
            rotation={[-0.18, 0, 0]}
            material={pillowMaterial}
          />
        )
      })}
      <RoundedBox
        args={[width + 0.03, 0.03, Math.min(0.55, length * 0.3)]}
        radius={0.014}
        position={[0, top + 0.012, length / 2 - 0.42]}
        material={throwMaterial}
      />
    </group>
  )
}

function Label({
  position,
  children,
}: {
  position: [number, number, number]
  children: ReactNode
}) {
  return (
    <Html position={position} center className="pointer-events-none">
      <span className="whitespace-nowrap rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-stone-800 shadow-sm ring-1 ring-black/10">
        {children}
      </span>
    </Html>
  )
}

/** Measuring lines with labels: width along the foot, length down the side. */
export function Dimensions({
  frameWidth,
  frameLength,
  headZ,
  height,
  footprint,
}: {
  frameWidth: number
  frameLength: number
  headZ: number
  height: number
  footprint: { width: number; length: number; height: number }
}) {
  const footZ = headZ + frameLength
  const side = frameWidth / 2 + 0.16
  const front = footZ + 0.16
  const colour = "#a5572f"
  return (
    <group>
      <Line
        points={[
          [-frameWidth / 2, 0.005, front],
          [frameWidth / 2, 0.005, front],
        ]}
        color={colour}
        lineWidth={1.5}
      />
      <Label position={[0, 0.005, front]}>{footprint.width} cm wide</Label>
      <Line
        points={[
          [side, 0.005, headZ],
          [side, 0.005, footZ],
        ]}
        color={colour}
        lineWidth={1.5}
      />
      <Label position={[side, 0.005, (headZ + footZ) / 2]}>
        {footprint.length} cm long
      </Label>
      <Line
        points={[
          [-side, 0, headZ],
          [-side, height, headZ],
        ]}
        color={colour}
        lineWidth={1.5}
      />
      <Label position={[-side, height + 0.08, headZ]}>
        {footprint.height} cm tall
      </Label>
    </group>
  )
}
