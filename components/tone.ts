/**
 * 유리 메뉴 아래에 어두운 사진이 지나가면 유리도 어둡게 바꿔요.
 * 애플 기기의 유리가 하는 일이에요. (color.md, Liquid Glass color)
 */
import { isWide } from './wide'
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

/** 그 자리에 있는 그림의 밝기(0~255). 그림이 아니면 null이에요. */
function light(x: number, y: number, screen: Element): number | null {
  const el = document.elementsFromPoint(x, y).find(e => screen.contains(e) && e.closest('.scr,.art') && !e.closest('.ghost'))
  if (!el) return null
  if (el.closest('[data-dark]')) return 20
  const box = el.closest('.card,.hero')
  if (!box) return el.closest('.stagebox,.ban,.fig,.row img,.end img') ? 200 : null
  const cap = box.querySelector('.cap')!.getBoundingClientRect()
  /* 넓은 화면의 글 머리와 표지는 왼쪽이 글자 칸, 오른쪽이 사진이에요 */
  if (isWide() && box.matches('.hero,.cover') ? x < cap.right - 90 : y > cap.top + 60) return 40
  const img = box.querySelector<HTMLImageElement>('.pic')!, p = read(img)
  if (!p) return 200
  const r = img.getBoundingClientRect()
  const u = Math.min(p.w - 1, Math.max(0, Math.floor(((x - r.left) / r.width) * p.w))), v = Math.min(p.h - 1, Math.max(0, Math.floor(((y - r.top) / r.height) * p.h)))
  const i = (v * p.w + u) * 4
  return p.d[i] * .299 + p.d[i + 1] * .587 + p.d[i + 2] * .114
}

export function tone(screen: HTMLElement) {
  if (typeof document.elementsFromPoint !== 'function') return
  const b = screen.getBoundingClientRect(), lit: string[] = []
  const pick = (name: string, q: string) => {
    const r = screen.querySelector(q)?.getBoundingClientRect()
    if (!r) return 'light'
    const seen = [.2, .5, .8].flatMap(h => [.08, .29, .5, .71, .92].map(k => light(r.left + r.width * k, Math.min(b.bottom - 2, r.top + r.height * h), screen)))
    if (seen.some(v => v !== null && v > 70)) lit.push(name)
    const mid = seen.slice(5, 10)
    return [mid[0], mid[2], mid[4]].filter(v => v !== null && v < 118).length >= 2 ? 'dark' : 'light'
  }
  screen.dataset.top = pick('top', '.top')
  screen.dataset.dock = pick('dock', '.tabs')
  screen.dataset.lit = lit.join(' ')
}
