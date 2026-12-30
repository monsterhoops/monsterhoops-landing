import type { MetadataRoute } from 'next'
import { getContent } from '@/lib/content'
import { SITE, TABS } from '@/lib/site'
export default function sitemap(): MetadataRoute.Sitemap {
  const c = getContent()
  return [...TABS.map(t => t.path), ...c.classes.map(k => k.href), ...c.posts.filter(p => !p.draft).map(p => p.href), '/privacy', '/academy'].map(p => ({ url: SITE.url + (p === '/' ? '' : p) }))
}
