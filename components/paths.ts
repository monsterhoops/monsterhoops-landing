/** 사진 주소. 관리자 화면에서 올린 사진(p-로 시작)은 저장 공간에서, 나머지는 public/img에서 와요. */
export const img = (name: string) => (name.startsWith('p-') ? '/photo/' : '/img/') + name
export const icon = (name: string) => `/icons/${name}`
