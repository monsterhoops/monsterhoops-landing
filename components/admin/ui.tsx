'use client'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Icon as Site } from '../icons'

/** 모두 새로 그린 아이콘이에요. 선 굵기 2로 맞췄어요. */
const L = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const S = (d: string, more?: React.ReactNode) => <svg viewBox="0 0 24 24" aria-hidden><path d={d} {...L} />{more}</svg>
export const I = {
  ...Site,
  set: S('M4 7H11M17 7H20M4 17H7M13 17H20', <><circle cx="14" cy="7" r="2.6" {...L} /><circle cx="10" cy="17" r="2.6" {...L} /></>),
  pen: S('M4.500 19.500L5.500 15L16 4.500L19.500 8L9 18.500ZM13.500 7L17 10.500'),
  more: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>,
  eye: S('M2.500 12C5 7.500 8.300 5.500 12 5.500S19 7.500 21.500 12C19 16.500 15.700 18.500 12 18.500S5 16.500 2.500 12Z', <circle cx="12" cy="12" r="3" {...L} />),
  undo: S('M8.500 4.500L4 9L8.500 13.500M4.500 9H14.500A5 5 0 0 1 14.500 19H9'),
  redo: S('M15.500 4.500L20 9L15.500 13.500M19.500 9H9.500A5 5 0 0 0 9.500 19H15'),
  plus: S('M12 4.500V19.500M4.500 12H19.500'),
  bold: S('M7 4.500H12.500A3.700 3.700 0 0 1 12.500 11.900H7ZM7 11.900H13.500A3.800 3.800 0 0 1 13.500 19.500H7Z'),
  quote: S('M5 5V19M10 8.500H19.500M10 15.500H16.500'),
  ul: S('M10 6.500H20M10 12H20M10 17.500H20', <g fill="currentColor"><circle cx="5" cy="6.500" r="1.500" /><circle cx="5" cy="12" r="1.500" /><circle cx="5" cy="17.500" r="1.500" /></g>),
  ol: S('M11 6.500H20M11 17.500H20M4.200 5.500L6 4.300V9M4 15.200C4.600 13.900 7 14 7 15.600C7 17 4 18.200 4 19.700H7.200'),
  grip: S('M5 8.500H19M5 12H19M5 15.500H19'),
  up: S('M6 14.500L12 8.500L18 14.500'), down: S('M6 9.500L12 15.500L18 9.500'),
  photo: S('M4.500 5.500H19.500V18.500H4.500ZM5 16.500L9.500 11.500L13 15.500L15.500 13L19 16.500', <circle cx="15.200" cy="9" r="1.300" fill="currentColor" />),
  ball: S('M4.500 12H19.500M12 4.500V19.500M6.700 6.700C9.500 9.500 9.500 14.500 6.700 17.300M17.300 6.700C14.500 9.500 14.500 14.500 17.300 17.300', <circle cx="12" cy="12" r="7.500" {...L} />),
  link: S('M10 14L14 10M8.500 11L6.200 13.300A3.200 3.200 0 0 0 10.700 17.800L13 15.500M11 8.500L13.300 6.200A3.200 3.200 0 0 1 17.800 10.700L15.500 13'),
  check: S('M5 12.500L10 17.500L19 7'),
}
export const Spin = () => <svg className="spin" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="8" {...L} opacity=".25" /><path d="M12 4A8 8 0 0 1 20 12" {...L} /></svg>
export const lines = (t: string) => t.replace(/\n/g, ' ')
export const Err = ({ id, children }: { id?: string; children: React.ReactNode }) => children ? <p className="er" id={id} role="alert">{I.warn}<span>{children}</span></p> : null

/** 창 하나. 휴대폰은 아래에서, 넓은 화면은 가운데에 떠요. 아래로 밀기, X, 바깥, Esc로 닫혀요. */
export function Sheet({ title, close, done, full, small, children }: { title: string; close: () => void; done?: React.ReactNode; full?: boolean; small?: boolean; children: React.ReactNode }) {
  const d = useRef<HTMLDialogElement>(null), t = useId(), y = useRef<number | null>(null), out = useRef(close)
  out.current = close
  useLayoutEffect(() => { const e = d.current!, was = document.activeElement as HTMLElement; if (!e.open) e.showModal(); e.focus(); return () => { if (e.open) e.close(); was?.focus?.({ preventScroll: true }) } }, [])
  const drag = {
    onPointerDown: (e: React.PointerEvent) => { if (e.pointerType === 'mouse' || (e.target as Element).closest('button')) return; y.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) },
    onPointerMove: (e: React.PointerEvent) => { if (y.current !== null) d.current!.style.translate = `0 ${Math.max(0, e.clientY - y.current)}px` },
    onPointerUp: (e: React.PointerEvent) => { if (y.current === null) return; const far = e.clientY - y.current > 110; y.current = null; if (far) out.current(); else d.current!.style.translate = '' },
    onPointerCancel: () => { y.current = null; d.current!.style.translate = '' },
  }
  return (
    <dialog ref={d} tabIndex={-1} className={'ad-sheet' + (full ? ' full' : '') + (small ? ' small' : '')} aria-labelledby={t} onCancel={e => { e.preventDefault(); out.current() }} onClick={e => { if (e.target === d.current) out.current() }}>
      <div className="ad-in">
        <header className="ad-sh" {...drag}><button type="button" className="ad-ib" aria-label="닫기" onClick={close}>{I.x}</button><h2 id={t}>{title}</h2><span>{done}</span></header>
        {children}
      </div>
    </dialog>
  )
}
/** 되돌리기 어려운 일을 고를 때 묻는 창 */
export function Ask({ title, text, acts, close }: { title: string; text?: string; acts: { name: string; bad?: boolean; go: () => void }[]; close?: () => void }) {
  const d = useRef<HTMLDialogElement>(null), t = useId()
  useLayoutEffect(() => { const e = d.current!, was = document.activeElement as HTMLElement; if (!e.open) e.showModal(); return () => { if (e.open) e.close(); was?.focus?.({ preventScroll: true }) } }, [])
  return (
    <dialog ref={d} className="ad-ask" aria-labelledby={t} onCancel={e => { e.preventDefault(); close?.() }} onClick={e => { if (e.target === d.current) close?.() }}>
      <div><h2 id={t}>{title}</h2>{text && <p>{text}</p>}
        {acts.map(a => <button type="button" key={a.name} className={a.bad ? 'bad' : ''} onClick={a.go}>{a.name}</button>)}
        {close && <button type="button" onClick={close}>취소</button>}</div>
    </dialog>
  )
}

export type Act = { name: string; icon?: React.ReactNode; bad?: boolean; go: () => void } | false | undefined | '' | null
/** 단추를 누르면 바로 옆에 뜨는 메뉴 */
export function Menu({ label, icon, acts, className = 'ad-ib', up }: { label: string; icon: React.ReactNode; acts: Act[]; className?: string; up?: boolean }) {
  const [at, setAt] = useState<React.CSSProperties | null>(null)
  const b = useRef<HTMLButtonElement>(null), m = useRef<HTMLDivElement>(null)
  const list = acts.filter(Boolean) as Exclude<Act, false | undefined | '' | null>[]
  const shut = useCallback((back = true) => { setAt(null); if (back) b.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    if (!at) return
    m.current?.querySelector('button')?.focus({ preventScroll: true })
    const off = (e: Event) => { if (!m.current?.contains(e.target as Node) && !b.current?.contains(e.target as Node)) shut(false) }
    addEventListener('pointerdown', off, true); addEventListener('scroll', off, true); addEventListener('resize', off)
    return () => { removeEventListener('pointerdown', off, true); removeEventListener('scroll', off, true); removeEventListener('resize', off) }
  }, [at, shut])
  const key = (e: React.KeyboardEvent) => {
    const L = [...m.current!.querySelectorAll('button')], i = L.indexOf(document.activeElement as HTMLButtonElement)
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut() }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); L[(i + (e.key === 'ArrowDown' ? 1 : -1) + L.length) % L.length].focus() }
    else if (e.key === 'Tab') shut(false)
  }
  const toggle = () => {
    if (at) return shut()
    const r = b.current!.getBoundingClientRect(), w = innerWidth, h = innerHeight, below = !up && r.bottom + list.length * 48 + 24 < h
    setAt({ ...(r.left + r.width / 2 > w / 2 ? { right: Math.max(8, w - r.right) } : { left: Math.max(8, r.left) }), ...(below ? { top: r.bottom + 6 } : { bottom: h - r.top + 6 }) })
  }
  return (
    <>
      <button type="button" ref={b} className={className} aria-label={label} title={label} aria-haspopup="menu" aria-expanded={!!at} onClick={toggle} onPointerDown={e => { if (up) e.preventDefault() }}>{icon}</button>
      {at && <div className="ad-menu" role="menu" ref={m} style={at} onKeyDown={key}>{list.map(a => <button type="button" role="menuitem" key={a.name} className={a.bad ? 'bad' : ''} onClick={() => { shut(); a.go() }}><span>{a.name}</span>{a.icon}</button>)}</div>}
    </>
  )
}
/** 이름표가 위에 있는 입력 칸 */
export function Field({ label, err, hint, children }: { label: string; err?: string; hint?: React.ReactNode; children: (p: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => React.ReactNode }) {
  const id = useId()
  return <div className="fd"><label htmlFor={id}>{label}</label><div className="in">{children({ id, 'aria-invalid': !!err || undefined, 'aria-describedby': err ? id + 'e' : undefined })}</div><Err id={id + 'e'}>{err}</Err>{hint && <p className="ad-hint">{hint}</p>}</div>
}
/** 내용만큼 키가 자라는 글 칸 */
export function Grow(p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const r = useRef<HTMLTextAreaElement>(null)
  const fit = useCallback(() => { const e = r.current; if (e) { e.style.height = '0'; e.style.height = e.scrollHeight + 'px' } }, [])
  useLayoutEffect(fit, [p.value, fit])
  useEffect(() => { const o = new ResizeObserver(fit); o.observe(r.current!.parentElement!); document.fonts?.ready.then(fit); return () => o.disconnect() }, [fit])
  return <textarea rows={1} ref={r} {...p} />
}
