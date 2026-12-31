'use client'
import { useState } from 'react'
import { BIN, now2, type State } from '@/lib/admin/posts'
import { api, DEMO } from './api'
import { clearLocal } from './editor'
import { name, Thumb } from './list'
import { Ask, Err, Field, Sheet, Spin } from './ui'

export function Settings({ data, set, close, out }: { data: State; set: (s: State) => void; close: () => void; out: () => void }) {
  const [at, setAt] = useState<'' | 'bin' | 'pw'>(''), [err, setErr] = useState(''), [say, setSay] = useState(''), [busy, setBusy] = useState(''), [ask, setAsk] = useState(false)
  const [a, setA] = useState(''), [b, setB] = useState('')
  const bin = data.items.filter(i => i.bin).sort((x, y) => y.bin! - x.bin!)
  const run = async (k: string, f: () => Promise<void>) => { setBusy(k); setErr(''); setSay(''); try { await f() } catch (e) { setErr((e as Error).message) } finally { setBusy('') } }
  if (at === 'bin') return (
    <Sheet title="최근 삭제한 글" close={close}>
      <Err>{err}</Err><p className="ad-say" role="status">{say}</p>
      {bin.length ? <ul className="list ad-binl">{bin.map(i => <li key={i.id} className="li"><Thumb n={now2(i).image} /><span><b>{name(i)}</b><small>{Math.max(1, Math.ceil(BIN - (Date.now() - i.bin!) / 864e5))}일 뒤 완전히 없어져요</small></span><button type="button" className="ad-tb" disabled={!!busy} onClick={() => run(i.id, async () => { set(await api<State>('restore', { id: i.id })); setSay(i.live ? '숨긴 글로 되살렸어요. 목록에서 ‘다시 보이기’를 누르면 홈페이지에 나와요.' : '작성 중으로 되살렸어요.') })}>{busy === i.id ? <Spin /> : '되살리기'}</button></li>)}</ul>
        : <div className="ad-empty"><b>삭제한 글이 없어요</b><p>삭제한 글은 {BIN}일 동안 여기에 남아요.</p></div>}
    </Sheet>)
  if (at === 'pw') return (
    <Sheet title="비밀번호 바꾸기" close={close}>
      <form onSubmit={e => { e.preventDefault(); void run('pw', async () => { await api('passwd', { old: a, password: b }); setAt(''); setA(''); setB(''); setSay('비밀번호를 바꿨어요. 다른 기기는 모두 로그아웃됐어요.') }) }}>
        <input type="text" name="username" autoComplete="username" value="monsterhoops" readOnly hidden />
        <div className="list"><Field label="지금 비밀번호">{p => <input {...p} type="password" autoComplete="current-password" value={a} onChange={e => setA(e.target.value)} required />}</Field>
          <Field label="새 비밀번호" hint="열두 글자 이상">{p => <input {...p} type="password" autoComplete="new-password" value={b} onChange={e => setB(e.target.value)} required />}</Field></div>
        <Err>{err}</Err><button className="ad-big" disabled={!!busy || !a || b.length < 12}>{busy ? <><Spin />바꾸는 중</> : '바꾸기'}</button>
      </form>
    </Sheet>)
  return (
    <Sheet title="설정" close={close}>
      <Err>{err}</Err><p className="ad-say" role="status">{say}</p>
      <div className="list"><button type="button" className="li go" onClick={() => setAt('bin')}><span>최근 삭제한 글</span><small>{bin.length || ''}</small></button></div>
      {!DEMO && <><div className="list ad-acts"><button type="button" className="li go" onClick={() => setAt('pw')}><span>비밀번호 바꾸기</span></button>
        <button type="button" className="li" disabled={!!busy} onClick={() => run('others', async () => { await api('others'); setSay('다른 기기를 모두 로그아웃했어요.') })}><span>다른 기기 모두 로그아웃</span>{busy === 'others' && <Spin />}</button></div>
        <p className="gf">휴대폰을 잃어버렸을 때 다른 기기에서 눌러 주세요.</p></>}
      <div className="list ad-acts"><button type="button" className="li bad" onClick={() => setAsk(true)}><span>로그아웃</span></button></div>
      {ask && <Ask title="로그아웃할까요?" text="서버에 저장된 글은 그대로예요. 아직 저장되지 않아 이 기기에만 있는 내용은 지워져요." close={() => setAsk(false)} acts={[{ name: '로그아웃', bad: true, go: () => { clearLocal(); void api('out').catch(() => {}).then(out) } }]} />}
    </Sheet>
  )
}
