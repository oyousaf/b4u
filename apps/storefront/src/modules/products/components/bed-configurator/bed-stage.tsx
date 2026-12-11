"use client"

import { OrbitControls } from "@react-three/drei"
import { Canvas } from "@react-three/fiber"
import { ComponentRef, useEffect, useRef, useState } from "react"

import BedModel, { BedModelProps } from "./bed-model"
import Studio from "./studio"

export type BedStageProps = {
  model: BedModelProps
  active: boolean
  resetSignal: number
  onInteract: () => void
  autoRotate: boolean
}

export default function BedStage({
  model,
  active,
  resetSignal,
  onInteract,
  autoRotate,
}: BedStageProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const tall = model.kind === "bunk"

  useEffect(() => {
    if (resetSignal > 0) controls.current?.reset()
  }, [resetSignal])

  // Portrait stages (phones) need the camera further back to fit a super king.
  const [cameraPosition] = useState<[number, number, number]>(() => {
    const portrait = window.innerWidth < 640
    const position: [number, number, number] = portrait ? [4.6, 2.7, 5.1] : [3.2, 1.85, 3.5]
    return tall ? [position[0] * 1.15, position[1] * 1.2, position[2] * 1.15] : position
  })

  return (
    <Canvas
      // Paused while scrolled out of view so it costs nothing off-screen.
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ position: cameraPosition, fov: 30, near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden
    >
      <Studio reducedMotion={model.reducedMotion} />
      <BedModel {...model} />
      <OrbitControls
        ref={controls}
        makeDefault
        target={[0, tall ? 0.8 : 0.5, 0]}
        enablePan={false}
        enableDamping
        minDistance={2.6}
        maxDistance={9}
        minPolarAngle={0.35}
        maxPolarAngle={1.45}
        autoRotate={autoRotate && !model.reducedMotion}
        autoRotateSpeed={0.55}
        onStart={onInteract}
      />
    </Canvas>
  )
}
