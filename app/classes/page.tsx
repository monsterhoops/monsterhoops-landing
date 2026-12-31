import { Academy } from '@/components/views'
import { getClasses } from '@/lib/content'
export const metadata = { title: '아카데미', description: '유소년, 성인, 엘리트·프로, 대표팀. 몬스터훕스의 수업과 시간표, 회비를 한 번에 볼 수 있어요.', alternates: { canonical: '/classes' } }
export default function Page() { return <Academy posts={[]} classes={getClasses()} /> }
