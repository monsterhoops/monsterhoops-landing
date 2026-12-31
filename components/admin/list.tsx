'use client'
import { useEffect, useRef, useState } from 'react'
import { now2, type State } from '@/lib/admin/posts'
import { img } from '../paths'
import { api, ApiError, DEMO } from './api'
import { Ask, Err, I, lines, Menu, Spin } from './ui'

type It = State['items'][number]
export const name = (i: It) => lines(now2(i).title).trim() || '제목 없는 글'
const day = (t: number) => t < 1e6 ? '' : new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })
export const Thumb = ({ n }: { n: string }) => n ? <img src={img(n)} alt="" width={56} height={56} loading="lazy" /> : <span className="ad-no">{I.photo}</span>

export function List({ data, set, open, on, add, settings, see }: { data: State; set: (s: State) => void; open: (id: string) => void; on: string | null; add: () => void; settings: () => void; see: (i: It) => void }) {
  const [sort, setSort] = useState<string[] | null>(null), [busy, setBusy] = useState(''), [err, setErr] = useState(''), [kill, setKill] = useState<It | null>(null), [say, setSay] = useState('')
  const ul = useRef<HTMLUListElement>(null)
  const by = Object.fromEntries(data.items.map(i => [i.id, i])), alive = data.items.filter(i => !i.bin)
  const drafts = alive.filter(i => !i.live).sort((a, b) => b.at - a.at), hidden = data.order.map(id => by[id]).filter(i => i?.hidden), shown = (sort ?? data.order).map(id => by[id]).filter(i => i && !i.hidden && !i.bin)
  const run = async (op: string, body: object, what: string) => {
    setBusy(what); setErr('')
    try { set(await api<State>(op, body)); return true } catch (e) { setErr((e as Error).message); if ((e as ApiError).code === 409) set(await api<State>('list')); return false } finally { setBusy('') }
  }
  const move = (id: string, to: number) => {
    const L = shown.map(i => i.id), a = L.indexOf(id); to = Math.min(L.length - 1, Math.max(0, to)); if (a === to) return
    L.splice(a, 1); L.splice(to, 0, id)
    setSort([...L, ...hidden.map(i => i.id)]); setSay(`${name(by[id])}, ${L.length}개 중 ${to + 1}번째${to === 0 ? ', 표지' : ''}`)
  }
  const place = (id: string, to: number) => { const L = shown.map(i => i.id).filter(x => x !== id); L.splice(to, 0, id); return run('order', { order: [...L, ...hidden.map(i => i.id)] }, id) }

  /* 손잡이를 잡고 끌면 줄이 손가락을 따라가고, 다른 줄이 자리를 비켜 줘요 */
  const drag = useRef<{ id: string; y: number; el: HTMLElement } | null>(null)
  const down = (e: React.PointerEvent<HTMLButtonElement>, id: string) => { e.currentTarget.setPointerCapture(e.pointerId); const el = e.currentTarget.closest('li')!; drag.current = { id, y: e.clientY, el }; el.classList.add('lift') }
  const go = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return
    const dy = e.clientY - d.y; d.el.style.translate = `0 ${dy}px`
    const L = shown.map(i => i.id), n = L.indexOf(d.id), rows = [...ul.current!.children] as HTMLElement[], H = d.el.offsetHeight
    const step = dy > H * .6 ? 1 : dy < -H * .6 ? -1 : 0
    if (step && rows[n + step]) { d.y += step * rows[n + step].offsetHeight; d.el.style.translate = `0 ${e.clientY - d.y}px`; move(d.id, n + step) }
    const s = ul.current!.closest<HTMLElement>('.ad-scroll')!, b = s.getBoundingClientRect(); if (e.clientY > b.bottom - 60) s.scrollBy(0, 8); else if (e.clientY < b.top + 90) s.scrollBy(0, -8)
  }
  const drop = () => { const d = drag.current; if (d) { d.el.style.translate = ''; d.el.classList.remove('lift'); drag.current = null } }
  const same = !sort || sort.every((x, i) => data.order.filter(id => !by[id].hidden)[i] === x || i >= shown.length)
  useEffect(() => { if (sort) ul.current?.querySelector<HTMLElement>('.ad-grip')?.focus({ preventScroll: true }) }, [!!sort]) // eslint-disable-line react-hooks/exhaustive-deps

  const row = (i: It, n: number, live: boolean) => {
    const f = now2(i), cover = live && n === 0
    const acts = [
      live && { name: '홈페이지에서 보기', icon: I.eye, go: () => see(i) },
      live && !cover && { name: '표지로 올리기', icon: I.up, go: () => void place(i.id, 0) },
      live && { name: '숨기기', go: () => void run('hide', { id: i.id, hidden: true }, i.id) },
      i.hidden && { name: '다시 보이기', icon: I.eye, go: () => void run('hide', { id: i.id, hidden: false }, i.id) },
      { name: '삭제', bad: true, go: () => setKill(i) },
    ]
    return (
      <li key={i.id} className={(on === i.id && !sort ? 'on ' : '') + (cover ? 'cov' : '')}>
        {sort ? <div className="ad-row"><Thumb n={f.image} /><span><b>{name(i)}</b><small>{cover ? '표지' : `${n + 1}번째`}</small></span></div>
          : <button type="button" className="ad-row" onClick={() => open(i.id)} aria-current={on === i.id || undefined}><Thumb n={f.image} /><span><b>{name(i)}</b><small>{cover && <em>표지</em>}{i.live && i.draft ? <strong>고친 내용 있음</strong> : live ? f.kicker : i.hidden ? '숨김' : day(i.at) && day(i.at) + '에 씀'}</small></span></button>}
        {sort ? <span className="ad-mv">
          <button type="button" className="ad-ib" aria-label={`${name(i)} 위로`} disabled={n === 0} onClick={() => move(i.id, n - 1)}>{I.up}</button>
          <button type="button" className="ad-ib" aria-label={`${name(i)} 아래로`} disabled={n === shown.length - 1} onClick={() => move(i.id, n + 1)}>{I.down}</button>
          <button type="button" className="ad-ib ad-grip" aria-label={`${name(i)} 끌어서 옮기기. 화살표 키로도 옮겨요`} onPointerDown={e => down(e, i.id)} onPointerMove={go} onPointerUp={drop} onPointerCancel={drop}
            onKeyDown={e => { const s = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (s) { e.preventDefault(); move(i.id, n + s) } }}>{I.grip}</button></span>
          : busy === i.id ? <span className="ad-ib"><Spin /></span> : <Menu label={`${name(i)} 더 보기`} icon={I.more} acts={acts} />}
      </li>
    )
  }
  return (
    <>
      <header className="ad-top">
        {sort ? <><button type="button" className="ad-tb" onClick={() => setSort(null)}>취소</button><h2>순서 바꾸기</h2><button type="button" className="ad-go" disabled={busy === 'sort'} onClick={async () => { if (same || await run('order', { order: sort }, 'sort')) setSort(null) }}>{busy === 'sort' ? <Spin /> : '완료'}</button></>
          : <><button type="button" className="ad-ib" aria-label="설정" title="설정" onClick={settings}>{I.set}</button><h2 className="fade" aria-hidden>매거진</h2><button type="button" className="ad-go" onClick={add}>새 글</button></>}
      </header>
      <div className="ad-scroll" onScroll={e => e.currentTarget.parentElement!.classList.toggle('past', e.currentTarget.scrollTop > 40)}>
        {!sort && <h1>매거진</h1>}
        {!sort && DEMO && <p className="ad-say">시안이에요. 여기서 한 일은 이 창에만 남고, 실제 홈페이지는 바뀌지 않아요. 새로고침하면 처음으로 돌아가요.</p>}
        <Err>{err}</Err><p className="vh" aria-live="polite">{say}</p>
        {!sort && drafts.length > 0 && <section><h3>작성 중</h3><ul>{drafts.map((i, n) => row(i, n, false))}</ul></section>}
        <section><div className="ad-h"><h3>홈페이지에 나온 글</h3>{!sort && shown.length > 1 && <button type="button" onClick={() => { setErr(''); setSort([...data.order.filter(id => !by[id].hidden), ...hidden.map(i => i.id)]) }}>순서 바꾸기</button>}</div>
          {shown.length ? <ul ref={ul}>{shown.map((i, n) => row(i, n, true))}</ul> : <div className="ad-empty"><b>아직 올린 글이 없어요</b><p>새 글을 쓰고 올리면 여기에 나와요.</p></div>}
          <p className="gf">맨 위 글이 첫 화면의 큰 표지가 돼요.</p></section>
        {!sort && hidden.length > 0 && <section><h3>숨긴 글</h3><ul>{hidden.map((i, n) => row(i, n, false))}</ul><p className="gf">홈페이지에 보이지 않아요. 주소로 들어와도 열리지 않아요.</p></section>}
      </div>
      {kill && <Ask title={`‘${name(kill)}’ 글을 삭제할까요?`} text={kill.live && !kill.hidden ? '홈페이지에서 바로 사라져요. 30일 동안은 설정에서 되살릴 수 있어요.' : '30일 동안은 설정에서 되살릴 수 있어요.'} close={() => setKill(null)} acts={[
        { name: '삭제', bad: true, go: () => { void run('remove', { id: kill.id }, kill.id); setKill(null) } },
        ...(kill.live && !kill.hidden ? [{ name: '삭제 대신 숨기기', go: () => { void run('hide', { id: kill.id, hidden: true }, kill.id); setKill(null) } }] : [])]} />}
    </>
  )
}
