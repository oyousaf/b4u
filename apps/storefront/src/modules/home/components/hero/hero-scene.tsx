"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { MotionValue } from "motion/react"
import { useRef } from "react"
import * as THREE from "three"

import BedModel from "@modules/products/components/bed-configurator/bed-model"
import { Finish } from "@modules/products/components/bed-configurator/bed-spec"
import Studio from "@modules/products/components/bed-configurator/studio"

type Props = {
  progress: MotionValue<number>
  finish: Finish
  size: string
  storageOpen: boolean
  showDimensions: boolean
  reducedMotion: boolean
  active: boolean
  compact: boolean
}

const TARGET = new THREE.Vector3(0, 0.45, 0)

/**
 * Flies the camera round the bed as the page scrolls: from a three-quarter
 * view at the foot, round to the side and up, so the lifted storage reads.
 */
function CameraRig({
  progress,
  reducedMotion,
  compact,
}: {
  progress: MotionValue<number>
  reducedMotion: boolean
  compact: boolean
}) {
  const camera = useThree((s) => s.camera)
  const desired = useRef(new THREE.Vector3())

  useFrame(({ clock }, delta) => {
    const p = reducedMotion ? 0 : progress.get()
    const drift = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 0.25) * 0.06
    const azimuth = THREE.MathUtils.lerp(0.75, -0.65, p) + drift
    const radius = (compact ? 6.6 : 5.0) + p * 0.7
    const height = THREE.MathUtils.lerp(1.6, 2.6, p)
    desired.current.set(
      Math.sin(azimuth) * radius,
      height,
      Math.cos(azimuth) * radius
    )
    const k = reducedMotion ? 1 : 1 - Math.exp(-4 * delta)
    camera.position.lerp(desired.current, k)
    camera.lookAt(TARGET)
  })

  return null
}

export default function HeroScene({
  progress,
  finish,
  size,
  storageOpen,
  showDimensions,
  reducedMotion,
  active,
  compact,
}: Props) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ position: [3, 1.6, 3.6], fov: 30, near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden
    >
      <Studio reducedMotion={reducedMotion} />
      <BedModel
        kind="ottoman"
        handle="silver-ottoman"
        finish={finish}
        size={size}
        feature={storageOpen}
        showDimensions={showDimensions}
        reducedMotion={reducedMotion}
      />
      <CameraRig
        progress={progress}
        reducedMotion={reducedMotion}
        compact={compact}
      />
    </Canvas>
  )
}
