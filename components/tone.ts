/**
 * 유리 메뉴 아래에 어두운 사진이 지나가면 유리도 어둡게 바꿔요.
 * 애플 기기의 유리가 하는 일이에요. (color.md, Liquid Glass color)
 */
type Lum = { d: Uint8ClampedArray; w: number; h: number } | null
const seen = new WeakMap<HTMLImageElement, Lum>()

function read(img: HTMLImageElement): Lum {
  if (!img.complete || !img.naturalWidth) return null
  if (seen.has(img)) return seen.get(img)!
  let out: Lum = null
  try {
    const c = document.createElement('canvas'); c.width = 10; c.height = 12
    const g = c.getContext('2d')!
    g.drawImage(img, 0, 0, 10, 12)
    out = { d: g.getImageData(0, 0, 10, 12).data, w: 10, h: 12 }
  } catch { /* 그림을 읽을 수 없으면 밝은 유리로 둬요 */ }
  seen.set(img, out)
  return out
}

function dark(x: number, y: number, screen: Element): boolean {
  const el = document.elementsFromPoint(x, y).find(e => screen.contains(e) && e.closest('.scr,.art') && !e.closest('.ghost'))
  if (!el) return false
  if (el.closest('[data-dark]')) return true
  const box = el.closest('.card,.hero')
  if (!box) return false
  const cap = box.querySelector('.cap')!.getBoundingClientRect()
  if (y > cap.top + 60) return true
  const img = box.querySelector<HTMLImageElement>('.pic')!, p = read(img)
  if (!p) return false
  const r = img.getBoundingClientRect()
  const u = Math.min(p.w - 1, Math.max(0, Math.floor(((x - r.left) / r.width) * p.w))), v = Math.min(p.h - 1, Math.max(0, Math.floor(((y - r.top) / r.height) * p.h)))
  const i = (v * p.w + u) * 4
  return p.d[i] * .299 + p.d[i + 1] * .587 + p.d[i + 2] * .114 < 118
}

export function tone(screen: HTMLElement) {
  if (typeof document.elementsFromPoint !== 'function') return
  const b = screen.getBoundingClientRect()
  const pick = (q: string) => {
    const r = screen.querySelector(q)?.getBoundingClientRect()
    if (!r) return false
    const y = Math.min(b.bottom - 2, r.top + r.height / 2)
    return [.15, .5, .85].filter(k => dark(r.left + r.width * k, y, screen)).length >= 2
  }
  screen.dataset.top = pick('.top') ? 'dark' : 'light'
  screen.dataset.dock = pick('.tabs') ? 'dark' : 'light'
}
