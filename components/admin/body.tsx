'use client'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { okLink, toHtml, toMd } from './md'

export type Kind = 'blockquote' | 'ul' | 'ol'
export type Mark = { bold: boolean; kind: string; link: string }
export type BodyApi = {
  bold(): void; kind(k: Kind): void; insert(html: string): void
  hold(): { text: string; href: string }; link(href: string, text: string): void
  change(): void; focus(): void
}
const P = () => { const p = document.createElement('p'); p.append(document.createElement('br')); return p }

/** 본문 쓰는 자리. 보이는 대로 써지고, 바뀔 때마다 글 파일 모양(마크다운)으로 바꿔서 넘겨요. */
export const Body = forwardRef<BodyApi, { value: string; onChange: (md: string) => void; onMark: (m: Mark) => void; onFigure: (f: HTMLElement) => void; onPhoto: (f: File) => void; onUndo: (redo: boolean) => void }>(function Body({ value, onChange, onMark, onFigure, onPhoto, onUndo }, api) {
  const el = useRef<HTMLDivElement>(null), last = useRef<string | null>(null), spot = useRef<Range | null>(null), typing = useRef(false)
  const cb = useRef({ onChange, onMark, onPhoto, onUndo }); cb.current = { onChange, onMark, onPhoto, onUndo }

  const range = () => { const s = getSelection(); return s?.rangeCount && el.current?.contains(s.getRangeAt(0).commonAncestorContainer) ? s.getRangeAt(0) : null }
  const put = (r: Range) => { const s = getSelection()!; s.removeAllRanges(); s.addRange(r) }
  const caret = (n: Node, end = false) => { const r = document.createRange(); r.selectNodeContents(n); r.collapse(!end); put(r) }
  /** 자리를 기억했다가 모양을 바꾼 뒤 되돌려요. 빈 줄은 줄바꿈 표시(br)로 자리를 기억해요 */
  const keep = (f: () => void) => {
    const r = range(), at = (n: Node, o: number): [Node, number] => n.nodeType === 1 && n !== el.current && n.childNodes.length ? [n.childNodes[Math.min(o, n.childNodes.length - 1)], -1 - +(o >= n.childNodes.length)] : [n, o]
    const a = r && at(r.startContainer, r.startOffset), b = r && at(r.endContainer, r.endOffset)
    f()
    if (!a || !b || !el.current?.contains(a[0]) || !el.current.contains(b[0])) return
    const n = document.createRange(), len = (x: Node) => x.nodeType === 3 ? x.nodeValue!.length : x.childNodes.length
    const set = ([x, o]: [Node, number], start: boolean) => {
      if (o < 0) { const after = o === -2 && x.nodeName !== 'BR'; start ? (after ? n.setStartAfter(x) : n.setStartBefore(x)) : (after ? n.setEndAfter(x) : n.setEndBefore(x)) }
      else start ? n.setStart(x, Math.min(o, len(x))) : n.setEnd(x, Math.min(o, len(x)))
    }
    set(a, true); set(b, false); put(n)
  }
  const top = (n: Node | null): HTMLElement | null => { while (n && n.parentNode !== el.current) n = n.parentNode; return n as HTMLElement | null }
  const picked = (): HTMLElement[] => {
    const r = range() ?? spot.current, all = [...el.current!.children] as HTMLElement[]
    if (!r) return all.slice(-1)
    const L = all.filter(c => r.intersectsNode(c)); return L.length ? L : all.slice(-1)
  }
  const mark = useCallback(() => {
    const r = range(); if (!r) return
    spot.current = r.cloneRange()
    const n = r.startContainer, e = n.nodeType === 1 ? n as Element : n.parentElement
    let bold = false; try { bold = document.queryCommandState('bold') } catch { /* 없는 브라우저 */ }
    cb.current.onMark({ bold, kind: top(n)?.tagName.toLowerCase() ?? '', link: e?.closest('a')?.getAttribute('href') ?? '' })
  }, [])
  /** 맨 바깥에는 문단, 강조, 목록, 그림만 있게 다듬어요. 그림이 맨 끝이면 이어 쓸 빈 줄을 둬요. */
  const tidy = () => {
    const e = el.current!
    const wrong = [...e.childNodes].some(n => n.nodeType !== 1 || !/^(P|BLOCKQUOTE|UL|OL|FIGURE)$/.test((n as Element).tagName)) || !e.lastChild || (e.lastChild as Element).tagName === 'FIGURE' || e.querySelector('p p,blockquote p,p div')
    if (wrong) keep(() => {
      let loose: HTMLElement | null = null
      for (const n of [...e.childNodes]) {
        const t = (n as Element).tagName
        if (/^(P|BLOCKQUOTE|UL|OL|FIGURE)$/.test(t ?? '')) { loose = null; continue }
        if (t === 'DIV') { const p = document.createElement('p'); p.append(...n.childNodes); if (!p.firstChild) p.append(document.createElement('br')); n.replaceWith(p); loose = null; continue }
        if (n.nodeType === 3 && !n.nodeValue!.trim() && !loose) { n.remove(); continue }
        if (!loose) { loose = document.createElement('p'); n.before(loose) }
        loose.append(n)
      }
      for (const q of e.querySelectorAll('blockquote>p,p>p,p>div')) q.replaceWith(...q.childNodes)
      if (!e.lastChild || (e.lastChild as Element).tagName === 'FIGURE') e.append(P())
    })
    if (e.childNodes.length === 1 && !e.textContent && !e.querySelector('figure') && document.activeElement === e && !range()) caret(e.firstChild!)
    e.dataset.empty = String(!e.textContent!.trim() && !e.querySelector('figure') && e.firstElementChild?.tagName === 'P' && e.childNodes.length === 1)
  }
  const emit = () => { tidy(); const md = toMd(el.current!); if (md !== last.current) { last.current = md; cb.current.onChange(md) } }

  /* 바깥에서 바뀐 글(되돌리기, 다른 기기, 지난 글)만 다시 그려요. 바뀐 자리를 보여 줘요 */
  useLayoutEffect(() => {
    if (value === last.current) return
    const e = el.current!, before = last.current === null ? null : toHtml(last.current), now = toHtml(value)
    last.current = value; e.innerHTML = now; tidy()
    if (before === null) return
    const box = document.createElement('div'); box.innerHTML = before
    const a = [...box.children].map(c => c.outerHTML), b = [...e.children].map(c => c.outerHTML)
    let i = 0; while (i < b.length - 1 && a[i] === b[i]) i++
    const t = e.children[i]; t.scrollIntoView({ block: 'nearest' }); if (t.tagName !== 'FIGURE') caret(t.lastElementChild?.tagName === 'LI' ? t.lastElementChild : t, true)
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps

  /** 강조나 문단에서 Enter: 뒤쪽 글을 새 문단으로 */
  const split = (b: HTMLElement) => {
    const r = range()!; r.deleteContents()
    const t = document.createRange(); t.setStart(r.startContainer, r.startOffset); t.setEndAfter(b.lastChild ?? b)
    const p = document.createElement('p'); p.append(t.extractContents()); if (!p.textContent) p.replaceChildren(document.createElement('br'))
    if (!b.textContent) b.replaceChildren(document.createElement('br'))
    b.after(p); caret(p); p.scrollIntoView({ block: 'nearest' })
  }
  /** 목록의 한 줄만 목록 밖으로. 가운데 줄이면 목록이 둘로 나뉘어요 */
  const exitList = (li: Element, list: HTMLElement) => {
    const p = document.createElement('p'), rest = document.createElement(list.tagName)
    p.append(...li.childNodes); if (!p.firstChild) p.append(document.createElement('br'))
    while (li.nextSibling) rest.append(li.nextSibling)
    list.after(p); if (rest.querySelector('li')) p.after(rest)
    li.remove(); if (!list.querySelector('li')) list.remove()
    caret(p)
  }
  useEffect(() => {
    const e = el.current!
    try { document.execCommand('defaultParagraphSeparator', false, 'p'); document.execCommand('styleWithCSS', false, 'false') } catch { /* 없는 브라우저 */ }
    const before = (ev: InputEvent) => {
      const k = ev.inputType
      if (k === 'historyUndo' || k === 'historyRedo') { ev.preventDefault(); cb.current.onUndo(k === 'historyRedo'); return }
      if (/^format(Italic|Underline|Strike|Super|Sub|Font|Justify|Indent|Outdent|Back|Set)/.test(k)) { ev.preventDefault(); return }
      if (ev.isComposing) return
      const r = range(), b = r && top(r.startContainer); if (!r || !b) return
      if (k === 'insertParagraph') {
        const li = (r.startContainer.nodeType === 1 ? r.startContainer as Element : r.startContainer.parentElement!).closest('li')
        if (b.tagName === 'BLOCKQUOTE') { ev.preventDefault(); if (b.textContent) split(b); else kind('blockquote'); emit() }
        else if (li && !li.textContent) { ev.preventDefault(); exitList(li, b); emit() }
      } else if (k === 'deleteContentBackward' && r.collapsed) {
        const s = document.createRange(); s.selectNodeContents(b); s.setEnd(r.startContainer, r.startOffset)
        if (s.toString()) return
        if (b.tagName === 'BLOCKQUOTE') { ev.preventDefault(); kind('blockquote'); emit() }
        else if (/^[UO]L$/.test(b.tagName)) { ev.preventDefault(); exitList(b.querySelector('li')!, b); emit() }
        else if (b.tagName === 'P' && b.previousElementSibling?.tagName === 'FIGURE') { ev.preventDefault(); if (!b.textContent && b.nextElementSibling) { const n = b.previousElementSibling as HTMLElement; b.remove(); emit(); n.querySelector('button')?.focus() } }
      }
    }
    const paste = (ev: ClipboardEvent) => {
      ev.preventDefault()
      const f = [...ev.clipboardData?.files ?? []].filter(x => x.type.startsWith('image/')), t = ev.clipboardData?.getData('text/plain') ?? ''
      if (f.length && !t) { f.forEach(cb.current.onPhoto); return }
      type(t)
    }
    const type = (t: string) => t.replace(/\r/g, '').trim().split(/\n+/).forEach((l, i) => { if (i) document.execCommand('insertParagraph'); if (l) document.execCommand('insertText', false, l) })
    const drop = (ev: DragEvent) => {
      const f = [...ev.dataTransfer?.files ?? []].filter(x => x.type.startsWith('image/')), t = ev.dataTransfer?.getData('text/plain')
      ev.preventDefault(); e.classList.remove('over')
      const d = document as unknown as { caretRangeFromPoint?(x: number, y: number): Range | null; caretPositionFromPoint?(x: number, y: number): { offsetNode: Node; offset: number } | null }
      const c = d.caretPositionFromPoint?.(ev.clientX, ev.clientY), r = c ? Object.assign(document.createRange()) : d.caretRangeFromPoint?.(ev.clientX, ev.clientY)
      if (c && r) { r.setStart(c.offsetNode, c.offset); r.collapse(true) }
      if (r && e.contains(r.startContainer)) { const from = range(); if (t && from && !from.collapsed) from.deleteContents(); put(r); spot.current = r }
      if (f.length) f.forEach(cb.current.onPhoto); else if (t) type(t)
    }
    const over = (ev: DragEvent) => { if (ev.dataTransfer?.types.includes('Files')) { ev.preventDefault(); e.classList.add('over') } }, leave = () => e.classList.remove('over')
    const key = (ev: KeyboardEvent) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); cb.current.onUndo(ev.shiftKey) }
      else if (ev.ctrlKey && !ev.metaKey && ev.key.toLowerCase() === 'y') { ev.preventDefault(); cb.current.onUndo(true) }
    }
    const input = () => { if (!typing.current) emit() }, start = () => { typing.current = true }, end = () => { typing.current = false; setTimeout(() => { if (!typing.current) emit() }) }
    e.addEventListener('beforeinput', before); e.addEventListener('input', input); e.addEventListener('compositionstart', start); e.addEventListener('compositionend', end)
    e.addEventListener('paste', paste); e.addEventListener('drop', drop); e.addEventListener('dragover', over); e.addEventListener('dragleave', leave); e.addEventListener('keydown', key)
    document.addEventListener('selectionchange', mark)
    return () => {
      e.removeEventListener('beforeinput', before); e.removeEventListener('input', input); e.removeEventListener('compositionstart', start); e.removeEventListener('compositionend', end)
      e.removeEventListener('paste', paste); e.removeEventListener('drop', drop); e.removeEventListener('dragover', over); e.removeEventListener('dragleave', leave); e.removeEventListener('keydown', key)
      document.removeEventListener('selectionchange', mark)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const back = () => { el.current!.focus({ preventScroll: true }); if (spot.current && el.current!.contains(spot.current.startContainer)) put(spot.current); else if (!range()) caret(el.current!.lastElementChild!, true) }
  /** 고른 문단들을 강조나 목록으로, 이미 그 모양이면 문단으로 */
  const kind = (k: Kind) => {
    const L = picked().filter(b => b.tagName !== 'FIGURE'); if (!L.length) return
    const same = L.every(b => b.tagName === k.toUpperCase())
    keep(() => {
      /* 먼저 모두 문단으로 풀고 */
      const ps = L.flatMap(b => {
        if (b.tagName === 'P') return [b]
        const parts = b.tagName === 'BLOCKQUOTE' ? [b] : [...b.querySelectorAll('li')]
        const N = parts.map(x => { const p = document.createElement('p'); p.append(...x.childNodes); if (!p.firstChild) p.append(document.createElement('br')); return p })
        b.replaceWith(...N); return N
      })
      if (same) return
      if (k === 'blockquote') ps.forEach(p => { const q = document.createElement('blockquote'); q.append(...p.childNodes); p.replaceWith(q) })
      else { const l = document.createElement(k); ps[0].before(l); ps.forEach(p => { const i = document.createElement('li'); i.append(...p.childNodes); l.append(i); p.remove() }) }
    })
  }
  useImperativeHandle(api, () => ({
    bold() { back(); document.execCommand('bold'); emit(); mark() },
    kind(k) { back(); kind(k); emit(); mark() },
    insert(html) {
      const b = (spot.current && top(spot.current.endContainer)) || el.current!.lastElementChild!, t = document.createElement('div'); t.innerHTML = html
      const f = t.firstElementChild!, empty = b.tagName === 'P' && !b.textContent && !b.querySelector('figure')
      b.after(f); if (empty) b.remove()
      if (f.nextElementSibling?.tagName !== 'P') f.after(P())
      emit(); caret(f.nextElementSibling!); mark(); f.scrollIntoView({ block: 'nearest' })
    },
    hold() {
      const r = range() ?? spot.current; if (!r) return { text: '', href: '' }
      const a = (r.startContainer.nodeType === 1 ? r.startContainer as Element : r.startContainer.parentElement!)?.closest('a')
      if (a && el.current!.contains(a)) { const n = document.createRange(); n.selectNode(a); spot.current = n; return { text: a.textContent!, href: a.getAttribute('href')! } }
      spot.current = r.cloneRange(); return { text: r.toString().split('\n')[0], href: '' }
    },
    link(href, text) {
      const r = spot.current ?? (() => { const n = document.createRange(); n.selectNodeContents(el.current!.lastElementChild!); n.collapse(false); return n })()
      let n: Node = document.createTextNode(text)
      if (href && okLink(href)) { const a = document.createElement('a'); a.href = href; a.setAttribute('href', href); a.append(n); n = a }
      r.deleteContents(); r.insertNode(n); el.current!.focus({ preventScroll: true })
      const s = document.createRange(); s.setStartAfter(n); s.collapse(true); put(s); emit()
    },
    change: emit, focus() { el.current!.focus(); caret(el.current!.firstElementChild!) },
  }))
  return <div ref={el} className="ad-body tx" contentEditable suppressContentEditableWarning role="textbox" aria-multiline aria-label="본문" data-ph="본문을 써 주세요" spellCheck
    onClick={e => { const f = (e.target as Element).closest<HTMLElement>('[data-fig]')?.parentElement; if (f) onFigure(f); else if ((e.target as Element).closest('a')) e.preventDefault() }} />
})
