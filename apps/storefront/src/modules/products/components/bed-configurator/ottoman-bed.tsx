"use client"

import { Html, Line, RoundedBox } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"

import { BASE_SIZE, BED_SIZES, FabricFinish, bedFootprint } from "./bed-spec"

// Geometry is authored for a UK Double (135 × 190 cm mattress) in metres,
// then the whole bed is scaled on x/z to the chosen size. Every animated
// value (size, colour, lid angle) eases towards its target each frame, so
// changing an option glides rather than snaps.

const W = BASE_SIZE.width / 100
const L = BASE_SIZE.length / 100
const FW = W + 0.08 // outer frame width
const FL = L + 0.06 // outer frame length
const FEET = 0.05
const BASE_TOP = 0.33
const WALL = 0.04
const LID_OPEN = -0.62 // radians; foot end lifts on a head-end hinge
const HEADBOARD_TOP = 1.18
const CHANNELS = 7
// The hinge sits level with the mattress top, so the head end swings forward
// and clear of the headboard as the foot end lifts.
const HINGE_RISE = 0.29

/** A soft woven bump texture, drawn once on a canvas so nothing is fetched. */
function useWeaveTexture() {
  return useMemo(() => {
    if (typeof document === "undefined") return null
    const size = 128
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = size
    const ctx = canvas.getContext("2d")
    if (!ctx) return null
    ctx.fillStyle = "#808080"
    ctx.fillRect(0, 0, size, size)
    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 4) {
        const warp = ((x / 4 + y / 4) % 2 === 0 ? 30 : -30) + Math.random() * 24
        const v = Math.max(0, Math.min(255, 128 + warp))
        ctx.fillStyle = `rgb(${v},${v},${v})`
        ctx.fillRect(x, y, 4, 4)
      }
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(10, 10)
    texture.anisotropy = 4
    return texture
  }, [])
}

type Props = {
  finish: FabricFinish
  size: string
  storageOpen: boolean
  showDimensions: boolean
  reducedMotion: boolean
}

export default function OttomanBed({
  finish,
  size,
  storageOpen,
  showDimensions,
  reducedMotion,
}: Props) {
  const bed = useRef<THREE.Group>(null)
  const lid = useRef<THREE.Group>(null)
  const weave = useWeaveTexture()

  const fabric = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: finish.colour,
        roughness: 0.92,
        sheen: 1,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color(finish.sheen),
        bumpMap: weave ?? undefined,
        bumpScale: 0.35,
      }),
    // Created once; colour changes are eased in useFrame below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weave]
  )
  const targetColour = useMemo(() => new THREE.Color(finish.colour), [finish])
  const targetSheen = useMemo(() => new THREE.Color(finish.sheen), [finish])

  const mattress = BED_SIZES[size] ?? BASE_SIZE
  const targetScale = useMemo(
    () => ({ x: mattress.width / BASE_SIZE.width, z: mattress.length / BASE_SIZE.length }),
    [mattress]
  )

  useFrame((_, delta) => {
    const k = reducedMotion ? 1 : 1 - Math.exp(-6 * delta)
    if (bed.current) {
      bed.current.scale.x += (targetScale.x - bed.current.scale.x) * k
      bed.current.scale.z += (targetScale.z - bed.current.scale.z) * k
    }
    if (lid.current) {
      const target = storageOpen ? LID_OPEN : 0
      const lk = reducedMotion ? 1 : 1 - Math.exp(-3.5 * delta)
      lid.current.rotation.x += (target - lid.current.rotation.x) * lk
    }
    fabric.color.lerp(targetColour, k)
    fabric.sheenColor.lerp(targetSheen, k)
  })

  const footprint = bedFootprint(size)
  const channelWidth = (FW - 0.06) / CHANNELS

  return (
    <group ref={bed} scale={[targetScale.x, 1, targetScale.z]}>
      {/* Feet */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`${sx}${sz}`}
            position={[sx * (FW / 2 - 0.07), FEET / 2, sz * (FL / 2 - 0.07)]}
          >
            <cylinderGeometry args={[0.028, 0.022, FEET, 20]} />
            <meshStandardMaterial color="#3b2a1e" roughness={0.6} />
          </mesh>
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
          material={fabric}
        />
      ))}
      {[-1, 1].map((end) => (
        <RoundedBox
          key={`end${end}`}
          args={[FW - WALL * 2, BASE_TOP - FEET, WALL]}
          radius={0.014}
          smoothness={3}
          position={[0, FEET + (BASE_TOP - FEET) / 2, end * (FL / 2 - WALL / 2)]}
          material={fabric}
        />
      ))}
      <mesh position={[0, FEET + 0.012, 0]}>
        <boxGeometry args={[FW - WALL * 2, 0.012, FL - WALL * 2]} />
        <meshStandardMaterial color="#2c2b2a" roughness={1} />
      </mesh>

      {/* Lift-up platform, hinged at the head end, carrying the bedding */}
      <group ref={lid} position={[0, BASE_TOP + HINGE_RISE, -FL / 2 + WALL]}>
        <group position={[0, -HINGE_RISE, (FL - WALL) / 2]}>
          <RoundedBox
            args={[FW, 0.05, FL - WALL]}
            radius={0.018}
            smoothness={3}
            position={[0, 0.025, 0]}
            material={fabric}
          />
          {/* Mattress */}
          <RoundedBox
            args={[W, 0.24, L - 0.02]}
            radius={0.06}
            smoothness={5}
            position={[0, 0.05 + 0.12, 0.01]}
          >
            <meshStandardMaterial color="#efede8" roughness={0.95} />
          </RoundedBox>
          {/* Piping around the mattress edge */}
          <RoundedBox
            args={[W + 0.004, 0.012, L - 0.016]}
            radius={0.006}
            position={[0, 0.05 + 0.2, 0.01]}
          >
            <meshStandardMaterial color="#d9d5cc" roughness={0.9} />
          </RoundedBox>
          {/* Pillows */}
          {[-1, 1].map((side) => (
            <RoundedBox
              key={`pillow${side}`}
              args={[W / 2 - 0.1, 0.12, 0.38]}
              radius={0.055}
              smoothness={5}
              position={[side * (W / 4), 0.05 + 0.24 + 0.05, -L / 2 + 0.3]}
              rotation={[-0.18, 0, 0]}
            >
              <meshStandardMaterial color="#f7f5f0" roughness={0.97} />
            </RoundedBox>
          ))}
          {/* Clay throw across the foot of the bed */}
          <RoundedBox
            args={[W + 0.03, 0.03, 0.55]}
            radius={0.014}
            position={[0, 0.05 + 0.24 + 0.012, L / 2 - 0.42]}
          >
            <meshStandardMaterial color="#a5572f" roughness={0.98} />
          </RoundedBox>
        </group>
      </group>

      {/* Headboard: a backing panel with vertical upholstered channels */}
      <RoundedBox
        args={[FW + 0.02, HEADBOARD_TOP - FEET, 0.07]}
        radius={0.02}
        smoothness={3}
        position={[0, FEET + (HEADBOARD_TOP - FEET) / 2, -FL / 2 - 0.035]}
        material={fabric}
      />
      {Array.from({ length: CHANNELS }, (_, i) => (
        <RoundedBox
          key={`channel${i}`}
          args={[channelWidth - 0.008, 0.72, 0.05]}
          radius={0.022}
          smoothness={4}
          position={[
            -FW / 2 + 0.03 + channelWidth * (i + 0.5),
            HEADBOARD_TOP - 0.06 - 0.36,
            -FL / 2 + 0.02,
          ]}
          material={fabric}
        />
      ))}

      {showDimensions && (
        <group>
          <Line
            points={[
              [-FW / 2, 0.005, FL / 2 + 0.16],
              [FW / 2, 0.005, FL / 2 + 0.16],
            ]}
            color="#a5572f"
            lineWidth={1.5}
          />
          <Html
            position={[0, 0.005, FL / 2 + 0.16]}
            center
            className="pointer-events-none"
          >
            <span className="whitespace-nowrap rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-stone-800 shadow-sm ring-1 ring-black/10">
              {footprint.width} cm wide
            </span>
          </Html>
          <Line
            points={[
              [FW / 2 + 0.16, 0.005, -FL / 2 - 0.07],
              [FW / 2 + 0.16, 0.005, FL / 2],
            ]}
            color="#a5572f"
            lineWidth={1.5}
          />
          <Html
            position={[FW / 2 + 0.16, 0.005, 0]}
            center
            className="pointer-events-none"
          >
            <span className="whitespace-nowrap rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-stone-800 shadow-sm ring-1 ring-black/10">
              {footprint.length} cm long
            </span>
          </Html>
          <Line
            points={[
              [-FW / 2 - 0.14, 0, -FL / 2 - 0.035],
              [-FW / 2 - 0.14, HEADBOARD_TOP, -FL / 2 - 0.035],
            ]}
            color="#a5572f"
            lineWidth={1.5}
          />
          <Html
            position={[-FW / 2 - 0.14, HEADBOARD_TOP + 0.08, -FL / 2 - 0.035]}
            center
            className="pointer-events-none"
          >
            <span className="whitespace-nowrap rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-stone-800 shadow-sm ring-1 ring-black/10">
              {footprint.height} cm tall
            </span>
          </Html>
        </group>
      )}
    </group>
  )
}
