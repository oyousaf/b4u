"use client"

import { ContactShadows, Environment, Lightformer } from "@react-three/drei"

/** Soft studio lighting from in-scene light panels (no HDR download), plus a contact shadow. */
export default function Studio({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 5, 2.5]} intensity={1.4} />
      <directionalLight position={[-4, 2.5, -1]} intensity={0.35} />
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2.2} position={[0, 4, 1]} rotation-x={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer intensity={1.1} position={[-4, 1.5, 2]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} />
        <Lightformer
          intensity={0.8}
          color="#f4ddd1"
          position={[4, 1, -2]}
          rotation-y={-Math.PI / 2}
          scale={[4, 2, 1]}
        />
      </Environment>
      <ContactShadows
        position={[0, 0, 0]}
        opacity={0.5}
        scale={7}
        blur={2.6}
        far={1.8}
        resolution={512}
        frames={reducedMotion ? 1 : Infinity}
      />
    </>
  )
}
