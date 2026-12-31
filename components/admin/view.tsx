'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Klass, Post } from '@/lib/types'
import { Article, Home } from '../views'

/** 홈페이지와 같은 화면 코드로 그리는 미리보기. 작은 창(iframe) 안이라 휴대폰과 PC 배치가 진짜처럼 나뉘어요. */
export function View({ post, posts, classes, wide, home }: { post: Post; posts: Post[]; classes: Klass[]; wide?: boolean; home?: boolean }) {
  const f = useRef<HTMLIFrameElement>(null), box = useRef<HTMLDivElement>(null)
  const flat = useRef<HTMLDivElement>(null), [body, setBody] = useState<HTMLElement | null>(null), [k, setK] = useState(1), [h, setH] = useState(0)
  const W = wide ? 1280 : 390
  useEffect(() => {
    const go = () => {
      let d: Document | null = null; try { d = f.current!.contentDocument } catch { /* 막힌 창 */ }
      /* 작은 창을 못 쓰는 곳에서는 이 화면 안에 바로 그려요 */
      if (!d) return setBody(flat.current); if (!d.body) return
      d.documentElement.lang = 'ko'; if (document.documentElement.dataset.theme) d.documentElement.dataset.theme = document.documentElement.dataset.theme
      const D = d, css = [...document.querySelectorAll('link[rel=stylesheet],style')].map(n => D.importNode(n, true)) as HTMLElement[]
      css.forEach(n => { if (n instanceof HTMLLinkElement || 'href' in n) (n as HTMLLinkElement).href = (n as HTMLLinkElement).href }); d.head.replaceChildren(...css)
      const v = d.createElement('base'); v.href = document.baseURI; d.head.prepend(v)
      setBody(d.body)
    }
    go(); f.current?.addEventListener('load', go); const e = f.current; return () => e?.removeEventListener('load', go)
  }, [])
  useLayoutEffect(() => {
    const e = box.current!, fit = () => { const s = Math.min(1, e.clientWidth / W); setK(s); setH(e.clientHeight / s) }
    fit(); const o = new ResizeObserver(fit); o.observe(e); return () => o.disconnect()
  }, [W])
  return (
    <div className="ad-view" ref={box}>
      <iframe ref={f} title="홈페이지 미리보기" style={{ width: W, height: h, transform: `scale(${k})` }} />
      <div ref={flat} className="ad-flat" hidden={!body || body !== flat.current} style={{ width: W, height: h, transform: `scale(${k})` }} />
      {body && createPortal(
        <div className="stage" onClickCapture={e => { if ((e.target as Element).closest('a')) { e.preventDefault(); e.stopPropagation() } }}>
          <div className="phone"><div className="screen">
            {home ? <Home posts={posts} classes={classes} /> : <main className="art"><Article item={post} classes={classes} posts={posts} /></main>}
          </div></div>
        </div>, body)}
    </div>
  )
}
