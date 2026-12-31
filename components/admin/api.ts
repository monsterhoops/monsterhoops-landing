/** 서버와 이야기하는 일은 이 파일만 해요. 미리보기(preview-admin)는 같은 모양의 다른 파일을 써요. */
export class ApiError extends Error { constructor(say: string, public code = 0, public more: Record<string, unknown> = {}) { super(say) } }
const send = async (op: string, init: RequestInit) => {
  let r: Response
  try { r = await fetch('/api/admin/' + op, { method: 'POST', credentials: 'same-origin', cache: 'no-store', ...init }) } catch { throw new ApiError('인터넷에 연결돼 있지 않아요.') }
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new ApiError(j.say ?? '서버가 답하지 않아요. 잠시 뒤에 다시 해 주세요.', r.status, j)
  return j
}
const post = (op: string, body: object = {}) => send(op, { headers: { 'content-type': 'application/json', 'x-mh': '1' }, body: JSON.stringify(body) })
const PUBLIC = ['publish', 'hide', 'order', 'remove']
let timer = 0
export async function api<T = unknown>(op: string, body: object = {}): Promise<T> {
  const r = await post(op, body)
  /* 홈페이지가 바뀌는 일 뒤에는 조금 있다가 한 번 더 새로 읽고, 모든 페이지를 미리 만들어 둬요 */
  if (PUBLIC.includes(op)) { clearTimeout(timer); timer = window.setTimeout(() => void post('fresh').then(() => post('warm')).catch(() => {}), 1200) }
  return r
}
export const upload = async (b: Blob): Promise<string> => (await send('photo', { headers: { 'content-type': 'image/jpeg', 'x-mh': '1' }, body: b })).name
export const DEMO = false
/** 비밀번호를 정하는 링크로 들어왔을 때. 주소에 남은 값은 바로 지워요 */
export const linkToken = () => { const m = /^#setup=([\w-]{20,100})$/.exec(location.hash); if (m) history.replaceState(null, '', location.pathname); return m?.[1] ?? '' }
export const pageUrl = (slug: string) => `${location.origin}/magazine/${slug}`
