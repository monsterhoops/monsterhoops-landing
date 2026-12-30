/** 모두 직접 그린 아이콘이에요. 애플의 SF Symbols는 웹에 쓸 수 없어서 넣지 않아요. */
const L = { fill: 'none', stroke: 'currentColor', strokeLinejoin: 'round', strokeLinecap: 'round' } as const
export const Icon = {
  /* 표지에 공이 뚫린 잡지 */
  mag: <svg viewBox="0 0 26 26" fill="currentColor" fillRule="evenodd" aria-hidden><path d="M7 3H20A2 2 0 0 1 22 5V21A2 2 0 0 1 20 23H7A2 2 0 0 1 5 21V5A2 2 0 0 1 7 3ZM13.500 6.500A4.200 4.200 0 1 0 13.500 14.900A4.200 4.200 0 1 0 13.500 6.500ZM9.300 18H17.700V19.700H9.300Z" /><path d="M9.300 10L17.700 11.400V10.100L9.500 8.700Z" /></svg>,
  /* 백보드와 골대 */
  aca: <svg viewBox="0 0 26 26" fill="currentColor" fillRule="evenodd" aria-hidden><path d="M4.500 3H21.500A1.500 1.500 0 0 1 23 4.500V13A1.500 1.500 0 0 1 21.500 14.500H4.500A1.500 1.500 0 0 1 3 13V4.500A1.500 1.500 0 0 1 4.500 3ZM9.500 6V11.500H16.500V6ZM11 7.500H15V10H11Z" /><path d="M6 15.800H20V17.600H6ZM8 18.800H11.200L11.800 23.600H9.600ZM12.400 18.800H13.600L13.400 23.600H12.600ZM14.800 18.800H18L16.400 23.600H14.200Z" /></svg>,
  /* 훈련 콘과 공 */
  tra: <svg viewBox="0 0 26 26" fill="currentColor" aria-hidden><path d="M9 3.200H12L13.600 9H7.400ZM6.900 10.800H14.100L15.600 16.200H5.400ZM4.900 18H16.100L16.800 20.500H18.300V23H2.700V20.500H4.200Z" /><circle cx="20.700" cy="14.700" r="3.600" /></svg>,
  /* 두 줄이 적힌 네모 말풍선 */
  ask: <svg viewBox="0 0 26 26" fill="currentColor" fillRule="evenodd" aria-hidden><path d="M6.500 4H19.500A3.500 3.500 0 0 1 23 7.500V14.500A3.500 3.500 0 0 1 19.500 18H19V22.200L13.600 18H6.500A3.500 3.500 0 0 1 3 14.500V7.500A3.500 3.500 0 0 1 6.500 4ZM7.500 8V9.700H18.500V8ZM7.500 12.200V13.900H14.500V12.200Z" /></svg>,
  x: <svg viewBox="0 0 18 18" aria-hidden><path d="M3 3L15 15M15 3L3 15" {...L} strokeWidth="2.200" /></svg>,
  back: <svg viewBox="0 0 18 18" aria-hidden><path d="M11.500 2.500L5 9L11.500 15.500" {...L} strokeWidth="2.200" /></svg>,
  clear: <svg viewBox="0 0 18 18" aria-hidden><circle cx="9" cy="9" r="8" fill="currentColor" /><path d="M6.200 6.200L11.800 11.800M11.800 6.200L6.200 11.800" {...L} stroke="var(--gbg2)" strokeWidth="1.700" /></svg>,
  updown: <svg viewBox="0 0 12 18" aria-hidden className="ud"><path d="M2.500 7L6 3.500L9.500 7M2.500 11L6 14.500L9.500 11" {...L} strokeWidth="1.800" /></svg>,
  warn: <svg viewBox="0 0 18 18" aria-hidden><circle cx="9" cy="9" r="8" fill="currentColor" /><path d="M9 4.800V9.800M9 13V13.100" {...L} stroke="#fff" strokeWidth="2" /></svg>,
  /* PC에서 보이는 틀 위쪽 표시. 흔한 모양을 선으로 직접 그렸어요 */
  status: <svg viewBox="0 0 80 13" aria-hidden><path d="M2 11.500V9M7 11.500V7M12 11.500V4.500M17 11.500V2" {...L} strokeWidth="2.600" /><path d="M28.500 5.200Q34.500 .2 40.500 5.200M31.300 8.300Q34.500 5.600 37.700 8.300" {...L} strokeWidth="1.900" /><circle cx="34.500" cy="11" r="1.500" fill="currentColor" /><rect x="52" y="1.500" width="24" height="10" rx="3" {...L} strokeWidth="1.600" /><rect x="54.500" y="4" width="15" height="5" rx="1.200" fill="currentColor" /></svg>,
}
