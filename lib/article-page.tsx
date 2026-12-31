import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Layer } from '@/components/layer'
import { img } from '@/components/paths'
import { Article } from '@/components/views'
import { getClasses, getPosts, oneLine } from './content'
import { SITE } from './site'

type Props = { params: Promise<{ slug: string }> }
const find = async (kind: 'magazine' | 'classes', { params }: Props) => {
  const { slug } = await params, classes = getClasses(), posts = kind === 'magazine' ? await getPosts() : []
  const item = (kind === 'magazine' ? posts : classes).find(i => i.slug === slug)
  if (!item) notFound()
  return { item, classes, posts }
}

/** 글과 수업 안내 페이지를 한 번에 만들어요. 바로 열 때와 목록 위로 펼칠 때 같은 내용이에요. */
export function articlePage(kind: 'magazine' | 'classes') {
  return {
    async Page(p: Props) {
      const { item, classes, posts } = await find(kind, p)
      const ld = item.kind === 'magazine' && {
        '@context': 'https://schema.org', '@type': 'Article', headline: oneLine(item.title), description: item.summary, inLanguage: 'ko',
        image: SITE.url + img(item.image), mainEntityOfPage: SITE.url + item.href, publisher: { '@type': 'Organization', name: SITE.name },
        ...(item.date && { datePublished: item.date }),
      }
      return (
        <Layer href={item.href} label={oneLine(item.title)}>
          {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replaceAll('<', '\\u003c') }} />}
          <Article item={item} classes={classes} posts={posts} />
        </Layer>
      )
    },
    async generateMetadata(p: Props): Promise<Metadata> {
      const { item } = await find(kind, p), title = oneLine(item.title)
      return { title, description: item.summary, alternates: { canonical: item.href }, openGraph: { title, description: item.summary, url: item.href, type: 'article', siteName: SITE.name, locale: 'ko_KR' } }
    },
    generateStaticParams: async () => { return (kind === 'magazine' ? await getPosts() : getClasses()).map(i => ({ slug: i.slug })) },
  }
}
