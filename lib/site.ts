/** 사이트 전체에서 쓰는 정보. 바뀌면 여기만 고치면 돼요. */
export const SITE = {
  url: 'https://monsterhoops.kr',
  name: '몬스터훕스',
  slogan: 'BE A MONSTER.',
  desc: '농구를 배우고, 읽고, 함께하는 곳. 동탄 농구 아카데미 몬스터훕스의 매거진과 수업 안내예요.',
  address: '경기도 화성시 금곡로 211-79',
  kakao: 'https://pf.kakao.com/_iuTkxj/chat',
  instagram: 'https://www.instagram.com/mh_acdmy',
  map: 'https://map.kakao.com/link/search/몬스터훕스',
}

export const TABS = [
  { path: '/', name: '매거진', icon: 'mag' },
  { path: '/classes', name: '아카데미', icon: 'aca' },
  { path: '/training', name: '트레이닝', icon: 'tra' },
] as const

/** 글이나 수업 안내처럼 화면 위로 펼쳐지는 주소인지 */
export const isArticle = (path: string) => /^\/(magazine|classes)\/[^/]+\/?$/.test(path)
/** 글을 닫으면 돌아갈 목록 */
export const listOf = (path: string) => (path.startsWith('/classes') ? '/classes' : '/')
