'use client'
import { createContext, useContext, useEffect, useState } from 'react'
import { SITE } from '@/lib/site'
import { shareUrl } from './nav'
import { Logo } from './card'

/** 문의 창을 여는 함수. 자바스크립트가 없으면 카톡으로 바로 가요. */
export const AskCtx = createContext<() => void>(() => {})

export function AskButton({ className, children, label }: { className: string; children: React.ReactNode; label?: string }) {
  const ask = useContext(AskCtx)
  return (
    <a className={className} href={SITE.kakao} aria-label={label} role="button" aria-haspopup="dialog"
      onClick={e => { e.preventDefault(); ask() }} onKeyDown={e => { if (e.key === ' ') { e.preventDefault(); ask() } }}>{children}</a>
  )
}
export const Me = () => <AskButton className="me" label="몬스터훕스 소개"><Logo /></AskButton>

/** 큰 제목 위의 작은 줄. 날짜는 보는 사람의 기기 날짜예요. */
export function Today() {
  const [day, setDay] = useState('')
  useEffect(() => setDay(new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })), [])
  return <p>몬스터훕스{day && ' · ' + day}</p>
}

/** 휴대폰의 공유 창을 열고, 없는 브라우저에서는 주소를 복사해요. */
export function Share({ path }: { path: string }) {
  const [said, setSaid] = useState('')
  return (
    <button type="button" className="rb txt" onClick={async () => {
      const url = shareUrl(path)
      try {
        if (navigator.share) return await navigator.share({ title: document.querySelector('.art:not(.ghost) h1')?.textContent ?? SITE.name, url })
      } catch (e) { if ((e as Error).name === 'AbortError') return }
      try { await navigator.clipboard.writeText(url); setSaid('주소 복사됨') } catch { setSaid('복사 못 함') }
      setTimeout(() => setSaid(''), 4000)
    }}><span aria-live="polite">{said || '공유'}</span></button>
  )
}
