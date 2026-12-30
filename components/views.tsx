import Markdown from 'react-markdown'
import type { Content, Klass, Post } from '@/lib/types'
import { BIZ, SITE } from '@/lib/site'
import { A } from './nav'
import { img } from './paths'
import { Card, Chips, Face, Row } from './card'
import { Drill } from './drills'
import { AskButton, Me, Today } from './small'
import { DAYS, fees, week } from '@/lib/schedule'

const Head = ({ title }: { title: string }) => <div className="hd"><h1>{title}</h1></div>
const Empty = ({ title }: { title: string }) => (
  <div className="none"><h2>{title}</h2><p>그동안 수업을 먼저 둘러보세요.</p><A className="big" href="/classes">수업 보기</A></div>
)
/** 모든 화면의 맨 아래. 사업자 정보는 lib/site.ts에서 고쳐요. */
const Foot = () => (
  <footer className="sig">
    <b>{SITE.slogan}</b>
    <p className="way">오시는 길<br />{SITE.address}</p>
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
      <Strip classes={classes} />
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
      <div className="n"><Chips items={classes} /></div>
      {f?.feature && (
        <A className="feat" href={f.href}>
          <div className="fh"><div><small>{f.feature.kicker}</small><h2>{f.title}</h2><p>{f.summary}</p></div><em>보기</em></div>
          <div className="ban"><img src={img(f.feature.image)} alt="" width={1086} height={600} /><p>{f.feature.text}</p></div>
        </A>
      )}
      <Week classes={classes} />
      <Fees classes={classes} />
      {groups.map(g => <section className="n" key={g}><h2 className="sub">{g}</h2>{classes.filter(k => k.group === g).map(k => <Row key={k.slug} k={k} />)}</section>)}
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
      <div className="shots">{items.map(([p, d]) => (
        <section className="shot" key={p.slug}>
          <Drill name={d} still />
          <A href={p.href}><div><h2>{p.title.replace('\n', ' ')}</h2><p>{p.summary}</p></div><em>보기</em></A>
        </section>
      ))}</div>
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

/* 아래 셋은 넓은 화면에서만 보여요(.w). 휴대폰에서는 같은 내용이 목록과 글 안에 있어요. */
const one = (t: string) => t.replace('\n', ' ')
/** 첫 화면의 수업 네 칸 */
const Strip = ({ classes }: { classes: Klass[] }) => (
  <section className="w strip" aria-labelledby="st-h">
    <div className="subrow"><h2 className="sub" id="st-h">수업</h2><A href="/classes">시간표와 회비 보기</A></div>
    <div className="four">{classes.map(k => (
      <A className="tile" key={k.slug} href={k.href}><img src={img(k.icon)} alt="" width={52} height={52} /><div><h3>{one(k.title)}</h3><p>{k.line}</p></div></A>
    ))}</div>
  </section>
)
/** 한 주 시간표 */
function Week({ classes }: { classes: Klass[] }) {
  const w = week(classes)
  return (
    <section className="w" aria-labelledby="wk-h">
      <h2 className="sub" id="wk-h">한 주 시간표</h2>
      <ol className="week">{DAYS.map(d => (
        <li key={d}><h3>{d}<span className="vh">요일</span></h3>
          {w[d].length ? <ul>{w[d].map(s => (
            <li key={s.name + s.time}><A href={s.k.href} style={{ '--c': s.k.color } as React.CSSProperties}><small>{s.k.short}</small><b>{s.name}</b><span>{s.time}</span></A></li>
          ))}</ul> : <p>정규 수업 없음</p>}
        </li>
      ))}</ol>
      <p className="note">일요일은 정규 수업이 없어요. 엘리트·프로 트레이닝은 상담한 뒤 일정을 정하고, 대표팀 ELITE PREP은 반이 구성되면 알려 드려요.</p>
    </section>
  )
}
/** 수업별 회비 */
const Fees = ({ classes }: { classes: Klass[] }) => (
  <section className="w" aria-labelledby="fe-h">
    <h2 className="sub" id="fe-h">수업과 회비</h2>
    <div className="four fees">{classes.map(k => (
      <A className="fee" key={k.slug} href={k.href}>
        <img src={img(k.icon)} alt="" width={64} height={64} />
        <div><h3>{one(k.title)}</h3><p>{k.summary}</p></div>
        <dl>{fees(k).rows.map((r, i) => <div key={i}><dt>{r[0]}</dt><dd>{r[1]}</dd></div>)}</dl>
        <em>자세히 보기</em>
      </A>
    ))}</div>
  </section>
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

/** 지금 글 다음 차례의 글 세 편 */
const next = (posts: Post[], item: Post | Klass) => {
  const i = posts.findIndex(p => p.slug === item.slug)
  return [...posts.slice(i + 1), ...posts.slice(0, Math.max(0, i))].slice(0, 3)
}

export function Article({ item, classes, posts = [] }: { item: Post | Klass; classes: Klass[]; posts?: Post[] }) {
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
        {/* 넓은 화면의 옆 칸. 수업은 시간표와 회비, 글은 이어 볼 수업과 다른 글 */}
        <aside className="side w" aria-label={post ? '이어 보기' : '시간표와 회비'}>
          {!post ? <Tables k={item} /> : (
            <>
              {k && <A className="fee" href={k.href}><img src={img(k.icon)} alt="" width={64} height={64} /><div><h3>{one(k.title)}</h3><p>{k.line}</p></div><em>수업 보기</em></A>}
              {posts.length > 1 && <><h2 className="sub">다른 글</h2>{next(posts, item).map(p => (
                <A className="mini" key={p.slug} href={p.href}><img src={img(p.image)} alt="" width={64} height={64} loading="lazy" /><div><small>{p.kicker}</small><h3>{one(p.title)}</h3></div></A>
              ))}</>}
            </>
          )}
        </aside>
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
