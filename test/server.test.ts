/** 진짜 홈페이지 서버(next start)를 띄워 놓고 밖에서 두드려 봐요. 먼저 next build가 필요해요. */
import { spawn } from 'node:child_process'
import { randomBytes, scryptSync } from 'node:crypto'
import fs from 'node:fs'
const DIR = fs.mkdtempSync('/tmp/mh-'), PORT = 4300 + Math.floor(Math.random() * 500), U = `http://localhost:${PORT}`, PW = 'sample-' + randomBytes(9).toString('hex')
const salt = randomBytes(16).toString('hex')
fs.writeFileSync(DIR + '/auth.json', JSON.stringify({ salt, hash: scryptSync(PW, salt, 32, { N: 65536, r: 8, p: 1, maxmem: 128 << 20 }).toString('hex'), key: randomBytes(32).toString('hex'), by: 'test', made: 1 }))
const srv = spawn('npx', ['next', 'start', '-p', String(PORT)], { env: { ...process.env, ADMIN_TEST_DIR: DIR, PORT: String(PORT) }, stdio: 'ignore', detached: true })
let bad = 0, n = 0
const ok = (name: string, v: unknown) => { n++; if (!v) { bad++; console.log('✗', name) } }
const H = { origin: U, 'x-mh': '1', 'content-type': 'application/json' }
let jar = ''
const call = async (op: string, body: unknown = {}, more: Record<string, string> = {}, method = 'POST') => {
  const r = await fetch(`${U}/api/admin/${op}`, { method, headers: { ...H, ...(jar && { cookie: jar }), ...more }, ...(method === 'GET' ? {} : { body: body instanceof Uint8Array ? body as BodyInit : JSON.stringify(body) }) })
  return { s: r.status, j: await r.json().catch(() => ({})) as any, c: r.headers.get('set-cookie') ?? '', h: r.headers }
}
const page = async (p: string, h = {}) => { const r = await fetch(U + p, { headers: h, redirect: 'manual' }); return { s: r.status, t: await r.text(), h: r.headers } }
const F = { title: '시험 글\n둘째 줄', kicker: '시험', summary: '시험용 소개', image: 'gym.jpg', color: '#17120e', class: 'amateur', body: '**비밀초안** 본문이에요' }
const ALL = ['list', 'save', 'publish', 'discard', 'hide', 'order', 'remove', 'restore', 'revs', 'photo', 'gallery', 'fresh', 'warm', 'passwd', 'others']
const pic = fs.readFileSync('public/img/gym.jpg')
try {
  for (let i = 0; i < 60; i++) { try { await fetch(U + '/robots.txt'); break } catch { await new Promise(r => setTimeout(r, 200)) } }
  const day = await page('/')
  ok('저장이 비어 있을 때 첫 화면은 지금 글 그대로', day.s === 200 && day.t.includes('안 들어가요') && day.t.includes('몬스터'))

  /* 1. 로그인 없이 */
  for (const op of ALL) { ok(`로그인 없이 ${op} 거절`, (await call(op, op === 'photo' ? pic : {})).s === 401); ok(`가짜 쿠키로 ${op} 거절`, (await call(op, {}, { cookie: `__Host-mh=${Buffer.from(JSON.stringify({ t: Date.now(), r: 'x' })).toString('base64url')}.AAAA` })).s === 401) }
  for (const op of ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'nothing']) ok(`이상한 이름 ${op}`, [401, 404].includes((await call(op)).s))
  for (const m of ['GET', 'PUT', 'DELETE', 'PATCH']) ok(`${m} 거절`, (await call('list', {}, {}, m)).s === 403)
  ok('저장 폴더에 아무것도 안 생김', !fs.existsSync(DIR + '/posts.json'))
  ok('관리자 페이지 자체에는 글 없음', !(await page('/admin')).t.includes('안 들어가요'))
  const ad = await page('/admin'); ok('검색과 끼워 넣기 막음', ad.h.get('x-robots-tag')?.includes('noindex') && ad.h.get('x-frame-options') === 'DENY' && ad.t.includes('noindex'))
  ok('robots와 사이트맵', (await page('/robots.txt')).t.includes('Disallow: /admin') && !(await page('/sitemap.xml')).t.includes('/admin'))

  /* 2. 로그인 */
  const st = await call('state'); ok('상태는 두 가지만 알려 줌', JSON.stringify(st.j) === '{"ready":true,"in":false}')
  ok('링크 없이 비밀번호 정하기 거절', (await call('setup', { token: 'x'.repeat(43), password: 'abcdefgh12345' }, { 'x-real-ip': '9.9.9.1' })).s === 403)
  for (let i = 0; i < 5; i++) ok('틀린 비밀번호', (await call('login', { password: 'wrong' + i }, { 'x-real-ip': '9.9.9.9' })).s === 403)
  ok('여섯 번째는 맞아도 막음', (await call('login', { password: PW }, { 'x-real-ip': '9.9.9.9' })).s === 429)
  const L = await call('login', { password: PW }, { 'x-real-ip': '1.1.1.1' }); ok('로그인', L.s === 200)
  ok('쿠키는 화면 코드가 못 읽고, 다른 사이트로 안 감', /HttpOnly/.test(L.c) && /Secure/.test(L.c) && /SameSite=Strict/.test(L.c))
  jar = L.c.split(';')[0]
  ok('다른 사이트에서 온 요청 거절', (await call('list', {}, { origin: 'https://evil.example' })).s === 403 && (await call('list', {}, { 'x-mh': '' })).s === 403 && (await call('list', {}, { origin: 'null' })).s === 403 && (await fetch(`${U}/api/admin/list`, { method: 'POST', headers: { 'x-mh': '1', cookie: jar }, body: '{}' })).status === 403)

  /* 3. 초안은 밖에서 안 보임 */
  let r = await call('list'); ok('지금 글 여섯 편', r.j.order.length === 6 && r.j.order[0] === 'first-shot' && r.h.get('cache-control')?.includes('no-store'))
  const up = await call('photo', pic, { 'content-type': 'image/jpeg' }); ok('사진 저장', /^p-[0-9a-f]{24}\.jpg$/.test(up.j.name))
  ok('사진 아닌 파일 거절', (await call('photo', Buffer.from('<svg onload=alert(1)>'.repeat(30)), { 'content-type': 'image/jpeg' })).s === 400)
  const f = { ...F, image: up.j.name }
  r = await call('save', { id: 'n-1', base: 0, fields: f }); const me = () => r.j.items.find((i: any) => i.id === 'n-1'); ok('초안 저장', r.s === 200 && !me().live && /^\d{6}$/.test(me().slug))
  const slug = me().slug
  ok('초안은 첫 화면에 없음', !(await page('/')).t.includes('비밀초안') && !(await page('/')).t.includes('시험용 소개'))
  ok('초안 주소는 404', (await page('/magazine/' + slug)).s === 404)
  ok('초안 사진은 404', (await page('/photo/' + up.j.name)).s === 404)
  const mine = await page('/photo/' + up.j.name, { cookie: jar }); ok('초안 사진은 로그인하면 보임', mine.s === 200 && mine.h.get('cache-control') === 'private, no-store')
  ok('이상한 사진 이름', (await page('/photo/..%2fauth.json', { cookie: jar })).s === 404 && (await page('/photo/auth.json', { cookie: jar })).s === 404)

  /* 4. 올리기 */
  ok('빈 칸이 있으면 못 올림', (await call('publish', { id: 'n-1', base: me().at, fields: { ...f, summary: ' ' } })).s === 400)
  const t0 = Date.now(); r = await call('publish', { id: 'n-1', base: me().at, fields: f }); ok('올리기', r.s === 200 && me().live)
  const home = await page('/'), took = Date.now() - t0
  ok('바로 첫 화면에 나옴', home.t.includes('시험용 소개') && home.t.includes('안 들어가요')); console.log(`  올리고 첫 화면에 나오기까지 ${took}ms`)
  const art = await page('/magazine/' + slug); ok('글 페이지', art.s === 200 && art.t.includes('<strong>비밀초안</strong>') && art.t.includes('og:title') && art.t.includes(`/photo/${up.j.name}`))
  const og = /property="og:image" content="([^"]+)"/.exec(art.t)?.[1] ?? ''; const o = await fetch(og.replace(/^https?:\/\/[^/]+/, U)); ok('카톡 미리보기 그림', o.status === 200 && o.headers.get('content-type') === 'image/png' && (await o.arrayBuffer()).byteLength > 20000)
  ok('사이트맵에 들어감', (await page('/sitemap.xml')).t.includes('/magazine/' + slug))
  const pub = await page('/photo/' + up.j.name); ok('사진도 공개', pub.s === 200 && !!pub.h.get('cache-control')?.startsWith('public'))
  ok('두 번째 자리', r.j.order[1] === 'n-1')

  /* 5. 고치기, 겹쳐 고치기, 지난 내용 */
  const old = me().at; r = await call('save', { id: 'n-1', base: old, fields: { ...f, summary: '고치는 중' } }); ok('고치는 내용은 밖에서 안 보임', !(await page('/')).t.includes('고치는 중'))
  const c = await call('save', { id: 'n-1', base: old, fields: { ...f, summary: '다른 기기' } }); ok('다른 기기가 먼저 고쳤으면 덮어쓰지 않음', c.s === 409 && c.j.item.draft.summary === '고치는 중' && !('revs' in c.j.item))
  ok('올린 글 주소는 안 바뀜', (r = await call('publish', { id: 'n-1', base: me().at, fields: { ...f, summary: '고친 소개' }, slug: 'new-slug' })).s === 200 && me().slug === slug)
  ok('고친 내용이 나옴', (await page('/')).t.includes('고친 소개')); ok('지난 내용이 남음', (await call('revs', { id: 'n-1' })).j.revs[0].f.summary === '시험용 소개')
  ok('이미 쓰는 주소 거절', (await call('save', { id: 'n-2', base: 0, fields: F, slug: 'spacing' })).s === 400 && (await call('save', { id: 'n-2', base: 0, fields: F, slug: '../x' })).s === 400)
  ok('나쁜 값 거절', (await call('save', { id: 'n-2', base: 0, fields: { ...F, color: 'red;}' } })).s === 400 && (await call('save', { id: 'n-2', base: 0, fields: { ...F, image: '../../x.jpg' } })).s === 400 && (await call('save', { id: '__proto__', base: 0, fields: F })).s === 400)
  r = await call('save', { id: 'n-3', base: 0, fields: { ...F, title: '</script><script>alert(1)</script>', body: '<img src=x onerror=alert(1)> [x](javascript:alert(1))' }, slug: 'x-test' }); r = await call('publish', { id: 'n-3', base: r.j.items.find((i: any) => i.id === 'n-3').at, fields: { ...F, title: '</script><script>alert(1)</script>', body: '<img src=x onerror=alert(1)> [x](javascript:alert(1))' } })
  const x = await page('/magazine/x-test'); ok('글에 코드를 써도 실행되지 않음', x.s === 200 && !x.t.includes('<script>alert(1)') && !/<img[^>]*onerror=alert/.test(x.t) && !x.t.includes('href="javascript:'))
  r = await call('remove', { id: 'n-3' })

  /* 6. 순서, 숨기기, 삭제, 되살리기 */
  r = await call('order', { order: ['n-1', ...r.j.order.filter((i: string) => i !== 'n-1')] }); const h2 = (await page('/')).t; ok('맨 위 글이 표지', r.s === 200 && /class="card cover"[^>]*href="\/magazine\/\d{6}"|href="\/magazine\/\d{6}"[^>]*class="card cover"|class="card cover"[^>]*data-href="\/magazine\/\d{6}"/.test(h2))
  ok('빠진 순서 거절', (await call('order', { order: ['n-1'] })).s === 409)
  await call('hide', { id: 'n-1', hidden: true }); ok('숨기면 첫 화면과 주소에서 사라짐', !(await page('/')).t.includes('고친 소개') && (await page('/magazine/' + slug)).s === 404 && !(await page('/sitemap.xml')).t.includes(slug) && (await page('/photo/' + up.j.name)).s === 404)
  await call('hide', { id: 'n-1', hidden: false }); ok('다시 보이기', (await page('/magazine/' + slug)).s === 200)
  r = await call('remove', { id: 'n-1' }); ok('삭제', !r.j.order.includes('n-1') && (await page('/magazine/' + slug)).s === 404)
  r = await call('restore', { id: 'n-1' }); ok('되살리면 숨김으로', me().hidden && (await page('/magazine/' + slug)).s === 404)
  ok('원래 글들은 그대로', (await page('/magazine/spacing')).s === 200)

  /* 7. 저장 공간이 멈췄을 때 */
  await call('hide', { id: 'first-day', hidden: true }) /* 바꾸고, 화면이 하듯 페이지를 미리 만든 뒤 멈춘 경우 */
  await call('fresh'); ok('미리 만들기', (await call('warm')).s === 200)
  fs.renameSync(DIR + '/posts.json', DIR + '/keep'); fs.mkdirSync(DIR + '/posts.json')
  ok('저장이 멈춰도 홈페이지는 나옴', (await page('/')).s === 200 && (await page('/magazine/spacing')).s === 200)
  const worst = [(await page('/')).s, (await page('/magazine/first-shot')).s, (await page('/magazine/spacing')).s, (await page('/training')).s, (await page('/sitemap.xml')).s, (await page('/classes')).s, (await page('/classes/youth')).s, (await page('/privacy')).s]; console.log('  멈춘 동안', worst.join()); ok('멈춰도 모든 페이지가 바뀐 내용으로 나옴', worst.every(s => s === 200))
  const down = await call('list'); ok('관리자에는 알려 줌', down.s === 500 && /저장 공간/.test(down.j.say))
  fs.rmdirSync(DIR + '/posts.json'); fs.renameSync(DIR + '/keep', DIR + '/posts.json')
  ok('돌아오면 바뀐 내용으로', !(await page('/')).t.includes('무엇을 챙길까요'))

  /* 8. 로그아웃 */
  const before = jar, ot = await call('others'); jar = ot.c.split(';')[0]
  ok('다른 기기 모두 로그아웃', (await call('list', {}, { cookie: before })).s === 401 && (await call('list')).s === 200)
  const saved = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => fs.readFileSync(`${DIR}/${f}`, 'utf8')).join(''); ok('저장 공간에 비밀번호 원문 없음', !saved.includes(PW))
} finally { process.kill(-srv.pid!); fs.rmSync(DIR, { recursive: true, force: true }) }
console.log(bad ? `실패 ${bad} / ${n}` : `모두 통과 ${n}`); process.exit(bad ? 1 : 0)
