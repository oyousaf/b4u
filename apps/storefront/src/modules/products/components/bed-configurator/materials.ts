"use client"

import { useFrame } from "@react-three/fiber"
import { useMemo } from "react"
import * as THREE from "three"

import { Finish } from "./bed-spec"

// Materials are created once per bed and eased towards each new finish, so a
// colour change glides instead of snapping. Textures are drawn on canvases at
// runtime: nothing is downloaded.

function canvasTexture(
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  repeat: [number, number]
) {
  if (typeof document === "undefined") return null
  const size = 256
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  draw(ctx, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(...repeat)
  texture.anisotropy = 4
  return texture
}

const weave = () =>
  canvasTexture((ctx, size) => {
    ctx.fillStyle = "#808080"
    ctx.fillRect(0, 0, size, size)
    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 4) {
        const v = 128 + ((x / 4 + y / 4) % 2 === 0 ? 30 : -30) + Math.random() * 24
        ctx.fillStyle = `rgb(${v},${v},${v})`
        ctx.fillRect(x, y, 4, 4)
      }
    }
  }, [10, 10])

/** Wood grain as a greyscale map, multiplied over the finish colour. */
const grain = () =>
  canvasTexture((ctx, size) => {
    ctx.fillStyle = "#e6e6e6"
    ctx.fillRect(0, 0, size, size)
    for (let i = 0; i < 70; i++) {
      const y = Math.random() * size
      const shade = 150 + Math.random() * 80
      ctx.strokeStyle = `rgba(${shade},${shade},${shade},0.55)`
      ctx.lineWidth = 0.6 + Math.random() * 2.2
      ctx.beginPath()
      ctx.moveTo(0, y)
      for (let x = 0; x <= size; x += 16) {
        ctx.lineTo(x, y + Math.sin(x / 40 + i) * 3 + Math.random() * 1.5)
      }
      ctx.stroke()
    }
  }, [1, 3])

function build(finish: Finish, map: THREE.Texture | null) {
  switch (finish.material) {
    case "wood":
      return new THREE.MeshPhysicalMaterial({
        color: finish.colour,
        map: map ?? undefined,
        roughness: 0.55,
        clearcoat: 0.25,
        clearcoatRoughness: 0.6,
      })
    case "metal":
      return new THREE.MeshStandardMaterial({
        color: finish.colour,
        metalness: 0.85,
        roughness: 0.38,
      })
    default:
      return new THREE.MeshPhysicalMaterial({
        color: finish.colour,
        roughness: finish.material === "velvet" ? 0.75 : 0.92,
        sheen: 1,
        sheenRoughness: finish.material === "velvet" ? 0.3 : 0.55,
        sheenColor: new THREE.Color(finish.sheen),
        bumpMap: map ?? undefined,
        bumpScale: finish.material === "velvet" ? 0.08 : 0.35,
      })
  }
}

/**
 * The bed's main material. Swapping between material kinds (say oak to a
 * sleigh in velvet) rebuilds it; within a kind, the colour eases across.
 */
export function useFinishMaterial(finish: Finish, reducedMotion: boolean) {
  const kind = finish.material
  const map = useMemo(
    () => (kind === "wood" ? grain() : kind === "metal" ? null : weave()),
    [kind]
  )
  const material = useMemo(
    () => build(finish, map),
    // Rebuilt only when the kind of material changes; colour eases below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kind, map]
  )
  const target = useMemo(() => new THREE.Color(finish.colour), [finish])
  const targetSheen = useMemo(() => new THREE.Color(finish.sheen), [finish])

  useFrame((_, delta) => {
    const k = reducedMotion ? 1 : 1 - Math.exp(-6 * delta)
    material.color.lerp(target, k)
    if ("sheenColor" in material && material.sheenColor) {
      ;(material.sheenColor as THREE.Color).lerp(targetSheen, k)
    }
  })

  return material
}

/** Dark timber for feet and turned legs. */
export const footMaterial = new THREE.MeshStandardMaterial({
  color: "#3b2a1e",
  roughness: 0.6,
})

export const linenMaterial = new THREE.MeshStandardMaterial({
  color: "#efede8",
  roughness: 0.95,
})

export const pillowMaterial = new THREE.MeshStandardMaterial({
  color: "#f7f5f0",
  roughness: 0.97,
})

export const throwMaterial = new THREE.MeshStandardMaterial({
  color: "#a5572f",
  roughness: 0.98,
})

export const pipingMaterial = new THREE.MeshStandardMaterial({
  color: "#d9d5cc",
  roughness: 0.9,
})

export const feltMaterial = new THREE.MeshStandardMaterial({
  color: "#2c2b2a",
  roughness: 1,
})

export const slatMaterial = new THREE.MeshStandardMaterial({
  color: "#c9a77c",
  roughness: 0.7,
})
