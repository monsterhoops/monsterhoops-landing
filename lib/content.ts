import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { unstable_cache } from 'next/cache'
import { published, type Doc } from './admin/posts'
import { store } from './admin/store'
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

export const getClasses = () => read<Klass>('classes').sort((a, b) => a.order - b.order)
/** 저장소에 들어 있는 글. 관리자 화면의 저장 공간이 비어 있거나 아직 없을 때 써요. */
export const filePosts = () => read<Post>('magazine').filter(p => !(live && p.draft)).sort((a, b) => a.order - b.order)

/**
 * 관리자 화면에서 올린 글. 한 번 읽으면 기억해 두고, 글을 올리거나 바꿀 때만(태그 posts) 다시 읽어요.
 * 글을 올리면 모든 페이지를 바로 다시 만들어 둬요(app/api/admin). 그래서 나중에 저장 공간이 멈춰도 만들어 둔 페이지가 그대로 나와요.
 * 수업, 문의 화면은 저장 공간을 아예 읽지 않아요.
 */
const saved = unstable_cache(async () => {
  for (let i = 0; ; i++) try { const d = await (await store())!.read<Doc>('posts'); return d && published(d.v) } catch (e) { if (i > 1) throw e; await new Promise(r => setTimeout(r, 200 * (i + 1))) }
}, ['posts-v1', process.env.VERCEL_DEPLOYMENT_ID ?? process.env.BUILD_MARK ?? ''], { tags: ['posts'] }) /* 배포마다 새로 읽어요. 지난 빌드의 묵은 글이 섞이지 않게 */
export async function getPosts(): Promise<Post[]> { return (await store() ? await saved() : null) ?? filePosts() }
export async function getContent(): Promise<Content> { return { posts: await getPosts(), classes: getClasses() } }

/** 개인정보처리방침. {{전화}}처럼 적은 곳은 사업자 정보로 채워요. */
export const getPrivacy = () => matter(fs.readFileSync(path.join(process.cwd(), 'content/privacy.md'), 'utf8')).content
  .replace(/\{\{(.+?)\}\}/g, (_, k: keyof typeof BIZ) => BIZ[k] ?? '')
export const oneLine = (t: string) => t.replace(/\n/g, ' ')
