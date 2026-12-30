/** 사이트 전체에서 쓰는 정보. 바뀌면 여기만 고치면 돼요. */
export const SITE = {
  url: 'https://monsterhoops.kr',
  name: '몬스터훕스',
  slogan: 'BE A MONSTER.',
  year: 2026,
  desc: '농구를 배우고, 읽고, 함께하는 곳. 동탄 농구 아카데미 몬스터훕스의 매거진과 수업 안내예요.',
  /** 찾아오시는 길에 쓰는 주소 */
  address: '경기도 화성시 금곡로 211-79',
  kakao: 'https://pf.kakao.com/_iuTkxj/chat',
  instagram: 'https://www.instagram.com/mh_acdmy',
  map: 'https://map.kakao.com/link/search/몬스터훕스',
}

/** 화면 맨 아래와 개인정보처리방침에 쓰는 사업자 정보. 사업자등록증과 같게 적어요. */
export const BIZ = {
  상호: '몬스터훕스(Monster Hoops)',
  대표자: '이주한',
  사업자등록번호: '748-52-00756',
  주소: '경기도 화성시 금곡동 320-24 에이동',
  전화: '010-7284-5066',
  이메일: 'monsterhoops.official@gmail.com',
  '호스팅 제공자': 'Vercel Inc.',
}

export const TABS = [
  { path: '/', name: '매거진', icon: 'mag' },
  { path: '/classes', name: '아카데미', icon: 'aca' },
  { path: '/training', name: '트레이닝', icon: 'tra' },
] as const

/** 글이나 수업 안내처럼 화면 위로 펼쳐지는 주소인지 */
export const isArticle = (path: string) => /^\/((magazine|classes)\/[^/]+|privacy)\/?$/.test(path)
/** 글을 닫으면 돌아갈 목록 */
export const listOf = (path: string) => (path.startsWith('/classes') ? '/classes' : '/')
