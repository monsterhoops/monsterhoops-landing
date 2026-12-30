'use client'
import { useEffect, useState } from 'react'

/** 메뉴 가장자리에서 뒤 그림이 휘어 보이는 유리. 크롬 계열에서만 되고, 사파리는 흐린 유리로 보여요. */
export function Glass() {
  const [map, setMap] = useState('')
  useEffect(() => {
    if (!('userAgentData' in navigator) || matchMedia('(prefers-reduced-transparency: reduce)').matches) return
    const w = 275, h = 62, r = 31, band = 17, c = document.createElement('canvas')
    c.width = w; c.height = h
    const g = c.getContext('2d')
    if (!g) return
    const d = g.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + .5, py = y + .5
      const cx = Math.min(Math.max(px, r), w - r), dx = px - cx, dy = py - r, len = Math.hypot(dx, dy) || 1
      const edge = r - len, m = edge < band ? (1 - Math.max(0, edge) / band) ** 2 : 0, i = (y * w + x) * 4
      d.data[i] = 128 - (dx / len) * m * 127; d.data[i + 1] = 128 - (dy / len) * m * 127; d.data[i + 2] = 128; d.data[i + 3] = 255
    }
    g.putImageData(d, 0, 0)
    setMap(c.toDataURL())
    document.documentElement.classList.add('lens')
  }, [])
  if (!map) return null
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <filter id="lens" x="0" y="0" width="275" height="62" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feImage href={map} x="0" y="0" width="275" height="62" result="m" preserveAspectRatio="none" />
        <feDisplacementMap in="SourceGraphic" in2="m" scale="46" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  )
}
