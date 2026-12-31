import { Home } from '@/components/views'
import { getContent } from '@/lib/content'
export const metadata = { alternates: { canonical: '/' } }
export default async function Page() { return <Home {...await getContent()} /> }
