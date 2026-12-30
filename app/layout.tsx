import type { Metadata, Viewport } from 'next'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './globals.css'
import { Shell } from '@/components/shell'
import { getContent } from '@/lib/content'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: '몬스터훕스 | 동탄 농구 아카데미와 농구 매거진', template: '%s | 몬스터훕스' },
  description: SITE.desc,
  openGraph: { siteName: SITE.name, locale: 'ko_KR', type: 'website' },
  icons: { icon: [{ url: '/favicon.ico' }, { url: '/icons/icon-192.png', sizes: '192x192' }], apple: '/icons/icon-192.png' },
}
export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover', interactiveWidget: 'resizes-content', colorScheme: 'light dark',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#000000' }],
}
const org = {
  '@context': 'https://schema.org', '@type': 'SportsActivityLocation', name: '몬스터훕스 아카데미', url: SITE.url,
  image: SITE.url + '/icons/icon-512.png', sameAs: [SITE.instagram],
  address: { '@type': 'PostalAddress', addressCountry: 'KR', addressRegion: '경기도', addressLocality: '화성시', streetAddress: '금곡로 211-79' },
}

export default function Layout({ children, article }: { children: React.ReactNode; article: React.ReactNode }) {
  const { classes } = getContent()
  return (
    <html lang="ko">
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
      </head>
      <body><Shell classes={classes}>{children}{article}</Shell></body>
    </html>
  )
}
