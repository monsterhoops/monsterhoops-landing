'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { SITE } from '@/lib/site'
import type { Klass } from '@/lib/types'
import { A } from './nav'
import { Icon } from './icons'
import { cameBack, clearDraft, hasDraft, Inquiry } from './inquiry'
import { Logo } from './card'
import { animate, calm, spring } from './motion'
import { isWide, useWide } from './wide'

type Step = 'home' | 'form' | 'send'
const TITLE: Record<Step, string> = { home: '소개와 문의', form: '수업 문의', send: '카톡으로 보내기' }

/** 소개와 문의 창. 아래로 밀거나, X, 바깥, Esc, 뒤로 가기로 닫혀요. */
export function Sheet({ open, close, onModal, classes, here }: { open: boolean; close: () => void; onModal: (on: boolean) => void; classes: Klass[]; here?: string }) {
  const [on, setOn] = useState(false)
  const [step, setStep] = useState<Step>('home')
  const [sure, setSure] = useState(false)
  /* 넓은 화면은 연락처와 문의 양식을 한 창에 나란히 둬요. 단계가 하나 줄어요. */
  const wide = useWide()
  useEffect(() => { if (wide) setStep(s => s === 'home' ? 'form' : s) }, [wide, step])
  const dim = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), head = useRef<HTMLHeadingElement>(null)
  const was = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const d = dim.current, b = box.current
    if (open) { was.current = document.activeElement as HTMLElement; setOn(true); setStep(cameBack() || wide ? 'form' : 'home'); onModal(true); return }
    setSure(false); onModal(false)
    if (!d || !b) return
    let live = true
    const t = calm() ? 1 : 300
    Promise.all([animate(d, [{ opacity: 1 }, { opacity: 0 }], t, 'ease'), animate(b, wide ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: b.style.transform || 'none' }, { transform: 'translateY(100%)' }], wide ? Math.min(t, 180) : t, 'cubic-bezier(.4,0,.8,.6)')])
      .then(() => { if (live) { setOn(false); was.current?.focus?.({ preventScroll: true }) } })
    return () => { live = false }
  }, [open, onModal]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!on || !dim.current || !box.current) return
    const soft = calm()
    animate(dim.current, [{ opacity: 0 }, { opacity: 1 }], soft ? 200 : 460, 'ease')
    animate(box.current, soft ? [{ opacity: 0 }, { opacity: 1 }] : wide ? [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }] : [{ transform: 'translateY(100%)' }, { transform: 'none' }], soft ? 200 : wide ? 280 : 460, soft ? 'ease' : spring())
  }, [on]) // eslint-disable-line react-hooks/exhaustive-deps
  /* 단계가 바뀌면 제목부터 읽어 줘요 */
  useEffect(() => { if (on) { 
    box.current?.scrollTo?.(0, 0)
    /* 마우스와 키보드를 쓰는 넓은 화면은 바로 적을 수 있게 첫 칸으로 가요 */
    const first = wide && step === 'form' && matchMedia('(pointer: fine)').matches ? box.current?.querySelector<HTMLElement>('input[name=성함]') : null
    ;(first ?? head.current)?.focus({ preventScroll: true })
  } }, [on, step, wide])

  const leave = useCallback(() => { if (step === 'form' && hasDraft()) setSure(true); else close() }, [step, close])
  useEffect(() => {
    if (!on) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (sure) setSure(false); else leave() } }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [on, sure, leave])

  /* 맨 위에서 아래로 밀면 손가락을 따라 내려가고, 놓으면 닫히거나 돌아가요 */
  useEffect(() => {
    const b = box.current
    if (!on || !b || wide) return
    let y0 = -1, dy = 0, at = 0, v = 0, bar = false
    const start = (y: number, t: EventTarget | null) => { bar = !!(t as Element)?.closest?.('.shh'); y0 = b.scrollTop <= 0 || bar ? y : -1; dy = 0; at = performance.now() }
    const move = (y: number) => {
      if (y0 < 0) return false
      const n = Math.max(0, y - y0), now = performance.now()
      if (!dy && n < 6) return bar
      if (!dy && !bar && b.scrollTop > 0) { y0 = -1; return false }
      v = (n - dy) / Math.max(1, now - at); at = now; dy = n
      b.style.transform = dy ? `translateY(${dy}px)` : ''
      return dy > 0
    }
    const end = () => {
      if (y0 < 0) return
      y0 = -1
      if (!dy) return
      const f = b.style.transform, go = dy > 120 || (v > .5 && dy > 24)
      const back = () => { b.style.transform = ''; animate(b, [{ transform: f }, { transform: 'none' }], calm() ? 1 : 260) }
      if (!go) back()
      else if (hasDraft() && b.dataset.step === 'form') { back(); setSure(true) }
      else close()
    }
    const ts = (e: TouchEvent) => { if (e.touches.length === 1 && !(e.target as Element).closest('input[type=checkbox],textarea,select')) start(e.touches[0].clientY, e.target); else y0 = -1 }
    const tm = (e: TouchEvent) => { if (move(e.touches[0].clientY)) e.preventDefault() }
    const md = (e: MouseEvent) => {
      if (e.button || !(e.target as Element).closest('.shh') || (e.target as Element).closest('button')) return
      start(e.clientY, e.target)
      const mm = (m: MouseEvent) => { move(m.clientY) }
      const mu = () => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); end() }
      addEventListener('mousemove', mm); addEventListener('mouseup', mu)
    }
    b.addEventListener('touchstart', ts, { passive: true }); b.addEventListener('touchmove', tm, { passive: false })
    b.addEventListener('touchend', end); b.addEventListener('touchcancel', end); b.addEventListener('mousedown', md)
    return () => { b.removeEventListener('touchstart', ts); b.removeEventListener('touchmove', tm); b.removeEventListener('touchend', end); b.removeEventListener('touchcancel', end); b.removeEventListener('mousedown', md) }
  }, [on, close, wide])

  if (!on) return null
  const X = <button type="button" className="rb" onClick={leave} aria-label="닫기">{Icon.x}</button>
  return (
    <>
      <div className="dim" ref={dim} onClick={leave} />
      <div className="sheet" ref={box} role="dialog" aria-modal="true" aria-labelledby="sheet-t" data-step={step} inert={sure}>
        <div className="shh">
          {step === 'home' || (wide && step === 'form') ? X : <button type="button" className="rb" onClick={() => setStep(step === 'send' ? 'form' : 'home')} aria-label="뒤로">{Icon.back}</button>}
          <h2 id="sheet-t" ref={head} tabIndex={-1} style={{ outline: 0 }}>{TITLE[step]}</h2>
          {step === 'home' || (wide && step === 'form') ? <span /> : X}
        </div>
        {step === 'home' ? (
          <>
            <div className="box who"><Logo size={56} /><div><h3>몬스터훕스</h3><p>동탄 농구 아카데미</p></div></div>
            <a className="yes" href={SITE.kakao} target="_blank" rel="noopener">카톡으로 문의하기</a>
            <button type="button" className="ln" onClick={() => setStep('form')}>{hasDraft() ? '적던 문의 이어서 쓰기' : '내용을 적어서 문의하기'}</button>
            <h3 className="gh">수업</h3>
            <div className="list">{classes.map(k => <A className="li go" key={k.slug} href={k.href}><span><b>{k.title.replace('\n', ' ')}</b><small>{k.line}</small></span></A>)}</div>
            <h3 className="gh">찾아오기와 소식</h3>
            <div className="list">
              <a className="li go" href={SITE.map} target="_blank" rel="noopener"><span><b>카카오맵에서 보기</b><small>{SITE.address}</small></span></a>
              <a className="li go" href={SITE.instagram} target="_blank" rel="noopener"><span><b>인스타그램 보기</b></span></a>
            </div>
          </>
        ) : (
          <div className="two">
            {wide && <div className="info">
              <div className="who"><Logo size={56} /><div><h3>몬스터훕스</h3><p>동탄 농구 아카데미</p></div></div>
              <p>카톡으로 바로 물어보셔도 되고, 옆에 적어서 보내셔도 돼요.</p>
              <div className="list">
                <a className="li go" href={SITE.kakao} target="_blank" rel="noopener"><span><b>카톡으로 바로 문의하기</b></span></a>
                <a className="li go" href={SITE.map} target="_blank" rel="noopener"><span><b>카카오맵에서 보기</b><small>{SITE.address}</small></span></a>
                <a className="li go" href={SITE.instagram} target="_blank" rel="noopener"><span><b>인스타그램 보기</b></span></a>
              </div>
            </div>}
            <Inquiry classes={classes} first={here} sending={step === 'send'} onReady={() => setStep('send')} />
          </div>
        )}
      </div>
      {sure && (
        <>
          <div className="dim up" onClick={() => setSure(false)} />
          <Ask onErase={() => { clearDraft(); close() }} onKeep={close} onStay={() => setSure(false)} />
        </>
      )}
    </>
  )
}

function Ask({ onErase, onKeep, onStay }: { onErase: () => void; onKeep: () => void; onStay: () => void }) {
  const box = useRef<HTMLDivElement>(null), last = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (box.current) animate(box.current, calm() || isWide() ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateY(120%)' }, { transform: 'none' }], calm() ? 160 : 320)
    last.current?.focus({ preventScroll: true })
  }, [])
  return (
    <div className="acts" role="alertdialog" aria-modal="true" aria-labelledby="acts-t" ref={box}>
      <h2 id="acts-t">적던 문의가 있어요</h2>
      <button type="button" className="bad" onClick={onErase}>문의 지우기</button>
      <button type="button" onClick={onKeep}>남겨 두고 닫기</button>
      <button type="button" ref={last} onClick={onStay}>계속 쓰기</button>
    </div>
  )
}
