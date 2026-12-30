import { shareImage } from '@/lib/share-image'
import { articlePage } from '@/lib/article-page'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = '몬스터훕스'
export const generateStaticParams = articlePage('magazine').generateStaticParams
export default async function Image({ params }: { params: Promise<{ slug: string }> }) { return shareImage('magazine', (await params).slug) }
