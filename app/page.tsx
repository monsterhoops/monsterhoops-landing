import { Home } from '@/components/views'
import { getContent } from '@/lib/content'
export const metadata = { alternates: { canonical: '/' } }
export default function Page() { return <Home {...getContent()} /> }
