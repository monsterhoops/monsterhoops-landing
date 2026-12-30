import { Layer } from '@/components/layer'
import { Privacy } from '@/components/views'
import { getPrivacy } from '@/lib/content'
export const metadata = { title: '개인정보처리방침', description: '몬스터훕스 홈페이지에서 개인정보를 어떻게 다루는지 알려 드려요.', alternates: { canonical: '/privacy' } }
export default function Page() { return <Layer href="/privacy" label="개인정보처리방침"><Privacy text={getPrivacy()} /></Layer> }
