/** 저장 공간의 모양. 진짜는 Vercel 비공개 저장(store.ts), 시험과 미리보기는 메모리(ram)예요. */
export class Clash extends Error {}
export type Bytes = Uint8Array<ArrayBuffer>
export interface Db {
  read<T>(name: string): Promise<{ v: T; etag: string } | null>
  /** etag가 null이면 새로 만들 때만, 있으면 그 사이 아무도 안 고쳤을 때만 써요. */
  write(name: string, v: unknown, etag: string | null): Promise<string>
  file(name: string): Promise<Bytes | null>
  putFile(name: string, b: Bytes): Promise<void>
  del(names: string[]): Promise<void>
}
/** 읽고 고쳐 쓰기. 그 사이 다른 요청이 먼저 썼으면 다시 읽어서 해요. f가 undefined를 주면 쓰지 않아요. */
export async function change<T>(db: Db, name: string, f: (v: T | null) => T | undefined | Promise<T | undefined>, tries = 8) {
  for (let i = 0; ; i++) {
    const o = await db.read<T>(name), v = await f(o?.v ?? null)
    if (v === undefined) return
    try { return await db.write(name, v, o?.etag ?? null) } catch (e) {
      if (!(e instanceof Clash) || i >= tries) throw e
      await new Promise(k => setTimeout(k, 20 + Math.random() * 60 * (i + 1)))
    }
  }
}
export function ram(): Db & { m: Map<string, { t: string; e: string }>; files: Map<string, Bytes> } {
  const m = new Map<string, { t: string; e: string }>(), files = new Map<string, Bytes>()
  let n = 0
  return {
    m, files,
    async read(k) { const x = m.get(k); return x ? { v: JSON.parse(x.t), etag: x.e } : null },
    async write(k, v, etag) {
      if ((m.get(k)?.e ?? null) !== etag) throw new Clash('clash')
      m.set(k, { t: JSON.stringify(v), e: 'e' + ++n }); return 'e' + n
    },
    async file(k) { return files.get(k) ?? null },
    async putFile(k, b) { files.set(k, b) },
    async del(ks) { for (const k of ks) { m.delete(k); files.delete(k) } },
  }
}
