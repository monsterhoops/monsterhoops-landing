'use client'
import { A } from './nav'
import { icon, img } from './paths'
import { setSource } from './motion'
import type { Klass, Post } from '@/lib/types'

const Lines = ({ t }: { t: string }) => <>{t.split('\n').map((l, i) => <span key={i}>{i > 0 && <br />}{l}</span>)}</>

/** 카드와 글 머리가 같은 모양을 써요. 그래야 이어져 보여요. */
export function Face({ item, klass, heading: H = 'h2', eager }: { item: Post | Klass; klass?: Klass; heading?: 'h1' | 'h2' | 'h3'; eager?: boolean }) {
  return (
    <>
      <img className="pic" src={img(item.image)} alt="" width={800} height={960} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} />
      <div className="cap">
        <small>{item.kicker}</small>
        <H><Lines t={item.title} /></H>
        <p className={klass ? 'w' : undefined}>{item.summary}</p>
      </div>
      {klass && (
        <div className="bar">
          <img src={img(klass.icon)} alt="" width={48} height={48} />
          <div><b>{klass.title.replace('\n', ' ')}</b><span>{klass.line}</span></div>
          <em>보기</em>
        </div>
      )}
    </>
  )
}

export function Card({ item, klass, eager, heading }: { item: Post; klass?: Klass; eager?: boolean; heading?: 'h2' | 'h3' }) {
  return (
    <A className={'card' + (klass ? ' cover' : '')} href={item.href} data-href={item.href} style={{ '--c': item.color } as React.CSSProperties}
      onClick={e => setSource(e.currentTarget)}>
      <Face item={item} klass={klass} eager={eager} heading={heading} />
    </A>
  )
}

export function Row({ k }: { k: Klass }) {
  return (
    <A className="row" id={'r-' + k.slug} href={k.href}>
      <img src={img(k.icon)} alt="" width={64} height={64} />
      <div><div><h3>{k.title.replace('\n', ' ')}</h3><p>{k.line}</p></div><em>보기</em></div>
    </A>
  )
}

export function Chips({ items }: { items: Klass[] }) {
  return (
    <div className="chips" role="group" aria-label="수업으로 바로 가기">
      {items.map(k => (
        <button key={k.slug} type="button" onClick={() => {
          const r = document.getElementById('r-' + k.slug), s = r?.closest('.scr')
          if (r && s) s.scrollTo({ top: r.offsetTop - 90, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
        }}>{k.short}</button>
      ))}
    </div>
  )
}

export function Logo({ size = 46 }: { size?: number }) {
  return <img className="logo" src={icon('icon-192.png')} alt="" width={size} height={size} />
}
