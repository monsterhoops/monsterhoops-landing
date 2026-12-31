'use client'
import { useState } from 'react'
import { Logo } from '../card'
import { api, DEMO } from './api'
import { Err, Field, Spin } from './ui'

/** 로그인, 그리고 한 번짜리 링크로 비밀번호 정하기 */
export function Login({ token, ready, done }: { token: string; ready: boolean; done: () => void }) {
  const [a, setA] = useState(''), [b, setB] = useState(''), [show, setShow] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (DEMO) return done()
    if (token && a !== b) return setErr('두 칸의 비밀번호가 달라요.')
    setBusy(true)
    try { await (token ? api('setup', { token, password: a }) : api('login', { password: a })); done() } catch (x) { setErr((x as Error).message); setBusy(false) }
  }
  return (
    <main className="ad-login"><Logo size={64} /><h1>{token ? '비밀번호 정하기' : '홈페이지 관리'}</h1>
      <p>{DEMO ? '시안이라 비밀번호 없이 들어가요. 연결하면 이 자리에 비밀번호 칸이 나와요.' : token ? '열두 글자 이상으로 정해 주세요. 다른 곳에서 쓰지 않는 비밀번호가 좋아요.' : ready ? '글을 쓰고 고치려면 로그인해 주세요.' : '아직 비밀번호를 정하지 않았어요. 받은 링크로 먼저 비밀번호를 정해 주세요.'}</p>
      {(token || ready || DEMO) && <form onSubmit={go}>
        {/* 비밀번호 앱이 이 사이트의 로그인으로 기억하게 해요 */}
        <input type="text" name="username" autoComplete="username" value="monsterhoops" readOnly hidden />
        {!DEMO && <div className="list">
          <Field label="비밀번호">{p => <input {...p} type={show ? 'text' : 'password'} name="password" autoComplete={token ? 'new-password' : 'current-password'} value={a} onChange={e => setA(e.target.value)} required autoFocus />}</Field>
          {token && <Field label="한 번 더">{p => <input {...p} type={show ? 'text' : 'password'} autoComplete="new-password" value={b} onChange={e => setB(e.target.value)} required />}</Field>}
        </div>}
        {token && <label className="li ck list"><span>비밀번호 보기</span><input type="checkbox" role="switch" checked={show} onChange={e => setShow(e.target.checked)} /></label>}
        <Err>{err}</Err>
        <button className="ad-big" type="submit" disabled={busy || (!DEMO && !a)}>{busy ? <><Spin />확인하는 중</> : token ? '정하고 들어가기' : '로그인'}</button>
      </form>}
    </main>
  )
}
