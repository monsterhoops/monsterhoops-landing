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
import { isWide, useWide } from './wide'
import { Logo } from './card'

const isTab = (p: string) => TABS.some(t => t.path === p)
const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

type Props = { classes: Klass[]; children: React.ReactNode }
/** 관리자 화면(/admin)만 홈페이지의 틀 없이 나와요. */
export function Shell(p: Props) { return /^\/admin(\/|$)/.test(useNav().path) ? <>{p.children}</> : <Site {...p} /> }

/** 위쪽 막대, 메뉴(좁으면 아래, 넓으면 위), 문의 창. 모든 주소가 이 안에 들어가요. */
function Site({ classes, children }: Props) {
  const nav = useNav()
  const { path } = nav
  const art = isArticle(path), wide = useWide()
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
    const hero = v?.querySelector<HTMLElement>('.hero')
    const y = v?.scrollTop ?? 0, big = hero ? (isWide() ? hero.offsetHeight - 76 : s.offsetWidth * .9) : 6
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
  useEffect(look, [wide, look])
  /* 메뉴나 버튼에 자리가 있을 때도 화살표, 스페이스 같은 키로 글이 움직이게 해요 */
  useEffect(() => {
    if (!wide || modal) return
    const key = (e: KeyboardEvent) => {
      const at = document.activeElement
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || (at && at !== document.body && !at.closest('.dock,.top'))) return
      const v = screen.current?.querySelector<HTMLElement>('.art:not(.ghost)') ?? screen.current?.querySelector<HTMLElement>('.scr')
      if (!v) return
      const page = v.clientHeight - 120
      const by = { ArrowDown: 80, ArrowUp: -80, PageDown: page, PageUp: -page, Home: -1e6, End: 1e6, ' ': at && at !== document.body ? 0 : e.shiftKey ? -page : page }[e.key]
      if (!by) return
      e.preventDefault(); v.scrollBy({ top: by, behavior: calm() ? 'auto' : 'smooth' })
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [wide, modal])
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

  const dock = (
    <div className="dock">
      <nav className="tabs" aria-label="메뉴"><span className="lensbox" /><span className="bub" style={{ transform: `translateX(${TABS.findIndex(t => t.path === tab) * 100}%)` }} />
        {TABS.map(t => <A key={t.path} href={t.path} aria-current={tab === t.path ? 'page' : undefined} onClick={e => onTab(e, t.path)}>{Icon[t.icon]}{t.name}</A>)}
      </nav>
      <AskButton className="ask">{Icon.ask}문의하기</AskButton>
    </div>
  )
  const skip = () => {
    const v = screen.current?.querySelector<HTMLElement>('.art:not(.ghost)') ?? screen.current?.querySelector<HTMLElement>('.scr')
    if (v) { v.tabIndex = -1; v.focus({ preventScroll: true }) }
  }

  return (
    <AskCtx.Provider value={() => setAsk(true)}>
      <div className="stage">
        <div className="phone">
          <div className="screen" ref={screen}>
            <div className="under" inert={modal}>
              {/* 메뉴가 위에 있으면 읽는 순서와 Tab 순서도 먼저예요 */}
              {wide && <><button type="button" className="skip" onClick={skip}>본문으로 바로 가기</button>{dock}</>}
              <div className="top">
                {art ? (
                  <>
                    <A className="rb" href={listOf(path)} aria-label="뒤로" onClick={e => { e.preventDefault(); close() }}>{Icon.back}</A>
                    <Share path={path} />
                  </>
                ) : <>{path === '/' && <span className="brand w"><Logo size={36} />몬스터훕스</span>}<span className="tt" aria-hidden>{TABS.find(t => t.path === path)?.name}</span></>}
              </div>
              {children}
              {!wide && dock}
            </div>
            <Sheet open={ask} close={() => setAsk(false)} onModal={setModal} classes={classes} here={path.split('/')[2]} />
          </div>
        </div>
      </div>
      <Glass />
    </AskCtx.Provider>
  )
}
