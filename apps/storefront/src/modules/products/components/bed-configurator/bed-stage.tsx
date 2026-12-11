"use client"

import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
} from "@react-three/drei"
import { Canvas } from "@react-three/fiber"
import { ComponentRef, useEffect, useRef, useState } from "react"

import { FabricFinish } from "./bed-spec"
import OttomanBed from "./ottoman-bed"

export type BedStageProps = {
  finish: FabricFinish
  size: string
  storageOpen: boolean
  showDimensions: boolean
  reducedMotion: boolean
  active: boolean
  resetSignal: number
  onInteract: () => void
  autoRotate: boolean
}

export default function BedStage({
  finish,
  size,
  storageOpen,
  showDimensions,
  reducedMotion,
  active,
  resetSignal,
  onInteract,
  autoRotate,
}: BedStageProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)

  useEffect(() => {
    if (resetSignal > 0) controls.current?.reset()
  }, [resetSignal])

  // Portrait stages (phones) need the camera further back to fit a super king.
  const [cameraPosition] = useState<[number, number, number]>(() => {
    const portrait = window.innerWidth < 640
    return portrait ? [4.6, 2.7, 5.1] : [3.2, 1.85, 3.5]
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
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 5, 2.5]} intensity={1.4} />
      <directionalLight position={[-4, 2.5, -1]} intensity={0.35} />

      {/* Studio lighting built from in-scene light panels: no HDR download. */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          intensity={2.2}
          position={[0, 4, 1]}
          rotation-x={Math.PI / 2}
          scale={[6, 3, 1]}
        />
        <Lightformer
          intensity={1.1}
          position={[-4, 1.5, 2]}
          rotation-y={Math.PI / 2}
          scale={[4, 2, 1]}
        />
        <Lightformer
          intensity={0.8}
          color="#f4ddd1"
          position={[4, 1, -2]}
          rotation-y={-Math.PI / 2}
          scale={[4, 2, 1]}
        />
      </Environment>

      <OttomanBed
        finish={finish}
        size={size}
        storageOpen={storageOpen}
        showDimensions={showDimensions}
        reducedMotion={reducedMotion}
      />

      <ContactShadows
        position={[0, 0, 0]}
        opacity={0.5}
        scale={7}
        blur={2.6}
        far={1.6}
        resolution={512}
        frames={reducedMotion ? 1 : Infinity}
      />

      <OrbitControls
        ref={controls}
        makeDefault
        target={[0, 0.5, 0]}
        enablePan={false}
        enableDamping
        minDistance={2.6}
        maxDistance={8}
        minPolarAngle={0.35}
        maxPolarAngle={1.45}
        autoRotate={autoRotate && !reducedMotion}
        autoRotateSpeed={0.55}
        onStart={onInteract}
      />
    </Canvas>
  )
}
