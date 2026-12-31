import { Training } from '@/components/views'
import { getContent } from '@/lib/content'
export const metadata = { title: '트레이닝', description: '혼자서도 따라 할 수 있는 농구 훈련을 움직이는 그림으로 모아요.', alternates: { canonical: '/training' } }
export default async function Page() { return <Training {...await getContent()} /> }
