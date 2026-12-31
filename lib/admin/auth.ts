/** 로그인. 플레이북 앱과 같은 방식이에요. 비밀번호 원문은 어디에도 저장하지 않아요. */
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { change, type Db } from './db'
import { No } from './posts'

const MIN = 60000, DAY = 1440 * MIN
export const LIFE = 90 * DAY, NAME = '__Host-mh'
type Auth = { salt: string; hash: string; key: string; by: string; made: number; used?: string[] }
type Tries = { ips: Record<string, [number, number]>; all: [number, number] }
export type Setup = { hash: string; until: number } | null
export const sha = (t: string) => createHash('sha256').update(t).digest('hex')
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)))
const slow = (pw: string, salt: string) => new Promise<string>((ok, no) => scrypt(pw.normalize('NFC'), salt, 32, { N: 65536, r: 8, p: 1, maxmem: 128 * 1024 * 1024 }, (e, k) => e ? no(e) : ok(k.toString('hex'))))
const good = (pw: unknown): string => {
  if (typeof pw !== 'string' || pw.length < 12) throw new No(400, '열두 글자 이상으로 정해 주세요.')
  if (pw.length > 200) throw new No(400, '비밀번호가 너무 길어요.')
  if (new Set(pw).size < 5) throw new No(400, '같은 글자가 너무 많아요. 더 어렵게 정해 주세요.')
  return pw
}
const lock = async (pw: string, by: string): Promise<Auth> => { const salt = randomBytes(16).toString('hex'); return { salt, hash: await slow(pw, salt), key: randomBytes(32).toString('hex'), by, made: Date.now() } }

export function auth(db: Db, setup: Setup, now = Date.now) {
  const get = async () => (await db.read<Auth>('auth'))?.v
  const sign = (k: string, b: string) => createHmac('sha256', k).update('admin|' + b).digest('base64url')
  const cookie = (k: string) => { const b = Buffer.from(JSON.stringify({ t: now(), r: randomBytes(6).toString('hex') })).toString('base64url'); return `${b}.${sign(k, b)}` }
  const check = (c: string | undefined, a: Auth | undefined) => {
    const [b, m] = String(c ?? '').split('.')
    if (!a || !b || !m || !same(m, sign(a.key, b))) return null
    const { t } = JSON.parse(Buffer.from(b, 'base64url').toString()) as { t: number }
    return now() - t < LIFE ? { t, a } : null
  }
  /** 비밀번호를 보기 전에 먼저 한 번으로 세요. 같은 곳에서 15분에 5번, 모두 합쳐 한 시간에 30번 */
  async function count(ip: string) {
    const h = sha('ip' + ip).slice(0, 16)
    let left = 0
    await change<Tries>(db, 'tries', v => {
      const n = now(), ips = Object.fromEntries(Object.entries(v?.ips ?? {}).filter(([, [, s]]) => n - s < 15 * MIN))
      const all = v?.all && n - v.all[1] < 60 * MIN ? v.all : [0, n] as [number, number], me = ips[h] ?? [0, n]
      left = me[0] >= 5 ? me[1] + 15 * MIN - n : all[0] >= 30 ? all[1] + 60 * MIN - n : 0
      if (left) return
      ips[h] = [me[0] + 1, me[1]]
      return { ips, all: [all[0] + 1, all[1]] }
    })
    if (left) throw new No(429, `여러 번 틀려서 잠시 막았어요. ${Math.ceil(left / MIN)}분 뒤에 다시 해 주세요.`)
    return () => change<Tries>(db, 'tries', v => { if (!v) return; const ips = { ...v.ips }; delete ips[h]; return { ips, all: [Math.max(0, v.all[0] - 1), v.all[1]] } })
  }
  type B = Record<string, unknown>
  return {
    /** 로그인한 사람인지. 모든 읽기와 쓰기가 이걸 먼저 지나요. */
    async who(c: string | undefined) { return c ? check(c, await get()) : null },
    renew: (s: { t: number; a: Auth }) => now() - s.t > DAY ? cookie(s.a.key) : undefined,
    open: {
      async state(_: B, r: { cookie?: string }) { const a = await get(); return { json: { ready: !!a, in: !!check(r.cookie, a) } } },
      /** 한 번짜리 링크로 비밀번호를 정해요. 링크는 한 번 쓰면 끝 */
      async setup(b: B, r: { ip: string }) {
        const ok = await count(r.ip)
        if (!setup?.hash || now() > setup.until || typeof b.token !== 'string' || !same(sha(b.token), setup.hash)) throw new No(403, '이 링크는 쓸 수 없어요. 새 링크를 받아 주세요.')
        const N = await lock(good(b.password), setup.hash)
        await change<Auth>(db, 'auth', v => { if (v?.by === setup.hash || v?.used?.includes(setup.hash)) throw new No(403, '이미 쓴 링크예요. 비밀번호로 로그인해 주세요.'); return { ...N, used: [...(v?.used ?? []), setup.hash].slice(-20) } })
        await ok(); return { json: {}, cookie: cookie(N.key) }
      },
      async login(b: B, r: { ip: string }) {
        const ok = await count(r.ip), a = await get(), pw = typeof b.password === 'string' ? b.password.slice(0, 200) : ''
        const h = await slow(pw, a?.salt ?? '00')
        if (!a || !same(h, a.hash)) throw new No(403, '비밀번호가 맞지 않아요.')
        await ok(); return { json: {}, cookie: cookie(a.key) }
      },
      async out() { return { json: {}, cookie: '' } },
    },
    inside: {
      async passwd(b: B, r: { ip: string }) {
        const ok = await count(r.ip), a = (await get())!
        if (!same(await slow(String(b.old ?? '').slice(0, 200), a.salt), a.hash)) throw new No(403, '지금 비밀번호가 맞지 않아요.')
        const N = await lock(good(b.password), a.by)
        await change<Auth>(db, 'auth', v => ({ ...N, used: v?.used ?? [] })); await ok()
        return { json: {}, cookie: cookie(N.key) }
      },
      /** 다른 기기를 모두 로그아웃. 서명 열쇠를 바꾸면 전에 준 로그인이 모두 끝나요 */
      async others() { const key = randomBytes(32).toString('hex'); await change<Auth>(db, 'auth', v => ({ ...v!, key })); return { json: {}, cookie: cookie(key) } },
    },
  }
}
