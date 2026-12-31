/** 휴대폰 사진을 홈페이지 크기로 줄여요. 다시 그리기 때문에 찍은 곳 같은 숨은 정보는 남지 않아요. */
export async function read(file: Blob): Promise<HTMLImageElement> {
  const i = new Image(), u = URL.createObjectURL(file)
  i.src = u
  try { await i.decode() } catch { URL.revokeObjectURL(u); throw new Error('이 사진은 여기서 열리지 않아요. 아이폰 사진(HEIC)이면 아이폰에서 넣거나, JPEG로 바꿔서 넣어 주세요.') }
  return i
}
export type Box = { x: number; y: number; w: number; h: number }
const canvas = (i: HTMLImageElement, b: Box, w: number, h: number) => {
  const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h)
  const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height)
  g.drawImage(i, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height); return c
}
const jpg = (c: HTMLCanvasElement, q = .84) => new Promise<Blob>((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('사진을 만들지 못했어요. 다른 사진으로 해 주세요.')), 'image/jpeg', q))
/** 본문 사진. 긴 쪽 1800까지 */
export function shrink(i: HTMLImageElement) {
  const k = Math.min(1, 1800 / Math.max(i.naturalWidth, i.naturalHeight))
  return jpg(canvas(i, { x: 0, y: 0, w: i.naturalWidth, h: i.naturalHeight }, i.naturalWidth * k, i.naturalHeight * k))
}
/** 표지 사진. 가로 5, 세로 6으로 자르고 아래쪽 색을 뽑아요 */
export const RATIO = 5 / 6
export async function crop(i: HTMLImageElement, b: Box) {
  const w = Math.min(1200, b.w)
  return { blob: await jpg(canvas(i, b, w, w / RATIO)), color: tint(i, b) }
}
const lum = (c: number[]) => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b }
/** 흰 글자가 잘 읽히는(6:1 이상) 어두운 색이 될 때까지 낮춰요 */
export function deep(c: number[]): string {
  let k = 1; while (1.05 / (lum(c.map(v => v * k)) + .05) < 6 && k > .02) k -= .02
  return '#' + c.map(v => Math.round(v * k).toString(16).padStart(2, '0')).join('')
}
export function tint(i: HTMLImageElement, b: Box): string {
  const d = canvas(i, { ...b, y: b.y + b.h * .55, h: b.h * .45 }, 12, 6).getContext('2d')!.getImageData(0, 0, 12, 6).data
  const s = [0, 0, 0]; let n = 0
  /* 회색보다 색이 있는 점에 무게를 더 줘요 */
  for (let p = 0; p < d.length; p += 4) { const k = 1 + (Math.max(d[p], d[p + 1], d[p + 2]) - Math.min(d[p], d[p + 1], d[p + 2])) / 24; n += k; for (let j = 0; j < 3; j++) s[j] += d[p + j] * k }
  return deep(s.map(v => v / n))
}
export const whole = (i: HTMLImageElement): Box => {
  const W = i.naturalWidth, H = i.naturalHeight, w = Math.min(W, H * RATIO), h = w / RATIO
  return { x: (W - w) / 2, y: Math.max(0, (H - h) * .4), w, h }
}
