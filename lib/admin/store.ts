import { BlobError, BlobPreconditionFailedError, del, get, put } from '@vercel/blob'
import { Clash, type Bytes, type Db } from './db'

/** Vercel 비공개 저장. 열쇠는 Vercel이 함수에 직접 넣어 줘요. 코드와 저장소에는 없어요. */
/** 실제 사이트의 글은 web/, 시험 주소의 글은 try/ 아래에 따로 둬요. 시험하다가 실제 글을 건드릴 수 없게요 */
const P = process.env.VERCEL_ENV === 'production' ? 'web' : 'try'
const J = (n: string) => `${P}/${n}.json`, F = (n: string) => `${P}/${n}`
const blob: Db = {
  async read<T>(n: string) {
    const r = await get(J(n), { access: 'private', useCache: false })
    /* 1KB가 넘으면 압축해서 보내느라 etag 앞에 W/가 붙어요. 그대로 쓰면 '그 사이 바뀜'으로 거절돼서 떼어 내요 */
    return r?.stream ? { v: JSON.parse(await new Response(r.stream).text()) as T, etag: r.blob.etag.replace(/^W\//, '') } : null
  },
  async write(n, v, etag) {
    try {
      const r = await put(J(n), JSON.stringify(v), { access: 'private', contentType: 'application/json', addRandomSuffix: false, ...(etag ? { ifMatch: etag, allowOverwrite: true } : { allowOverwrite: false }) })
      return r.etag
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError || (e instanceof BlobError && /already exists/i.test(e.message))) throw new Clash('clash')
      throw e
    }
  },
  async file(n) { const r = await get(F(n), { access: 'private' }); return r?.stream ? new Uint8Array(await new Response(r.stream).arrayBuffer()) : null },
  async putFile(n, b: Bytes) { await put(F(n), new Blob([b]), { access: 'private', contentType: 'image/jpeg', addRandomSuffix: false }) },
  async del(ns) { await del(ns.map(n => n.startsWith('photo/') ? F(n) : J(n))) },
}
/** 저장 공간이 아직 없으면 null이에요. 그때 홈페이지는 content 폴더의 글을 그대로 보여 줘요. */
export const store = async (): Promise<Db | null> => {
  if (process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN) return blob
  /* 내 컴퓨터에서 시험할 때만. Vercel에서는 쓰이지 않아요 */
  if (process.env.ADMIN_TEST_DIR && !process.env.VERCEL) return (await import('./disk')).disk(process.env.ADMIN_TEST_DIR)
  return null
}
