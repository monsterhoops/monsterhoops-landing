import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { PHOTO } from './admin/posts'
import { store } from './admin/store'
import { getClasses, getPosts } from './content'
import { SITE } from './site'

const font = () => readFile(path.join(process.cwd(), 'assets', 'Pretendard-Bold.ttf'))
const logo = async () => `data:image/png;base64,${(await readFile(path.join(process.cwd(), 'public', 'icons', 'icon-192.png'))).toString('base64')}`
const photo = async (n: string) => {
  const b = PHOTO.test(n) ? await (await store())?.file('photo/' + n) : await readFile(path.join(process.cwd(), 'public', 'img', n))
  if (!b) throw new Error('photo')
  return `data:image/jpeg;base64,${Buffer.from(b).toString('base64')}`
}

/** 카톡으로 보낼 때 나오는 그림. 글마다 저절로 만들어져요. */
export async function shareImage(kind?: 'magazine' | 'classes', slug?: string) {
  const item = kind && (kind === 'magazine' ? await getPosts() : getClasses()).find(i => i.slug === slug)
  const title = item ? item.title : '농구를 배우고, 읽고,\n함께하는 곳'
  const bg = item?.color ?? '#000000'
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', background: bg, color: '#fff', fontFamily: 'P' }}>
      <div style={{ width: 640, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 20px 60px 68px' }}>
        <div style={{ fontSize: 30, opacity: .82 }}>{item?.kicker ?? SITE.slogan}</div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 70, lineHeight: 1.22, letterSpacing: -2 }}>{title.split('\n').map(l => <div key={l}>{l}</div>)}</div>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 30 }}><img src={await logo()} width={64} height={64} style={{ borderRadius: 16, marginRight: 18 }} />몬스터훕스</div>
      </div>
      <img src={await photo(item?.image ?? 'rise.jpg')} width={560} height={630} style={{ objectFit: 'cover' }} />
    </div>,
    { width: 1200, height: 630, fonts: [{ name: 'P', data: await font(), weight: 700 }] },
  )
}
