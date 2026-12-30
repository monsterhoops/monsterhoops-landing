import { articlePage } from '@/lib/article-page'
const p = articlePage('classes')
export const generateMetadata = p.generateMetadata
export const generateStaticParams = p.generateStaticParams
export default p.Page
