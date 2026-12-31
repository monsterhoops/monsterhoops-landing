'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { now2, type State } from '@/lib/admin/posts'
import type { Klass, Post } from '@/lib/types'
import { api, ApiError, DEMO, linkToken, pageUrl } from './api'
import { Editor, Preview } from './editor'
import { List } from './list'
import { Login } from './login'
import { Settings } from './settings'
import { Spin } from './ui'

const mq = (q: string) => typeof matchMedia !== 'undefined' && matchMedia(q).matches
function useMq(q: string) { const [v, set] = useState(false); useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [q]); return v }
/* 넓은 화면은 목록과 편집을 나란히, 더 넓으면 미리보기까지 세 칸 */
const TWO = '(min-width:860px) and (min-height:480px)', THREE = '(min-width:1240px) and (min-height:480px)'

export function Admin({ classes }: { classes: Klass[] }) {
  const [at, setAt] = useState<'load' | 'login' | 'in' | 'off' | 'fail'>('load'), [ready, setReady] = useState(true), [token, setToken] = useState(''), [err, setErr] = useState('')
  const [data, setData] = useState<State | null>(null), [id, setId] = useState<string | null>(null), [set, setSet] = useState(false), [see, setSee] = useState<Post | null>(null)
  const two = useMq(TWO), three = useMq(THREE), root = useRef<HTMLDivElement>(null), mine = useRef(false)

  const start = useCallback(async () => {
    try { setData(await api<State>('list')); setAt('in') } catch (e) { const x = e as ApiError; if (x.code === 401) setAt('login'); else { setErr(x.message); setAt('fail') } }
  }, [])
  useEffect(() => {
    const t = linkToken(); setToken(t)
    api<{ ready: boolean; in: boolean }>('state').then(s => { setReady(s.ready); if (t) setAt('login'); else if (s.in) void start(); else setAt('login') }, (e: ApiError) => { setErr(e.message); setAt(e.more.off ? 'off' : 'fail') })
  }, [start])
  /* 로그인이 끝났으면 로그인 화면으로. 쓰던 내용은 이 기기에 남아 있다가 다시 열면 이어져요 */
  useEffect(() => { const f = () => setAt('login'); addEventListener('mh-out', f); return () => removeEventListener('mh-out', f) }, [])
  /* 주소 끝의 #글이름으로 어느 글인지 기억해요. 휴대폰의 뒤로 가기가 그대로 돼요 */
  useEffect(() => { const f = () => setId(/^#w-([a-z0-9-]+)$/.exec(location.hash)?.[1] ?? null); f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const open = (n: string) => { if (two && id) location.replace('#w-' + n); else { mine.current = true; location.hash = 'w-' + n } setId(n) }
  const close = useCallback(() => { if (mine.current && !mq(TWO)) { mine.current = false; history.back() } else { try { history.replaceState(null, '', location.pathname + location.search) } catch { location.hash = '' } setId(null) } }, [])
  /* 아이폰 자판이 올라오면 화면을 그만큼 줄여서 도구 줄이 자판 바로 위에 있게 해요 */
  useEffect(() => {
    const v = window.visualViewport; if (!v) return
    const f = () => { const s = document.documentElement.style; s.setProperty('--vh', v.height + 'px'); s.setProperty('--vt', Math.max(0, v.offsetTop) + 'px'); document.documentElement.classList.toggle('kb', innerHeight - v.height > 120) }
    f(); v.addEventListener('resize', f); v.addEventListener('scroll', f); return () => { v.removeEventListener('resize', f); v.removeEventListener('scroll', f) }
  }, [])
  const upd = useCallback((s: State) => setData(s), [])

  if (at === 'login') return <div className="ad"><Login token={token} ready={ready} done={() => { setToken(''); void start() }} /></div>
  if (at !== 'in' || !data) return <div className="ad"><main className="ad-login">{at === 'load' || (at === 'in' && !data) ? <Spin /> : <><h1>{at === 'off' ? '아직 연결 전이에요' : '열지 못했어요'}</h1><p>{err}</p>{at === 'fail' && <button type="button" className="ad-big" onClick={() => { setAt('load'); void start() }}>다시 해 보기</button>}</>}</main></div>
  const item = data.items.find(i => i.id === id && !i.bin), on = id && (item || /^n-/.test(id)) ? id : null
  const post = (i: State['items'][number]) => ({ slug: i.slug, kind: 'magazine', href: '/magazine/' + i.slug, order: 0, ...(i.live ?? now2(i)), ...(i.date && { date: i.date }) }) as Post
  return (
    <div className={'ad' + (on ? ' has' : '') + (two ? ' ad2' : '') + (three && on ? ' ad3' : '')} ref={root}>
      <nav className="ad-pane ad-list" aria-label="글 목록" inert={!!on && !two}><List data={data} set={upd} open={open} on={on} settings={() => setSet(true)}
        add={() => open('n-' + crypto.getRandomValues(new Uint32Array(2)).reduce((s, n) => s + n.toString(36), Date.now().toString(36)))}
        see={i => { if (DEMO) setSee(post(i)); else window.open(pageUrl(i.slug), '_blank', 'noopener') }} /></nav>
      {on ? <main className="ad-pane ad-write" key={on}><Editor id={on} item={item} data={data} set={upd} classes={classes} close={close} wide={two} look={three} /></main>
        : two && <main className="ad-pane ad-idle"><p>왼쪽에서 글을 고르거나 새 글을 써 보세요.</p></main>}
      {set && <Settings data={data} set={upd} close={() => setSet(false)} out={() => { setSet(false); setData(null); setId(null); setAt('login') }} />}
      {see && <Preview post={see} posts={[]} classes={classes} close={() => setSee(null)} />}
    </div>
  )
}

