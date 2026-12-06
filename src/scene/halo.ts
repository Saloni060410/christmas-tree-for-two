import { CanvasTexture, SRGBColorSpace } from 'three'

let texture: CanvasTexture | null = null

/** Soft radial glow used behind wish ornaments. Built once and shared. */
export function getHaloTexture(): CanvasTexture {
  if (texture) return texture
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,0.95)')
  g.addColorStop(0.35, 'rgba(255,255,255,0.35)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

let ring: CanvasTexture | null = null

/** Flat double circle in yellow, used for the empty spots on the tree. Built once and shared. */
export function getRingTexture(): CanvasTexture {
  if (ring) return ring
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.strokeStyle = '#f5c518'
  ctx.lineWidth = 6
  for (const r of [56, 34]) {
    ctx.beginPath()
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ring = new CanvasTexture(canvas)
  ring.colorSpace = SRGBColorSpace
  return ring
}
