import { shareImage } from '@/lib/share-image'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = '몬스터훕스'
export default function Image() { return shareImage() }
