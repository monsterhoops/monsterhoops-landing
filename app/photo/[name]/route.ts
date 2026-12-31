import { auth, NAME } from '@/lib/admin/auth'
import { PHOTO, photosIn } from '@/lib/admin/posts'
import setup from '@/lib/admin/setup'
import { store } from '@/lib/admin/store'
import { getPosts } from '@/lib/content'

/** 관리자 화면에서 올린 사진. 홈페이지에 나온 글의 사진만 누구나 볼 수 있고, 초안의 사진은 로그인해야 보여요. */
export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params, db = await store(), none = () => new Response('없는 사진이에요.', { status: 404, headers: { 'cache-control': 'no-store' } })
  if (!db || !PHOTO.test(name)) return none()
  const open = (await getPosts()).some(p => photosIn(p).includes(name))
  if (!open && !await auth(db, setup).who((req.headers.get('cookie') ?? '').split(/;\s*/).find(c => c.startsWith(NAME + '='))?.slice(NAME.length + 1))) return none()
  const b = await db.file('photo/' + name)
  if (!b) return none()
  return new Response(b, {
    headers: {
      'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff',
      /* 글을 숨기거나 지우면 사진도 하루 안에 사라져요 */
      'cache-control': open ? 'public, max-age=86400, s-maxage=86400' : 'private, no-store',
    },
  })
}
