import { revalidateTag } from 'next/cache'
import { getPosts } from '@/lib/content'
import setup from '@/lib/admin/setup'
import { serve } from '@/lib/admin/serve'
import { store } from '@/lib/admin/store'
import { SITE } from '@/lib/site'

/** 바뀐 페이지를 한 번씩 열어서 새로 만들어 둬요. 저장 공간이 나중에 멈춰도 이 페이지들이 나와요. */
async function warm() {
  if (process.env.VERCEL && process.env.VERCEL_ENV !== 'production') return
  const at = process.env.VERCEL ? SITE.url : `http://localhost:${process.env.PORT ?? 3000}`
  const paths = ['/', '/training', '/sitemap.xml', ...(await getPosts()).map(p => p.href)]
  for (let i = 0; i < paths.length; i += 6) await Promise.allSettled(paths.slice(i, i + 6).map(p => fetch(at + p, { cache: 'no-store', signal: AbortSignal.timeout(15000) }).then(r => r.arrayBuffer())))
}
const go = async (req: Request, { params }: { params: Promise<{ op: string }> }) =>
  serve(await store(), setup, req, (await params).op, { fresh: () => revalidateTag('posts', { expire: 0 }), warm })
export { go as GET, go as POST, go as PUT, go as DELETE, go as PATCH }
