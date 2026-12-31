/** 시험용 저장. 폴더에 파일로 남겨요. */
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { Clash, type Db } from './db'
export function disk(dir: string): Db {
  const at = (n: string) => path.join(/* turbopackIgnore: true */ dir, n.replaceAll('/', '_')), tag = (t: string) => createHash('sha1').update(t).digest('hex')
  const read = async (n: string) => { try { return await fs.readFile(at(n + '.json'), 'utf8') } catch (e) { if ((e as { code?: string }).code === 'ENOENT') return null; throw e } }
  return {
    async read(n) { const t = await read(n); return t === null ? null : { v: JSON.parse(t), etag: tag(t) } },
    async write(n, v, etag) { const o = await read(n); if ((o === null ? null : tag(o)) !== etag) throw new Clash('clash'); const t = JSON.stringify(v); await fs.writeFile(at(n + '.json'), t); return tag(t) },
    async file(n) { try { return new Uint8Array(await fs.readFile(at(n))) } catch { return null } },
    async putFile(n, b) { await fs.writeFile(at(n), b) },
    async del(ns) { for (const n of ns) await fs.rm(at(n), { force: true }) },
  }
}
