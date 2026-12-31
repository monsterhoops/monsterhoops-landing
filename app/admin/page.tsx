import type { Metadata } from 'next'
import { Admin } from '@/components/admin/admin'
import { getClasses } from '@/lib/content'
import './admin.css'
export const metadata: Metadata = { title: { absolute: '홈페이지 관리' }, robots: { index: false, follow: false }, alternates: { canonical: null } }
/** 이 페이지 자체에는 글이 없어요. 글은 로그인한 뒤 서버에서 받아 와요. */
export default function Page() { return <Admin classes={getClasses()} /> }
