import type { Setup } from './auth'
/** 비밀번호를 정하는 한 번짜리 링크의 지문(sha256). 링크 자체는 여기에 없어요. 새 링크: node lib/admin/link.mjs https://주소 */
const setup: Setup = { hash: 'dfbffa3ff524f8a4c8c566999aea382dad5937048607c72737ed7cb500f777cc', until: 1798941115601 }
export default setup
