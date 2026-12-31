/**
 * 글을 다루는 규칙. 서버와 미리보기가 같은 코드를 써요.
 * 글은 저장 공간의 문서 하나(posts)에 모두 들어 있어서, 바꾸는 일이 반쯤 되다 마는 경우가 없어요.
 */
import { change, type Db } from './db'
import type { Post } from '../types'

export type Fields = { title: string; kicker: string; summary: string; image: string; color: string; class: string; body: string }
export type Rev = { t: number; f: Fields }
export type Item = {
  id: string; slug: string
  /** 홈페이지에 나온 내용. 없으면 아직 올리지 않은 글이에요. */
  live: Fields | null
  /** 고치는 중인 내용. 홈페이지에는 보이지 않아요. */
  draft: Fields | null
  hidden?: boolean; at: number
  /** 지금 홈페이지에 나온 내용을 올린 때 */
  pub?: number; date?: string; bin?: number; revs?: Rev[]
}
/** seen: 저장소(content/magazine)에서 이미 가져온 글. 지운 글이 다시 살아나지 않게 적어 둬요. */
export type Doc = { v: 1; order: string[]; items: Record<string, Item>; seen: string[] }
export type State = { order: string[]; items: Omit<Item, 'revs'>[] }

export class No extends Error { constructor(public status: number, say: string, public more: object = {}) { super(say) } }
export const BIN = 30, KEEP = 5
const DAY = 864e5
export const PHOTO = /^p-[0-9a-f]{24}\.jpg$/, SLUG = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/
const ID = /^[a-z0-9-]{1,64}$/
export const blank = (cls: string): Fields => ({ title: '', kicker: '', summary: '', image: '', color: '#17120e', class: cls, body: '' })
export const now2 = (i: Pick<Item, 'draft' | 'live'>) => (i.draft ?? i.live)!
export const same = (a: Fields | null, b: Fields | null) => !!a && !!b && (Object.keys(a) as (keyof Fields)[]).every(k => a[k] === b[k])
/** 본문과 표지에 쓴 사진 이름들 */
export const photosIn = (f: Fields | null) => f ? [f.image, ...[...f.body.matchAll(/\]\(([\w.-]+)\)/g)].map(m => m[1])].filter(Boolean) : []
export const missing = (f: Fields) => ([
  ['image', '표지 사진'], ['kicker', '작은 제목'], ['title', '제목'], ['summary', '한 줄 소개'], ['body', '본문'],
] as const).filter(([k]) => !f[k].trim()).map(([k, name]) => ({ k, name }))

const LONG: Record<keyof Fields, [number, string]> = {
  title: [80, '제목'], kicker: [24, '작은 제목'], summary: [120, '한 줄 소개'], image: [80, '사진'], color: [7, '색'], class: [40, '수업'], body: [40000, '본문'],
}
export function clean(x: unknown, classes: string[]): Fields {
  const o = (x ?? {}) as Record<string, unknown>, out = {} as Fields
  for (const k of Object.keys(LONG) as (keyof Fields)[]) {
    const v = o[k]
    if (typeof v !== 'string') throw new No(400, '저장할 수 없는 내용이에요.')
    if (v.length > LONG[k][0]) throw new No(400, `${LONG[k][1]}이 너무 길어요. ${LONG[k][0]}자까지 쓸 수 있어요.`)
    out[k] = v.replace(/\r/g, '')
  }
  if (!/^#[0-9a-f]{6}$/.test(out.color) || !classes.includes(out.class) || (out.image && !/^[\w-]+\.jpg$/.test(out.image))) throw new No(400, '저장할 수 없는 내용이에요.')
  return out
}

const take = (p: Post, open: boolean): Item => {
  const f: Fields = { title: p.title, kicker: p.kicker, summary: p.summary, image: p.image, color: p.color.toLowerCase(), class: p.class, body: p.body }
  return { id: p.slug, slug: p.slug, live: open ? f : null, draft: open ? null : f, at: 1, ...(p.date && { date: p.date }) }
}
/** 저장 공간이 비어 있을 때의 첫 문서. 지금 홈페이지의 글(content/magazine)이 그대로 들어가요. */
export function seed(files: Post[]): Doc {
  const L = [...files].sort((a, b) => +!!b.cover - +!!a.cover || a.order - b.order)
  return { v: 1, order: L.filter(p => !p.draft).map(p => p.slug), items: Object.fromEntries(L.map(p => [p.slug, take(p, !p.draft)])), seen: L.map(p => p.slug) }
}
/** 나중에 저장소에 새 글 파일이 생기면(채널에서 부탁한 글) 바로 공개하지 않고 작성 중으로 넣어요. */
function merge(d: Doc, files: Post[]): Doc {
  for (const p of files) if (!d.seen.includes(p.slug)) { d.seen.push(p.slug); if (!Object.values(d.items).some(i => i.slug === p.slug)) d.items[p.slug] = take(p, false) }
  return d
}
/** 홈페이지에 나가는 글만. 맨 위 글이 표지예요. 초안, 숨긴 글, 지운 글은 여기서 빠져요. */
export function published(d: Doc): Post[] {
  return d.order.map(id => d.items[id]).filter(i => i?.live && !i.hidden && !i.bin).map((i, n) => ({
    slug: i.slug, kind: 'magazine', href: `/magazine/${i.slug}`, ...i.live!, order: n + 1, ...(n === 0 && { cover: true }), ...(i.date && { date: i.date }),
  }))
}

type Ctx = { db: Db; classes: string[]; files: () => Post[]; now?: () => number }
/** 로그인한 뒤에만 부르는 일들. public이 true면 홈페이지를 새로 그려야 해요. */
export function posts({ db, classes, files, now = Date.now }: Ctx) {
  const open = (v: Doc | null) => v ? merge(structuredClone(v), files()) : seed(files())
  const load = async () => open((await db.read<Doc>('posts'))?.v ?? null)
  const view = (d: Doc): State => ({ order: d.order, items: Object.values(d.items).map(({ revs: _, ...i }) => i) })
  async function edit(f: (d: Doc) => void | Promise<void>) {
    let out!: Doc, old: string[] = []
    await change<Doc>(db, 'posts', async v => {
      const d = open(v), gone: Item[] = []
      await f(d)
      for (const i of Object.values(d.items)) if (i.bin && now() - i.bin > BIN * DAY) { gone.push(i); delete d.items[i.id] }
      const left = refs(Object.values(d.items)); old = [...refs(gone)].filter(p => !left.has(p))
      out = d; return d
    })
    /* 30일이 지나 없어진 글의 사진은 저장 공간에서도 지워요. 다른 글이 쓰는 사진은 남겨요 */
    if (old.length) await db.del(old.map(p => 'photo/' + p)).catch(() => {})
    return view(out)
  }
  const refs = (L: Item[]) => new Set(L.flatMap(i => [...photosIn(i.live), ...photosIn(i.draft), ...(i.revs ?? []).flatMap(r => photosIn(r.f))]).filter(p => PHOTO.test(p)))
  const get = (d: Doc, id: unknown) => {
    const i = typeof id === 'string' && Object.hasOwn(d.items, id) ? d.items[id] : null
    if (!i || i.bin) throw new No(404, '이 글은 삭제됐어요. 목록에서 다시 확인해 주세요.')
    return i
  }
  /** 다른 기기에서 먼저 고쳤으면 덮어쓰지 않고 알려요 */
  const fresh = (i: Item, base: unknown) => { if (i.at !== base) { const { revs: _, ...item } = i; throw new No(409, '다른 기기에서 이 글을 고쳤어요.', { item }) } }
  const tick = (i: Item) => { i.at = Math.max(now(), i.at + 1) }
  const make = (d: Doc, b: Record<string, unknown>): Item => {
    if (typeof b.id !== 'string' || !ID.test(b.id)) throw new No(400, '저장할 수 없는 내용이에요.')
    if (Object.hasOwn(d.items, b.id)) return get(d, b.id)
    if (b.base !== 0) throw new No(404, '이 글은 삭제됐어요. 목록에서 다시 확인해 주세요.')
    return d.items[b.id] = { id: b.id, slug: '', live: null, draft: null, at: 0 }
  }
  const setSlug = (d: Doc, i: Item, s: unknown) => {
    if (i.live) return
    const want = typeof s === 'string' ? s.trim().toLowerCase() : ''
    const used = new Set(Object.values(d.items).filter(x => x !== i).map(x => x.slug))
    if (want) {
      if (!SLUG.test(want)) throw new No(400, '주소는 영어 소문자, 숫자, 하이픈(-)만 쓸 수 있어요.', { field: 'slug' })
      if (used.has(want)) throw new No(400, '이미 다른 글이 쓰는 주소예요.', { field: 'slug' })
      i.slug = want
    } else if (!i.slug) {
      const day = kst(now()).replaceAll('-', '').slice(2)
      let n = 1, s2 = day; while (used.has(s2)) s2 = `${day}-${++n}`
      i.slug = s2
    }
  }
  return {
    async list() { return { json: view(await load()) } },
    async save(b: Record<string, unknown>) {
      const f = clean(b.fields, classes)
      return { json: await edit(d => { const i = make(d, b); if (i.at) fresh(i, b.base); setSlug(d, i, b.slug); i.draft = same(f, i.live) ? null : f; tick(i) }) }
    },
    async publish(b: Record<string, unknown>) {
      const f = clean(b.fields, classes), gap = missing(f)
      if (gap.length) throw new No(400, `${gap.map(g => g.name).join(', ')}을 채우면 올릴 수 있어요.`)
      for (const p of photosIn(f)) if (PHOTO.test(p) && !await db.file('photo/' + p)) throw new No(400, '사진 하나가 저장되지 않았어요. 그 사진을 다시 넣어 주세요.')
      return {
        public: true, json: await edit(d => {
          const i = make(d, b); if (i.at) fresh(i, b.base)
          setSlug(d, i, b.slug)
          if (i.live && !same(i.live, f)) i.revs = [{ t: i.pub ?? 1, f: i.live }, ...(i.revs ?? [])].slice(0, KEEP)
          if (!i.live) { i.date = kst(now()); d.order.splice(d.order.length ? 1 : 0, 0, i.id) }
          i.live = f; i.draft = null; delete i.hidden; tick(i); i.pub = i.at
        }),
      }
    },
    async discard(b: Record<string, unknown>) { return { json: await edit(d => { const i = get(d, b.id); if (!i.live) throw new No(400, '아직 올리지 않은 글이에요.'); fresh(i, b.base); i.draft = null; tick(i) }) } },
    async hide(b: Record<string, unknown>) { return { public: true, json: await edit(d => { const i = get(d, b.id); if (!i.live) throw new No(400, '아직 올리지 않은 글이에요.'); if (b.hidden) i.hidden = true; else delete i.hidden }) } },
    async order(b: Record<string, unknown>) {
      return {
        public: true, json: await edit(d => {
          const L = b.order
          if (!Array.isArray(L) || L.length !== d.order.length || new Set(L).size !== L.length || !L.every(x => d.order.includes(x))) throw new No(409, '그 사이 글 목록이 바뀌었어요. 다시 옮겨 주세요.')
          d.order = L
        }),
      }
    },
    /** 지운 글은 30일 동안 되살릴 수 있어요 */
    async remove(b: Record<string, unknown>) { return { public: true, json: await edit(d => { const i = get(d, b.id); i.bin = now(); d.order = d.order.filter(x => x !== i.id) }) } },
    /** 되살린 글은 바로 공개하지 않아요. 올렸던 글은 숨김으로 돌아와요. */
    async restore(b: Record<string, unknown>) {
      return {
        json: await edit(d => {
          const i = typeof b.id === 'string' && Object.hasOwn(d.items, b.id) ? d.items[b.id] : null
          if (!i?.bin) throw new No(404, '이미 없어진 글이에요.')
          delete i.bin
          if (i.live) { i.hidden = true; d.order.push(i.id) }
        }),
      }
    },
    async revs(b: Record<string, unknown>) { return { json: { revs: get(await load(), b.id).revs ?? [] } } },
  }
}
export const kst = (t: number) => new Date(t + 9 * 36e5).toISOString().slice(0, 10)

/** 사진 확인. JPEG만 받고, 찍은 곳 같은 숨은 정보(EXIF 등)는 서버에서 한 번 더 지워요. */
export function jpeg(b: Bytes0): Uint8Array<ArrayBuffer> {
  const bad = () => new No(400, '읽을 수 없는 사진이에요. 다른 사진으로 해 주세요.')
  if (b.length < 200 || b[0] !== 0xff || b[1] !== 0xd8) throw bad()
  const keep: Uint8Array[] = [b.subarray(0, 2)]
  let i = 2, size = false
  for (;;) {
    if (i + 4 > b.length || b[i] !== 0xff) throw bad()
    const m = b[i + 1], n = (b[i + 2] << 8) | b[i + 3]
    if (m === 0xda) { keep.push(b.subarray(i)); break }
    if (n < 2 || i + 2 + n > b.length) throw bad()
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) {
      const h = (b[i + 5] << 8) | b[i + 6], w = (b[i + 7] << 8) | b[i + 8]
      if (!w || !h || w > 4096 || h > 4096) throw bad()
      size = true
    }
    /* APP0(기본)과 APP2(색 프로필)만 남기고 나머지 APP, 메모는 빼요 */
    const app = m >= 0xe0 && m <= 0xef
    if (!(app && m !== 0xe0 && m !== 0xe2) && m !== 0xfe) keep.push(b.subarray(i, i + 2 + n))
    i += 2 + n
  }
  if (!size) throw bad()
  const out = new Uint8Array(keep.reduce((s, x) => s + x.length, 0))
  let at = 0; for (const k of keep) { out.set(k, at); at += k.length }
  return out
}
type Bytes0 = Uint8Array
