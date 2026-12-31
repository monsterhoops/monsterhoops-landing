/* 시험 주소에서만 도는 점검. main에는 넣지 않아요 */
import { revalidateTag } from 'next/cache'
import { randomBytes } from 'node:crypto'
import { sha, type Setup } from '@/lib/admin/auth'
import { serve } from '@/lib/admin/serve'
import { store } from '@/lib/admin/store'
import { getPosts } from '@/lib/content'
export const dynamic = 'force-dynamic'
export const maxDuration = 60
let mem: { setup: Setup; cookie: string; id: string } | null = null
export async function GET(req: Request) {
  if (process.env.VERCEL_ENV !== 'preview') return new Response('', { status: 404 })
  const step = new URL(req.url).searchParams.get('step') ?? 'all', db = (await store())!, R: [string, unknown][] = [], T: Record<string, number> = {}
  const ok = (n: string, v: unknown) => R.push([n, v === true ? 'ok' : v])
  const fresh = () => revalidateTag('posts', { expire: 0 })
  const ip = '10.0.0.' + Math.floor(Math.random() * 250)
  let cookie = '', setup: Setup = null
  const call = async (op: string, body: unknown = {}, h: Record<string, string> = {}) => {
    const t = Date.now(), raw = body instanceof Uint8Array
    const r = await serve(db, setup, new Request('https://t.example/api/admin/' + op, { method: 'POST', headers: { host: 't.example', 'x-forwarded-host': 't.example', origin: 'https://t.example', 'x-mh': '1', 'x-real-ip': ip, cookie, 'content-type': raw ? 'image/jpeg' : 'application/json', ...h }, body: raw ? new Blob([body as Uint8Array<ArrayBuffer>]) : JSON.stringify(body) }), op, { fresh, warm: async () => {} })
    T[op] = Math.max(T[op] ?? 0, Date.now() - t)
    const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0]
    return { s: r.status, j: await r.json() }
  }
  const token = randomBytes(24).toString('base64url'), pw = randomBytes(12).toString('base64url')
  setup = { hash: sha(token), until: Date.now() + 6e5 }
  ok('로그인 전 목록 거절', (await call('list')).s === 401)
  ok('가짜 링크 거절', (await call('setup', { token: 'x'.repeat(32), password: pw })).s === 403)
  ok('링크로 비밀번호 정하기', (await call('setup', { token, password: pw })).s === 200)
  ok('같은 링크 두 번은 거절', (await call('setup', { token, password: pw })).s === 403)
  const keep = cookie; cookie = ''
  ok('틀린 비밀번호 거절', (await call('login', { password: 'wrong-password-1' })).s === 403)
  ok('맞는 비밀번호', (await call('login', { password: pw })).s === 200); void keep
  const l = await call('list'); ok('글 여섯 편이 들어옴', l.j.order?.length)
  const f = { title: '저장 공간 시험', kicker: '시험', summary: '시험 글', body: '본문', image: 'top.jpg', color: '#223344', class: 'youth' }
  const s = await call('save', { id: 'n-' + randomBytes(6).toString('hex'), fields: f, base: 0 }); ok('초안 저장', s.s === 200 || s)
  const it = (s.j.items ?? []).find((i: { draft?: { title: string } }) => i.draft?.title === f.title)
  if (it) {
    ok('초안은 사이트에 없음', !(await getPosts()).some(p => p.title === f.title))
    const many = await Promise.all([1, 2, 3, 4].map(n => call('save', { id: it.id, base: it.at, fields: { ...f, body: '겹침 ' + n } })))
    ok('겹쳐 저장', many.map(m => m.s).sort().join())
    const jpg = new Uint8Array((await import('node:fs')).readFileSync(process.cwd() + '/public/img/top.jpg'))
    const ph = await call('photo', jpg); ok('사진 저장', ph.s === 200 || ph)
    if (ph.j.name) ok('사진 다시 읽기', !!(await db.file('photo/' + ph.j.name))?.length)
    if (step === 'publish') { const n = (await call('list')).j.items.find((i: { id: string }) => i.id === it.id); const p = await call('publish', { id: it.id, fields: { ...f, ...(ph.j.name && { image: ph.j.name }) }, base: n.at, slug: 'store-check' }); ok('올리기', p.s === 200 || p) }
    ok('글 하나의 모양', Object.keys(it).join())
  }
  if (step === 'etag') {
    const { get, head, put } = await import('@vercel/blob')
    for (const size of [100, 500, 1500, 5000, 40000]) {
      const n = `try/e${size}.json`, w = await put(n, JSON.stringify({ a: '가'.repeat(size) }), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true })
      const g = await get(n, { access: 'private', useCache: false }); await new Response(g!.stream!).text()
      ok('etag ' + size, { put: w.etag, get: g!.blob.etag, head: (await head(n)).etag, enc: g!.headers?.get('content-encoding') })
    }
  }
  if (step === 'clean') { const { list, del } = await import('@vercel/blob'); const b = (await list({ prefix: 'try/' })).blobs; await del(b.map(x => x.url)); fresh(); ok('시험 자료 지움', b.length) }
  void mem
  return Response.json({ R, T, posts: (await getPosts()).map(p => p.title) })
}
