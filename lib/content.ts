import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { BIZ } from './site'
import type { Content, Klass, Post } from './types'

/**
 * 글과 수업 안내는 content 폴더의 .md 파일이에요.
 * 파일 하나를 넣으면 주소, 목록, 카톡 미리보기, 사이트맵까지 저절로 생겨요.
 */
function read<T>(kind: 'magazine' | 'classes'): T[] {
  const dir = path.join(process.cwd(), 'content', kind)
  return fs
    .readdirSync(dir)
    .filter(f => f.endsWith('.md'))
    .map(f => {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), 'utf8'))
      const slug = f.slice(0, -3)
      const rows = (data.tables ?? []).map((t: { title: string; rows: unknown[][] }) => ({
        title: t.title, rows: t.rows.map(r => r.map(String)),
      }))
      return { ...data, tables: rows, slug, kind, href: `/${kind}/${slug}`, body: content.trim() } as T
    })
}

/** draft: true 인 글은 실제 사이트에는 나오지 않아요. 미리보기에서만 보여요. */
const live = process.env.VERCEL_ENV === 'production'

export function getContent(): Content {
  return {
    posts: read<Post>('magazine').filter(p => !(live && p.draft)).sort((a, b) => a.order - b.order),
    classes: read<Klass>('classes').sort((a, b) => a.order - b.order),
  }
}
/** 개인정보처리방침. {{전화}}처럼 적은 곳은 사업자 정보로 채워요. */
export const getPrivacy = () => matter(fs.readFileSync(path.join(process.cwd(), 'content/privacy.md'), 'utf8')).content
  .replace(/\{\{(.+?)\}\}/g, (_, k: keyof typeof BIZ) => BIZ[k] ?? '')
export const oneLine = (t: string) => t.replace(/\n/g, ' ')
