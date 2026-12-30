import Markdown from 'react-markdown'
import type { Content, Klass, Post } from '@/lib/types'
import { BIZ, SITE } from '@/lib/site'
import { A } from './nav'
import { img } from './paths'
import { Card, Chips, Face, Row } from './card'
import { Drill } from './drills'
import { AskButton, Me, Today } from './small'

const Head = ({ title }: { title: string }) => <div className="hd"><h1>{title}</h1></div>
const Empty = ({ title }: { title: string }) => (
  <div className="none"><h2>{title}</h2><p>그동안 수업을 먼저 둘러보세요.</p><A className="big" href="/classes">수업 보기</A></div>
)
/** 모든 화면의 맨 아래. 사업자 정보는 lib/site.ts에서 고쳐요. */
const Foot = () => (
  <footer className="sig">
    <b>{SITE.slogan}</b>
    <p>오시는 길<br />{SITE.address}</p>
    <p className="go2"><a href={SITE.kakao} target="_blank" rel="noopener">카톡 문의</a><a href={SITE.instagram} target="_blank" rel="noopener">인스타그램</a><a href={SITE.map} target="_blank" rel="noopener">지도</a><A href="/privacy">개인정보처리방침</A></p>
    <dl className="biz">{Object.entries(BIZ).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <p className="copy">© {SITE.year} 몬스터훕스</p>
  </footer>
)

export function Home({ posts, classes }: Content) {
  const cover = posts.find(p => p.cover) ?? posts[0]
  const of = (p: Post) => classes.find(k => k.slug === p.class)
  return (
    <main className="scr">
      <div className="hd"><div><Today /><h1>매거진</h1></div><Me /></div>
      {cover && <Card item={cover} klass={of(cover)} eager />}
      {posts.length > 1 && <><h2 className="sub">새 글</h2>
        <div className="cards">{posts.filter(p => p !== cover).map(p => <Card key={p.slug} item={p} heading="h3" />)}</div></>}
      {!posts.length && <Empty title="첫 글을 준비하고 있어요" />}
      <Foot />
    </main>
  )
}

export function Academy({ classes }: Content) {
  const f = classes.find(k => k.feature)
  const groups = [...new Set(classes.map(k => k.group))]
  return (
    <main className="scr">
      <Head title="아카데미" />
      <Chips items={classes} />
      {f?.feature && (
        <A className="feat" href={f.href}>
          <div className="fh"><div><small>{f.feature.kicker}</small><h2>{f.title}</h2><p>{f.summary}</p></div><em>보기</em></div>
          <div className="ban"><img src={img(f.feature.image)} alt="" width={1086} height={600} /><p>{f.feature.text}</p></div>
        </A>
      )}
      {groups.map(g => <section key={g}><h2 className="sub">{g}</h2>{classes.filter(k => k.group === g).map(k => <Row key={k.slug} k={k} />)}</section>)}
      <Foot />
    </main>
  )
}

export function Training({ posts }: Content) {
  const items = posts.flatMap(p => { const d = /\{\{(\w+)\}\}/.exec(p.body)?.[1]; return d ? [[p, d] as const] : [] })
  return (
    <main className="scr">
      <Head title="트레이닝" />
      <p className="lede">혼자서도 따라 할 수 있는 훈련을 모아요.</p>
      {items.map(([p, d]) => (
        <section className="shot" key={p.slug}>
          <Drill name={d} still />
          <A href={p.href}><div><h2>{p.title.replace('\n', ' ')}</h2><p>{p.summary}</p></div><em>보기</em></A>
        </section>
      ))}
      {!items.length && <Empty title="첫 훈련을 준비하고 있어요" />}
      <Foot />
    </main>
  )
}

const Tables = ({ k }: { k: Klass }) => (
  <>{k.tables.map(t => (
    <section className="ov" key={t.title}><h2>{t.title}</h2>
      <dl>{t.rows.map((r, i) => <div key={i}><dt>{r[0]}</dt><dd>{r[1]}</dd></div>)}</dl>
    </section>
  ))}</>
)

/** 글 본문. {{이름}} 한 줄은 움직이는 그림이나 표로 바뀌어요. */
function Body({ item }: { item: Post | Klass }) {
  return (
    <>{item.body.split(/^\{\{(\w+)\}\}$/m).map((s, i) =>
      i % 2 ? (s === 'tables' && item.kind === 'classes' ? <Tables key={i} k={item} /> : <Drill key={i} name={s} />) : (
        <Markdown key={i} components={{
          img: ({ src, alt }) => <span className="fig"><img src={img(String(src))} alt="" loading="lazy" /><span className="cp">{alt}</span></span>,
        }}>{s}</Markdown>
      ))}</>
  )
}

export function Article({ item, classes }: { item: Post | Klass; classes: Klass[] }) {
  const post = item.kind === 'magazine'
  const k = post ? classes.find(c => c.slug === item.class) : item
  return (
    <>
      <header className={'hero'} style={{ '--c': item.color } as React.CSSProperties}>
        <Face item={item} klass={post && item.cover ? k : undefined} heading="h1" eager />
      </header>
      <div className="body">
        <div className="tx">
          <p className="by">{post ? (item.draft ? '초안이에요. 농구 내용은 아직 확인 전이에요.' : `몬스터훕스 매거진${item.date ? ' · ' + item.date : ''}`) : '몬스터훕스 아카데미 · 동탄'}</p>
          <Body item={item} />
          {!post && item.faq && <section className="faq"><h2>자주 묻는 질문</h2>{item.faq.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</section>}
        </div>
        {k && (
          <div className="end">
            <img src={img(k.icon)} alt="" width={88} height={88} />
            <h2>{k.title.replace('\n', ' ')}</h2>{k.line}
            {post ? <A className="big" href={k.href}>수업 보기</A> : <AskButton className="big ye">문의하기</AskButton>}
          </div>
        )}
        <Foot />
      </div>
    </>
  )
}

export function Privacy({ text }: { text: string }) {
  return (
    <div className="body doc">
      <div className="tx"><h1>개인정보처리방침</h1><Markdown>{text}</Markdown></div>
      <Foot />
    </div>
  )
}
