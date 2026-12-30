'use client'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { isArticle, listOf, TABS } from '@/lib/site'
import type { Klass } from '@/lib/types'
import { A, useAsk, useNav } from './nav'
import { Icon } from './icons'
import { Glass } from './glass'
import { AskButton, AskCtx, Share } from './small'
import { Sheet } from './sheet'
import { calm, setReady } from './motion'
import { tone } from './tone'

const isTab = (p: string) => TABS.some(t => t.path === p)
const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** 휴대폰 틀, 위쪽 막대, 아래 메뉴, 문의 창. 모든 주소가 이 안에 들어가요. */
export function Shell({ classes, children }: { classes: Klass[]; children: React.ReactNode }) {
  const nav = useNav()
  const { path } = nav
  const art = isArticle(path)
  const [ask, setAsk] = useAsk(path)
  const [modal, setModal] = useState(false)
  const trail = useRef<string[]>([])
  const screen = useRef<HTMLDivElement>(null)
  const spot = useRef<Record<string, number>>({})
  const [tab, setTab] = useState(isTab(path) ? path : listOf(path))

  /* 지금 보이는 화면의 스크롤에 맞춰 위쪽 막대와 유리 색을 바꿔요 */
  const look = useCallback(() => {
    const s = screen.current
    if (!s) return
    const v = s.querySelector<HTMLElement>('.art:not(.ghost)') ?? s.querySelector<HTMLElement>('.scr')
    const y = v?.scrollTop ?? 0, big = v?.classList.contains('art') ? s.offsetWidth * .9 : 6
    s.classList.toggle('deep', y > big)
    s.classList.toggle('past', y > 52 && !v?.classList.contains('art'))
    tone(s)
  }, [])

  useIso(() => {
    const t = trail.current, from = t[t.length - 1]
    if (t[t.length - 2] === path) t.pop()
    else if (from !== path) t.push(path)
    const scr = screen.current?.querySelector<HTMLElement>('.scr')
    if (isTab(path)) {
      setTab(path)
      if (from !== path && scr) scr.scrollTop = spot.current[path] ?? 0
    }
    scr?.toggleAttribute('inert', isArticle(path))
  }, [path])
  useEffect(() => { look(); const id = setTimeout(look, 520); return () => clearTimeout(id) }, [path, look])
  useEffect(() => {
    setReady()
    const s = screen.current!
    let id = 0
    const onScroll = (e: Event) => {
      const el = e.target as HTMLElement
      const on = trail.current[trail.current.length - 1]
      if (el.classList?.contains('scr') && isTab(on)) spot.current[on] = el.scrollTop
      cancelAnimationFrame(id); id = requestAnimationFrame(look)
    }
    s.addEventListener('scroll', onScroll, true)
    s.addEventListener('load', look, true)
    addEventListener('resize', look)
    return () => { cancelAnimationFrame(id); s.removeEventListener('scroll', onScroll, true); s.removeEventListener('load', look, true); removeEventListener('resize', look) }
  }, [look])

  const close = useCallback(() => {
    const prev = trail.current[trail.current.length - 2]
    if (prev) nav.back(); else nav.push(listOf(nav.path))
  }, [nav])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !modal && isArticle(nav.path)) close() }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [modal, nav.path, close])

  /* 이미 있는 메뉴를 다시 누르면 맨 위로, 글을 보는 중이면 목록으로 돌아가요 */
  const onTab = (e: React.MouseEvent, to: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    if (to === path) {
      e.preventDefault()
      screen.current?.querySelector('.scr')?.scrollTo?.({ top: 0, behavior: calm() ? 'auto' : 'smooth' })
    } else if (art && trail.current[trail.current.length - 2] === to) { e.preventDefault(); nav.back() }
  }

  return (
    <AskCtx.Provider value={() => setAsk(true)}>
      <div className="stage">
        <div className="phone"><i /><i /><i /><i />
          <div className="screen" ref={screen}>
            <div className="under" inert={modal}>
              <div className="top">
                {art ? (
                  <>
                    <A className="rb" href={listOf(path)} aria-label="뒤로" onClick={e => { e.preventDefault(); close() }}>{Icon.back}</A>
                    <Share path={path} />
                  </>
                ) : <span className="tt" aria-hidden>{TABS.find(t => t.path === path)?.name}</span>}
              </div>
              {children}
              <div className="dock">
                <nav className="tabs" aria-label="메뉴"><span className="lensbox" /><span className="bub" style={{ transform: `translateX(${TABS.findIndex(t => t.path === tab) * 100}%)` }} />
                  {TABS.map(t => <A key={t.path} href={t.path} aria-current={tab === t.path ? 'page' : undefined} onClick={e => onTab(e, t.path)}>{Icon[t.icon]}{t.name}</A>)}
                </nav>
                <AskButton className="ask">{Icon.ask}문의하기</AskButton>
              </div>
            </div>
            <Sheet open={ask} close={() => setAsk(false)} onModal={setModal} classes={classes} here={path.split('/')[2]} />
            <div className="st" aria-hidden><Clock />{Icon.status}</div><div className="isl" />
          </div>
        </div>
      </div>
      <Glass />
    </AskCtx.Provider>
  )
}

function Clock() {
  const [t, setT] = useState('9:41')
  useEffect(() => {
    const f = () => { const d = new Date(); setT(d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0')) }
    f(); const id = setInterval(f, 15000); return () => clearInterval(id)
  }, [])
  return <span>{t}</span>
}
