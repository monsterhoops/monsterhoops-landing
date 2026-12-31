import fs from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { filePosts, getClasses } from '../content'
import { auth, LIFE, NAME, type Setup } from './auth'
import { Clash, type Db } from './db'
import { jpeg, No, posts } from './posts'

type Out = { json: unknown; cookie?: string; public?: boolean }
type In = (b: Record<string, unknown>, r: { ip: string; cookie?: string }) => Promise<Out>
const has = <T extends object>(o: T, k: string): k is Extract<keyof T, string> => Object.hasOwn(o, k)
const MAX = 4.3e6
/** 홈페이지에 처음부터 있던 사진. 수업 아이콘(i_)은 빼요. */
const gallery = () => fs.readdirSync(path.join(process.cwd(), 'public', 'img')).filter(f => f.endsWith('.jpg') && !f.startsWith('i_') && f !== 'banner.jpg').sort()

/**
 * 관리자 요청이 들어오는 문은 여기 하나예요. 순서대로 확인해요.
 * 1) 이 사이트의 화면에서 보낸 요청인지 2) 로그인했는지 3) 그다음에야 글에 닿아요.
 */
export async function serve(db: Db | null, setup: Setup, req: Request, op: string, site: { fresh: () => void; warm: () => Promise<void> }): Promise<Response> {
  const say = (status: number, json: unknown, more: Record<string, string> = {}) => new Response(JSON.stringify(json), {
    status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store, private', 'x-content-type-options': 'nosniff', ...more },
  })
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? ''
  /* 보낸 곳(Origin)이 이 사이트여야 해요. 브라우저가 Origin을 안 적었으면 '같은 사이트에서 보냄' 표시라도 있어야 해요 */
  const o = req.headers.get('origin'); let from = false
  if (o === null) from = req.headers.get('sec-fetch-site') === 'same-origin'; else try { from = new URL(o).host === host } catch { /* 거절 */ }
  if (req.method !== 'POST' || req.headers.get('x-mh') !== '1' || !host || !from) return say(403, { say: '관리자 화면에서 보낸 요청만 받아요.' })
  if (!db) return say(503, { say: '저장 공간이 아직 연결되지 않았어요.', off: true })
  const cookie = (req.headers.get('cookie') ?? '').split(/;\s*/).find(c => c.startsWith(NAME + '='))?.slice(NAME.length + 1)
  const r = { cookie, ip: req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || '?' }
  const set = (c?: string): Record<string, string> => c === undefined ? {} : { 'set-cookie': `${NAME}=${c}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${c ? LIFE / 1000 : 0}` }
  try {
    const A = auth(db, setup)
    const P = posts({ db, classes: getClasses().map(k => k.slug), files: filePosts })
    const body = async () => {
      const t = await req.text()
      if (t.length > MAX) throw new No(413, '한 번에 보낼 수 있는 크기를 넘었어요.')
      try { const b = JSON.parse(t || '{}'); if (b && typeof b === 'object' && !Array.isArray(b)) return b } catch { /* 아래에서 거절 */ }
      throw new No(400, '읽을 수 없는 요청이에요.')
    }
    if (has(A.open, op)) { const x: Out = await (A.open[op] as In)(await body(), r); return say(200, x.json, set(x.cookie)) }
    const me = await A.who(cookie)
    if (!me) throw new No(401, '로그인이 필요해요.')
    let x: Out
    if (op === 'photo') {
      if (+(req.headers.get('content-length') ?? 0) > MAX) throw new No(413, '사진이 너무 커요. 다른 사진으로 해 주세요.')
      const raw = new Uint8Array(await req.arrayBuffer())
      if (raw.length > MAX) throw new No(413, '사진이 너무 커요. 다른 사진으로 해 주세요.')
      const b = jpeg(raw), name = `p-${randomBytes(12).toString('hex')}.jpg`
      await db.putFile('photo/' + name, b)
      x = { json: { name } }
    } else if (op === 'gallery') x = { json: { names: gallery() } }
    /* 글을 바꾼 뒤 화면이 이어서 부르는 두 가지: 한 번 더 새로 읽기, 페이지 미리 만들기 */
    else if (op === 'fresh') x = { json: {}, public: true }
    else if (op === 'warm') { await site.warm(); x = { json: {} } }
    else if (has(A.inside, op)) x = await (A.inside[op] as In)(await body(), r)
    else if (has(P, op)) x = await (P[op] as unknown as In)(await body(), r)
    else throw new No(404, '없는 주소예요.')
    if (x.public) site.fresh()
    return say(200, x.json, set(x.cookie ?? A.renew(me)))
  } catch (e) {
    if (e instanceof No) return say(e.status, { say: e.message, ...e.more })
    if (e instanceof Clash) return say(503, { say: '잠시 바빠요. 다시 눌러 주세요.' })
    /* 오류는 종류만 남기고 글 내용은 기록에 남기지 않아요 */
    console.error('admin', op, (e as Error)?.name)
    return say(500, { say: '저장 공간이 답하지 않아요. 잠시 뒤에 다시 해 주세요.' })
  }
}
