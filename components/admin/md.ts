/**
 * 글 파일(마크다운)과 편집 화면(HTML) 사이를 오가요.
 * 쓰는 사람은 별표 같은 기호를 볼 일이 없고, 저장되는 글은 지금 홈페이지의 글 파일과 같은 모양이에요.
 * 쓸 수 있는 것: 문단, 굵게, 링크, 강조 한 줄, 목록, 사진, 움직이는 그림.
 */
import { img } from '../paths'

export const DRILLS: Record<string, string> = { spacing: '5아웃 스페이싱', crossover: '크로스오버 높이', distance: '슛 거리' }
const h = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/* ── 글 파일 → 화면 ── */
function inline(t: string): string {
  let o = '', i = 0, bold = false
  while (i < t.length) {
    if (t[i] === '\\' && t[i + 1] === '\n') { o += '<br>'; i += 2; while (t[i] === ' ') i++; continue }
    if (t[i] === '\\' && /[!-/:-@[-`{-~]/.test(t[i + 1] ?? '')) { o += h(t[i + 1]); i += 2; continue }
    if (t.startsWith('**', i)) { o += bold ? '</strong>' : '<strong>'; bold = !bold; i += 2; continue }
    const a = t[i] === '[' && /^\[((?:\\.|[^\]\\])*)\]\(([^()\s]+)\)/.exec(t.slice(i))
    if (a) { o += `<a href="${h(a[2])}">${inline(a[1])}</a>`; i += a[0].length; continue }
    if (t[i] === '\n') { o += ' '; i++; continue }
    o += h(t[i++])
  }
  return o + (bold ? '</strong>' : '')
}
const unesc = (t: string) => t.replace(/\\([!-/:-@[-`{-~])/g, '$1')
export const figure = (name: string, cap = '') => `<figure data-img="${h(name)}" data-cap="${h(cap)}" contenteditable="false"><button type="button" data-fig><img src="${h(img(name))}" alt=""><span>${h(cap) || '설명 넣기'}</span></button></figure>`
export const drill = (name: string) => `<figure data-drill="${h(name)}" contenteditable="false"><button type="button" data-fig><b>${h(DRILLS[name] ?? name)}</b><span>움직이는 그림</span></button></figure>`
export function toHtml(md: string): string {
  return md.trim().split(/\n{2,}/).filter(Boolean).map(b => {
    let m
    if ((m = /^\{\{(\w+)\}\}$/.exec(b))) return drill(m[1])
    if ((m = /^!\[((?:\\.|[^\]\\])*)\]\(([\w.-]+)\)$/.exec(b))) return figure(m[2], unesc(m[1]))
    if (/^> ?/.test(b)) return `<blockquote>${inline(b.replace(/^> ?/gm, ''))}</blockquote>`
    if (/^- /.test(b)) return `<ul>${b.split(/\n(?=- )/).map(l => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`
    if (/^\d+\. /.test(b)) return `<ol>${b.split(/\n(?=\d+\. )/).map(l => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`
    return `<p>${inline(b)}</p>`
  }).join('') || '<p><br></p>'
}

/* ── 화면 → 글 파일 ── */
type Run = { t: string; b: boolean; a: string }
const esc = (t: string) => t.replace(/[\\`*_[\]<>&{}~]/g, '\\$&')
const isBold = (e: HTMLElement) => /^(B|STRONG)$/.test(e.tagName) || +e.style?.fontWeight >= 600 || e.style?.fontWeight === 'bold'
export const okLink = (u: string) => /^(https?:\/\/|\/(?!\/)|mailto:|tel:)[^\s()<>\\]+$/i.test(u)
function runs(n: Node, b: boolean, a: string, out: Run[]) {
  for (const c of n.childNodes) {
    if (c.nodeType === 3) out.push({ t: (c.nodeValue ?? '').replace(/[\n\t ]+/g, ' ').replace(/[\u200b\ufeff]/g, '').replace(/\u00a0/g, ' '), b, a })
    else if (c.nodeType === 1) {
      const e = c as HTMLElement
      if (e.tagName === 'BR') out.push({ t: '\n', b: false, a: '' })
      else if (e.tagName === 'FIGURE') continue
      else runs(e, b || isBold(e), e.tagName === 'A' && okLink(e.getAttribute('href') ?? '') ? e.getAttribute('href')! : a, out)
    }
  }
}
const SP = /\s/, PU = /[\p{P}\p{S}]/u
/**
 * 굵게 표시가 화면에서 정말 굵게 나오게 다듬어요.
 * 별표 두 개는 바로 안쪽이 문장부호이고 바깥이 글자면(예: 해요.**그리고) 별표 그대로 보여요. 한글에서 자주 생겨서, 그때는 문장부호를 굵게 밖으로 빼요.
 */
function bolds(L: Unit[]): string {
  const G: { u: string[]; b: boolean }[] = []
  for (const { s, b } of L) { const g = G[G.length - 1]; if (g && g.b === b) g.u.push(s); else G.push({ u: [s], b }) }
  let o = ''
  G.forEach((g, i) => {
    if (!g.b) { o += g.u.join(''); return }
    const u = [...g.u], pre: string[] = [], post: string[] = []
    while (u.length) {
      const first = u[0][0], last = u[u.length - 1].at(-1)!, before = pre.at(-1)?.at(-1) ?? o.at(-1) ?? ' ', after = post[0]?.[0] ?? G[i + 1]?.u[0][0] ?? ' '
      if (SP.test(first) || (PU.test(first) && !SP.test(before) && !PU.test(before))) pre.push(u.shift()!)
      else if (SP.test(last) || (PU.test(last) && !SP.test(after) && !PU.test(after))) post.unshift(u.pop()!)
      else break
    }
    o += pre.join('') + (u.length ? `**${u.join('')}**` : '') + post.join('')
  })
  return o
}
/** 글자 하나, 또는 링크 하나 */
type Unit = { s: string; b: boolean }
const units = (r: Run): Unit[] => [...r.t].map(c => ({ s: esc(c), b: r.b }))
function text(e: Node): string {
  const R: Run[] = []; runs(e, false, '', R)
  /* 줄바꿈으로 나뉜 줄마다 따로 */
  const lines: Run[][] = [[]]
  for (const r of R) r.t === '\n' ? lines.push([]) : lines[lines.length - 1].push(r)
  const out = lines.map(L => {
    const U: Unit[] = []
    for (let i = 0; i < L.length;) {
      if (!L[i].a) { U.push(...units(L[i++])); continue }
      const a = L[i].a, G: Run[] = []; while (i < L.length && L[i].a === a) G.push(L[i++])
      const all = G.every(g => g.b)
      if (G.some(g => g.t.trim())) U.push({ s: `[${bolds(G.flatMap(units).map(u => ({ ...u, b: u.b && !all })))}](${a})`, b: all })
    }
    return bolds(U).replace(/ {2,}/g, ' ').trim()
  })
  while (out.length && !out[0]) out.shift()
  while (out.length && !out.at(-1)) out.pop()
  /* 줄 맨 앞의 #, -, 1. 은 제목이나 목록이 되지 않게 막아요. 빈 줄은 문단이 끊기지 않게 빼요 */
  return out.filter(Boolean).map(l => l.replace(/^([#+-]|\d+[.)])(?=\s|$)/, m => m.length > 1 ? m.slice(0, -1) + '\\' + m.at(-1) : '\\' + m).replace(/^(=+|-{2,}|#{2,}.*)$/, '\\$1')).join('\\\n')
}
export function toMd(root: Element): string {
  const B: string[] = []
  const add = (s: string) => { if (s.trim()) B.push(s) }
  const flat = (e: Element) => {
    let loose: Node[] = []
    const flush = () => { if (loose.length) { const p = e.ownerDocument.createElement('p'); loose.forEach(n => p.append(n.cloneNode(true))); add(text(p)); loose = [] } }
    for (const n of e.childNodes) {
      const c = n as HTMLElement, tag = n.nodeType === 1 ? c.tagName : ''
      if (!/^(P|DIV|BLOCKQUOTE|UL|OL|FIGURE|H[1-6]|SECTION|ARTICLE)$/.test(tag)) { loose.push(n); continue }
      flush()
      if (tag === 'FIGURE') add(c.dataset.drill ? `{{${c.dataset.drill}}}` : `![${esc((c.dataset.cap ?? '').replace(/\s+/g, ' ').trim())}](${c.dataset.img})`)
      else if (tag === 'BLOCKQUOTE') { const t = text(c); if (t) add(t.split('\n').map(l => '> ' + l).join('\n')) }
      else if (tag === 'UL' || tag === 'OL') {
        const L = [...c.querySelectorAll('li')].map(text).filter(Boolean)
        add(L.map((l, i) => (tag === 'UL' ? '- ' : `${i + 1}. `) + l.replaceAll('\n', '\n   ')).join('\n'))
      } else if (c.querySelector('p,div,ul,ol,blockquote,figure')) flat(c)
      else add(text(c))
    }
    flush()
  }
  flat(root)
  return B.join('\n\n')
}
