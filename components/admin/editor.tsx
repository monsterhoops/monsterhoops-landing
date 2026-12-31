'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { blank, missing, now2, photosIn, published, same, type Doc, type Fields, type State } from '@/lib/admin/posts'
import type { Klass, Post } from '@/lib/types'
import { img } from '../paths'
import { api, ApiError, pageUrl, upload, DEMO } from './api'
import { Body, type BodyApi, type Mark } from './body'
import { Crop } from './crop'
import { drill, DRILLS, figure, okLink } from './md'
import { deep, read, shrink } from './photo'
import { Ask, Err, Field, Grow, I, lines, Menu, Sheet, Spin } from './ui'
import { View } from './view'

type It = State['items'][number]
type Save = 'ok' | 'wait' | 'busy' | 'local'
const KEY = 'mh-admin:'
const local = {
  get(id: string): { f: Fields; base: number; slug: string } | null { try { return JSON.parse(localStorage.getItem(KEY + id) ?? 'null') } catch { return null } },
  set(id: string, v: object | null) { try { v ? localStorage.setItem(KEY + id, JSON.stringify(v)) : localStorage.removeItem(KEY + id) } catch { /* 저장 못 하는 브라우저 */ } },
}
export const clearLocal = () => { try { Object.keys(localStorage).filter(k => k.startsWith(KEY)).forEach(k => localStorage.removeItem(k)) } catch { /* 무시 */ } }
const COLORS = ['#17120e', '#0b33b8', '#6b4700', '#4a3119', '#1d4a33', '#5a1a24']
const SAY: Record<Save, string> = { ok: '저장됨', wait: '저장 중', busy: '저장 중', local: '이 기기에만 저장됨' }

export function Editor({ id, item, data, set, classes, close, wide, look }: { id: string; item?: It; data: State; set: (s: State) => void; classes: Klass[]; close: () => void; wide: boolean; look: boolean }) {
  const first = useMemo(() => { const l = local.get(id); return l && l.base === (item?.at ?? 0) ? l : null }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [f, setF] = useState<Fields>(first?.f ?? (item ? now2(item) : blank(classes.find(k => k.slug === 'amateur')?.slug ?? classes[0].slug)))
  const [slug, setSlug] = useState(first?.slug ?? item?.slug ?? ''), [state, setState] = useState<Save>(first ? 'local' : 'ok'), [err, setErr] = useState('')
  const [clash, setClash] = useState<It | null>(null), [sheet, setSheet] = useState<'' | 'info' | 'photo' | 'view' | 'up' | 'link' | 'revs' | 'done'>(''), [ask, setAsk] = useState<'' | 'drop' | 'kill'>('')
  const [mark, setMark] = useState<Mark>({ bold: false, kind: '', link: '' }), [fig, setFig] = useState<HTMLElement | null>(null), [raw, setRaw] = useState<HTMLImageElement | null>(null), [busy, setBusy] = useState(false)
  const [hist, setHist] = useState({ past: 0, next: 0 })
  const cur = useRef({ f, slug, base: item?.at ?? 0 }); cur.current.f = f; cur.current.slug = slug
  const timer = useRef(0), job = useRef<Promise<boolean> | null>(null), dirty = useRef(!!first), body = useRef<BodyApi>(null), pick = useRef<HTMLInputElement>(null), pickBody = useRef<HTMLInputElement>(null), swap = useRef<HTMLElement | null>(null)

  /* ── 저절로 저장 ── */
  const flush = useCallback(async (): Promise<boolean> => {
    clearTimeout(timer.current)
    if (job.current) { await job.current; if (!dirty.current) return true }
    if (!dirty.current) return true
    dirty.current = false; setState('busy')
    const c = cur.current, sent = { f: c.f, slug: c.slug }
    const p = (async () => {
      try {
        const s = await api<State>('save', { id, fields: sent.f, slug: sent.slug, base: c.base }), me = s.items.find(i => i.id === id)!
        cur.current.base = me.at; if (cur.current.slug === sent.slug) setSlug(me.slug)
        set(s); setErr(''); if (!dirty.current) { local.set(id, null); setState('ok') } else local.set(id, { f: cur.current.f, slug: cur.current.slug, base: me.at })
        return true
      } catch (e) {
        dirty.current = true; setState('local')
        const x = e as ApiError; if (x.code === 409 && x.more.item) setClash(x.more.item as It); else if (x.code === 401) dispatchEvent(new Event('mh-out')); else setErr(x.code ? x.message : '')
        return false
      } finally { job.current = null }
    })()
    job.current = p; return p
  }, [id, set])
  const later = useCallback((ms = 1200) => {
    dirty.current = true; setState('wait'); local.set(id, { f: cur.current.f, slug: cur.current.slug, base: cur.current.base })
    clearTimeout(timer.current); timer.current = window.setTimeout(() => void flush(), ms)
  }, [flush, id])
  useEffect(() => {
    if (first) void flush()
    const hide = () => { if (document.visibilityState === 'hidden' && dirty.current) void flush() }, on = () => { if (dirty.current) void flush() }
    document.addEventListener('visibilitychange', hide); addEventListener('online', on)
    return () => { document.removeEventListener('visibilitychange', hide); removeEventListener('online', on); clearTimeout(timer.current); if (dirty.current) void flush() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* ── 되돌리기: 글, 사진, 색을 모두 한 줄로 세워 둬요 ── */
  const past = useRef<Fields[]>([]), next = useRef<Fields[]>([]), last = useRef<{ k: string; t: number }>({ k: '', t: 0 })
  const count = () => setHist({ past: past.current.length, next: next.current.length })
  const put = useCallback((p: Partial<Fields>, step = false) => {
    const o = cur.current.f, n = { ...o, ...p }; if (same(o, n)) return
    const k = Object.keys(p).join(), t = Date.now()
    if (step || k !== last.current.k || t - last.current.t > 900) { past.current.push(o); if (past.current.length > 200) past.current.shift() }
    last.current = { k: step ? '' : k, t }; next.current = []; cur.current.f = n; setF(n); count(); later()
  }, [later])
  const undo = useCallback((redo = false) => {
    const [a, b] = redo ? [next.current, past.current] : [past.current, next.current], v = a.pop(); if (!v) return
    b.push(cur.current.f); last.current = { k: '', t: 0 }; cur.current.f = v; setF(v); count(); later()
  }, [later])

  const live = !!item?.live, gaps = missing(f), changed = !live || !same(f, item!.live)
  const post = { slug: slug || 'new', kind: 'magazine', href: '/magazine/' + slug, ...f, order: 0, title: f.title || '제목', kicker: f.kicker || '작은 제목', summary: f.summary || '한 줄 소개', image: f.image || 'gym.jpg', ...(item?.date && { date: item.date }) } as Post
  const all = useMemo(() => {
    const d = { v: 1, order: data.order, items: Object.fromEntries(data.items.map(i => [i.id, i])), seen: [] } as Doc, L = published(d), n = L.findIndex(p => p.slug === item?.slug)
    if (n >= 0) L[n] = { ...post, cover: L[n].cover }; else L.splice(L.length ? 1 : 0, 0, post)
    return L
  }, [data, f, slug]) // eslint-disable-line react-hooks/exhaustive-deps
  if (all[0]?.slug === post.slug) post.cover = true

  /* ── 사진 ── */
  const photo = async (file: File | undefined, put1: (i: HTMLImageElement) => void | Promise<void>) => {
    if (!file) return; setErr(''); setBusy(true)
    try { await put1(await read(file)) } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const intoBody = (file?: File) => photo(file, async i => {
    const n = await upload(await shrink(i)), old = swap.current; swap.current = null
    if (old?.isConnected) { old.dataset.img = n; old.querySelector('img')!.src = img(n); body.current?.change() } else body.current?.insert(figure(n))
  })
  const up = async () => {
    setBusy(true); setErr('')
    try {
      if (!await flush()) { setSheet(''); return }
      const s = await api<State>('publish', { id, fields: cur.current.f, slug: cur.current.slug, base: cur.current.base }), me = s.items.find(i => i.id === id)!
      cur.current.base = me.at; setSlug(me.slug); set(s); local.set(id, null); setSheet('done')
    } catch (e) { const x = e as ApiError; if (x.more?.item) { setClash(x.more.item as It); setSheet('') } else setErr(x.message) } finally { setBusy(false) }
  }
  const act = async (op: string, more: object = {}, leave = false) => {
    setErr(''); clearTimeout(timer.current)
    try {
      if (op !== 'discard' && op !== 'remove') await flush(); else { await job.current; dirty.current = false }
      if (leave && !item) { local.set(id, null); close(); return }
      const s = await api<State>(op, { id, base: cur.current.base, ...more }), me = s.items.find(i => i.id === id)!
      cur.current.base = me.at; local.set(id, null); set(s); if (leave) close(); else setState('ok'); return me
    } catch (e) { setErr((e as Error).message) }
  }
  const load = (n: Fields) => { past.current.push(cur.current.f); next.current = []; cur.current.f = n; setF(n); count(); setSheet('') }
  const tool = (label: string, icon: React.ReactNode, go: () => void, on?: boolean, off?: boolean) =>
    <button type="button" className="ad-ib" aria-label={label} title={label} aria-pressed={on} disabled={off} onPointerDown={e => e.preventDefault()} onClick={go}>{icon}</button>
  const go = <button type="button" className="ad-go" onClick={() => setSheet('up')} disabled={live && !changed && !item?.hidden}>올리기</button>

  return (
    <>
      <header className="ad-top">
        {wide ? <span className="ad-wt">{item?.hidden ? '숨긴 글' : live ? '홈페이지에 나온 글' : '작성 중인 글'}</span> : <button type="button" className="ad-ib" aria-label="목록으로" onClick={close}>{I.back}</button>}
        <p className="ad-st" role="status">{(state !== 'ok' || item?.draft || live || f !== first?.f) && (state === 'ok' && !item ? '' : SAY[state])}</p>
        {!look && <button type="button" className="ad-ib" aria-label="미리보기" title="미리보기" onClick={() => setSheet('view')}>{I.eye}</button>}
        <Menu label="더 보기" icon={I.more} acts={[
          { name: '글 정보', go: () => setSheet('info') },
          live && { name: '지난 내용 보기', go: () => setSheet('revs') },
          live && item!.draft && { name: '고친 내용 버리기', bad: true, go: () => setAsk('drop') },
          live && !item!.hidden && { name: '숨기기', go: () => void act('hide', { hidden: true }) },
          item?.hidden && { name: '다시 보이기', go: () => void act('hide', { hidden: false }) },
          { name: '삭제', bad: true, go: () => setAsk('kill') },
        ]} />
        {go}
      </header>
      <div className="ad-scroll ad-ed">
        <Err>{err}</Err>
        {state === 'local' && !clash && !err && <p className="gf">인터넷이 다시 연결되면 저절로 저장해요. 그때까지 이 창을 닫아도 이 기기에 남아 있어요.</p>}
        <div className="ad-hero" style={{ '--c': f.color } as React.CSSProperties}>
          {f.image ? <img src={img(f.image)} alt="" /> : <button type="button" className="ad-add" onClick={() => setSheet('photo')}>{I.photo}<b>표지 사진 고르기</b></button>}
          {f.image && <button type="button" className="ad-chg" onClick={() => setSheet('photo')}>사진 바꾸기</button>}
          <div>
            <input className="k" aria-label="작은 제목" placeholder="작은 제목 (예: 훈련 노트)" value={f.kicker} maxLength={24} onChange={e => put({ kicker: e.target.value })} enterKeyHint="next" />
            <Grow className="t" aria-label="제목" placeholder="제목" value={f.title} maxLength={80} onChange={e => put({ title: e.target.value.replace(/\n{2,}/g, '\n') })} />
            <Grow className="s" aria-label="한 줄 소개" placeholder="한 줄 소개" value={f.summary} maxLength={120} enterKeyHint="next" onChange={e => put({ summary: e.target.value.replace(/\n/g, '') })} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); body.current?.focus() } }} />
          </div>
        </div>
        <Body ref={body} value={f.body} onChange={b => put({ body: b })} onMark={setMark} onFigure={setFig} onPhoto={x => void intoBody(x)} onUndo={undo} />
      </div>
      <div className="ad-bar" role="toolbar" aria-label="본문 도구">
        <Menu up={!wide} label="넣기" icon={busy ? <Spin /> : I.plus} acts={[
          { name: '사진', icon: I.photo, go: () => { swap.current = null; pickBody.current!.click() } },
          { name: '링크', icon: I.link, go: () => setSheet('link') },
          ...Object.entries(DRILLS).map(([k, n]) => ({ name: '움직이는 그림: ' + n, icon: I.ball, go: () => body.current!.insert(drill(k)) })),
        ]} />
        <i />
        {tool('굵게', I.bold, () => body.current!.bold(), mark.bold)}
        {tool('강조 한 줄', I.quote, () => body.current!.kind('blockquote'), mark.kind === 'blockquote')}
        {tool('점 목록', I.ul, () => body.current!.kind('ul'), mark.kind === 'ul')}
        {tool('번호 목록', I.ol, () => body.current!.kind('ol'), mark.kind === 'ol')}
        <i />
        {tool('되돌리기', I.undo, () => undo(), undefined, !hist.past)}
        {tool('다시 실행', I.redo, () => undo(true), undefined, !hist.next)}
      </div>
      {look && <aside className="ad-look"><Preview post={post} posts={all} classes={classes} /></aside>}
      <input ref={pick} type="file" accept="image/*" hidden onChange={e => { const x = e.target.files?.[0]; e.target.value = ''; void photo(x, i => { setSheet(''); setRaw(i) }) }} />
      <input ref={pickBody} type="file" accept="image/*" hidden onChange={e => { const x = e.target.files?.[0]; e.target.value = ''; void intoBody(x) }} />

      {sheet === 'photo' && <Photos now={f.image} data={data} close={() => setSheet('')} file={() => pick.current!.click()} err={err} busy={busy} choose={(n, c) => { put({ image: n, ...(c && { color: c }) }, true); setSheet('') }} />}
      {raw && <Crop img={raw} close={() => setRaw(null)} done={async r => { const n = await upload(r.blob); put({ image: n, color: r.color }, true); setRaw(null) }} />}
      {sheet === 'info' && <Info f={f} slug={slug} item={item} classes={classes} put={p => put(p, true)} setSlug={s => { cur.current.slug = s; setSlug(s); later(600) }} close={() => setSheet('')} err={err} />}
      {sheet === 'link' && <Linker hold={() => body.current!.hold()} close={() => setSheet('')} done={(u, t) => { setSheet(''); setTimeout(() => body.current!.link(u, t)) }} />}
      {sheet === 'view' && <Preview post={post} posts={all} classes={classes} close={() => setSheet('')} />}
      {sheet === 'revs' && <Revs id={id} close={() => setSheet('')} load={n => { load(n); later(0) }} />}
      {fig && <Figure fig={fig} close={() => setFig(null)} change={() => body.current!.change()} swap={() => { swap.current = fig; pickBody.current!.click() }} />}
      {sheet === 'up' && (
        <Sheet title={live ? '고친 내용 올리기' : '홈페이지에 올리기'} close={() => { setErr(''); setSheet('') }}>
          {gaps.length ? <><p className="ad-say">아래를 채우면 올릴 수 있어요.</p><ul className="list">{gaps.map(g => <li className="li" key={g.k}>{g.name}</li>)}</ul></> : (
            <>
              <div className="ad-sum" style={{ background: f.color }}><img src={img(f.image)} alt="" /><div><small>{f.kicker}</small><b>{lines(f.title)}</b><p>{f.summary}</p></div></div>
              <p className="ad-say">{live ? (item!.hidden ? '숨겨 둔 글이 고친 내용으로 다시 보여요.' : '지금 나온 글이 고친 내용으로 바뀌어요. 전 내용은 ‘지난 내용 보기’에 남아요.') : '누구나 볼 수 있게 매거진의 새 글 맨 앞에 나와요. 표지는 그대로예요.'}</p>
              <p className="gf">주소: monsterhoops.kr/magazine/{slug}{live ? '' : '\n올린 뒤에는 주소를 바꿀 수 없어요. 바꾸려면 글 정보에서 먼저 고쳐 주세요.'}</p>
              <Err>{err}</Err>
              <button type="button" className="ad-big" disabled={busy} onClick={up}>{busy ? <><Spin />올리는 중</> : live ? '고친 내용 올리기' : '홈페이지에 올리기'}</button>
            </>)}
        </Sheet>)}
      {sheet === 'done' && (
        <Sheet title="올렸어요" close={() => setSheet('')} small>
          <p className="ad-say">{DEMO ? '시안이라 실제 홈페이지에는 올라가지 않았어요. 연결한 뒤에는 바로 홈페이지에 나와요.' : '홈페이지에 나왔어요. 이미 열어 둔 화면은 새로고침하면 바뀌어요.'}</p>
          {DEMO ? <button type="button" className="ad-big" onClick={() => setSheet('view')}>어떻게 나오는지 보기</button> : <a className="ad-big" href={pageUrl(slug)} target="_blank" rel="noopener">홈페이지에서 보기</a>}
        </Sheet>)}
      {ask === 'drop' && <Ask title="고친 내용을 버릴까요?" text="홈페이지에 나온 내용으로 돌아가요." close={() => setAsk('')} acts={[{ name: '고친 내용 버리기', bad: true, go: async () => { setAsk(''); const o = item!.live!; if (await act('discard')) { load(o); dirty.current = false; setState('ok') } } }]} />}
      {ask === 'kill' && <Ask title="이 글을 삭제할까요?" text={(live && !item!.hidden ? '홈페이지에서 바로 사라져요. ' : '') + '30일 동안은 설정에서 되살릴 수 있어요.'} close={() => setAsk('')} acts={[{ name: '삭제', bad: true, go: () => { setAsk(''); void act('remove', {}, true) } }]} />}
      {clash && <Ask title="다른 기기에서 이 글을 고쳤어요" text="어느 쪽으로 이어 쓸까요? 고르지 않은 쪽의 내용은 없어져요." acts={[
        { name: '이 기기의 내용', go: () => { cur.current.base = clash.at; setClash(null); dirty.current = true; void flush() } },
        { name: '다른 기기의 내용', go: () => { cur.current.base = clash.at; dirty.current = false; local.set(id, null); load(now2(clash)); setState('ok'); setClash(null); void api<State>('list').then(set, () => {}) } }]} />}
    </>
  )
}

/** 표지 사진 고르기: 휴대폰 사진, 또는 홈페이지에 이미 있는 사진 */
function Photos({ now, data, choose, file, close, err, busy }: { now: string; data: State; choose: (n: string, color?: string) => void; file: () => void; close: () => void; err: string; busy: boolean }) {
  const [names, setNames] = useState<string[]>([])
  useEffect(() => { api<{ names: string[] }>('gallery').then(r => setNames(r.names), () => {}) }, [])
  const used = data.items.filter(i => !i.bin).flatMap(i => [i.draft, i.live]).filter(Boolean) as Fields[], L = [...new Set([...used.flatMap(photosIn), ...names])]
  return (
    <Sheet title="표지 사진" close={close}>
      <button type="button" className="ad-big" disabled={busy} onClick={file}>{busy ? <><Spin />사진 여는 중</> : '내 사진에서 고르기'}</button>
      <Err>{err}</Err>
      <h3 className="gh">홈페이지에 있는 사진</h3>
      <div className="ad-grid">{L.map((n, i) => <button type="button" key={n} aria-label={`사진 ${i + 1}`} aria-pressed={n === now} onClick={() => choose(n, used.find(f => f.image === n)?.color)}><img src={img(n)} alt="" loading="lazy" />{n === now && <span>{I.check}</span>}</button>)}</div>
    </Sheet>
  )
}
function Info({ f, slug, item, classes, put, setSlug, close, err }: { f: Fields; slug: string; item?: It; classes: Klass[]; put: (p: Partial<Fields>) => void; setSlug: (s: string) => void; close: () => void; err: string }) {
  const [own, setOwn] = useState(f.color)
  return (
    <Sheet title="글 정보" close={close}>
      <div className="list">
        <Field label="이어 줄 수업" hint="글 끝에 이 수업으로 가는 버튼이 나와요.">{p => <><select {...p} value={f.class} onChange={e => put({ class: e.target.value })}>{classes.map(k => <option key={k.slug} value={k.slug}>{lines(k.title)}</option>)}</select>{I.updown}</>}</Field>
        <Field label="주소" err={/주소/.test(err) ? err : ''} hint={item?.live ? '올린 글의 주소는 바꿀 수 없어요. 이미 보낸 링크가 끊기지 않게 하려는 거예요.' : '영어 소문자, 숫자, 하이픈(-)만 써요. 비워 두면 날짜로 정해요.'}>{p => <><span className="ad-pre">/magazine/</span><input {...p} value={slug} readOnly={!!item?.live} onChange={e => setSlug(e.target.value.toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, ''))} autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="url" placeholder="first-shot" maxLength={60} /></>}</Field>
      </div>
      <h3 className="gh">카드 색</h3>
      <div className="list ad-col" role="radiogroup" aria-label="카드 색">
        {[...new Set([own, ...COLORS])].map((c, i) => <button type="button" role="radio" aria-checked={c === f.color} aria-label={i ? `색 ${i}` : '지금 색'} key={c} style={{ background: c }} onClick={() => put({ color: c })}>{c === f.color && I.check}</button>)}
        <label title="다른 색"><input type="color" aria-label="다른 색 고르기" value={f.color} onChange={e => { const v = e.target.value.match(/\w\w/g)!.map(x => parseInt(x, 16)), c = deep(v); setOwn(c); put({ color: c }) }} />{I.plus}</label>
      </div>
      <p className="gf">사진을 새로 넣으면 사진에서 어울리는 색을 골라요. 흰 글자가 잘 읽히게 너무 밝은 색은 어둡게 바꿔요.</p>
      {item?.date && <p className="gf">올린 날: {item.date}</p>}
    </Sheet>
  )
}
function Linker({ hold, done, close }: { hold: () => { text: string; href: string }; done: (u: string, t: string) => void; close: () => void }) {
  const [v] = useState(hold), [u, setU] = useState(v.href), [t, setT] = useState(v.text), [e, setE] = useState('')
  const go = (ev: React.FormEvent) => {
    ev.preventDefault(); let x = u.trim(); if (/^[\w-]+(\.[\w-]+)+/.test(x)) x = 'https://' + x
    if (!okLink(x)) return setE('https://로 시작하는 주소를 넣어 주세요.'); done(x, t.trim() || x.replace(/^https?:\/\//, ''))
  }
  return (
    <Sheet title={v.href ? '링크 고치기' : '링크 넣기'} close={close} small>
      <form onSubmit={go} noValidate><div className="list">
        <Field label="주소" err={e}>{p => <input {...p} type="url" inputMode="url" autoFocus autoCapitalize="none" value={u} onChange={x => { setU(x.target.value); setE('') }} placeholder="https://" />}</Field>
        <Field label="보이는 글자">{p => <input {...p} value={t} onChange={x => setT(x.target.value)} placeholder="비우면 주소가 보여요" />}</Field></div>
        <button className="ad-big" type="submit">{v.href ? '고치기' : '넣기'}</button>
        {v.href && <button type="button" className="ln bad" onClick={() => done('', v.text)}>링크만 빼기</button>}
      </form>
    </Sheet>
  )
}
/** 본문 사진과 움직이는 그림을 눌렀을 때 */
function Figure({ fig, close, change, swap }: { fig: HTMLElement; close: () => void; change: () => void; swap: () => void }) {
  const [cap, setCap] = useState(fig.dataset.cap ?? ''), pic = !!fig.dataset.img, [, draw] = useState(0)
  const save = (c: string) => { setCap(c); fig.dataset.cap = c; fig.querySelector('span')!.textContent = c || '설명 넣기'; change() }
  const move = (d: number) => { const n = d < 0 ? fig.previousElementSibling : fig.nextElementSibling; if (n) { d < 0 ? n.before(fig) : n.after(fig); fig.scrollIntoView({ block: 'nearest' }); change(); draw(x => x + 1) } }
  return (
    <Sheet title={pic ? '사진' : '움직이는 그림'} close={close} small>
      {pic && <div className="list"><Field label="사진 설명" hint="사진 아래에 작게 나와요. 비워 둬도 돼요.">{p => <input {...p} value={cap} maxLength={120} onChange={e => save(e.target.value)} enterKeyHint="done" onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) close() }} />}</Field></div>}
      <div className="list ad-acts">
        {pic && <button type="button" className="li" onClick={() => { close(); swap() }}><span>다른 사진으로 바꾸기</span></button>}
        <button type="button" className="li" disabled={!fig.previousElementSibling} onClick={() => move(-1)}><span>위로 옮기기</span>{I.up}</button>
        <button type="button" className="li" disabled={!fig.nextElementSibling} onClick={() => move(1)}><span>아래로 옮기기</span>{I.down}</button>
        <button type="button" className="li bad" onClick={() => { fig.remove(); change(); close() }}><span>글에서 빼기</span></button>
      </div>
    </Sheet>
  )
}
function Revs({ id, load, close }: { id: string; load: (f: Fields) => void; close: () => void }) {
  const [L, setL] = useState<{ t: number; f: Fields }[] | null>(null), [err, setErr] = useState('')
  useEffect(() => { api<{ revs: { t: number; f: Fields }[] }>('revs', { id }).then(r => setL(r.revs), e => setErr((e as Error).message)) }, [id])
  return (
    <Sheet title="지난 내용" close={close}>
      <Err>{err}</Err>
      {L?.length ? <><div className="list">{L.map(r => <button type="button" className="li" key={r.t} onClick={() => load(r.f)}><span><b>{lines(r.f.title)}</b><small>{r.t < 1e6 ? '처음 홈페이지에 있던 내용' : new Date(r.t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '에 올린 내용'}</small></span></button>)}</div><p className="gf">누르면 편집 화면으로 불러와요. 올리기 전까지 홈페이지는 그대로예요.</p></>
        : L && <div className="ad-empty"><b>지난 내용이 없어요</b><p>고친 내용을 올리면 전 내용이 다섯 개까지 여기에 남아요.</p></div>}
    </Sheet>
  )
}
export function Preview({ post, posts, classes, close }: { post: Post; posts: Post[]; classes: Klass[]; close?: () => void }) {
  const [home, setHome] = useState(false), [pc, setPc] = useState(false)
  const seg = <div className="ad-segs"><div className="seg" role="group" aria-label="볼 화면"><button type="button" aria-pressed={!home} onClick={() => setHome(false)}>글</button><button type="button" aria-pressed={home} onClick={() => setHome(true)}>첫 화면</button></div>
    <div className="seg" role="group" aria-label="기기"><button type="button" aria-pressed={!pc} onClick={() => setPc(false)}>휴대폰</button><button type="button" aria-pressed={pc} onClick={() => setPc(true)}>PC</button></div></div>
  const v = <View post={post} posts={posts} classes={classes} home={home} wide={pc} />
  return close ? <Sheet title="미리보기" close={close} full>{seg}{v}</Sheet> : <><h2 className="vh">미리보기</h2>{seg}{v}</>
}
