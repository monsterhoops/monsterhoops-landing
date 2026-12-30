import type { Klass } from './types'

/** 수업 파일(content/classes)의 시간표를 요일별로 모아요. 따로 적는 곳이 없어서 어긋날 일이 없어요. */
export type Slot = { k: Klass; name: string; time: string; from: number }
export const DAYS = ['월', '화', '수', '목', '금', '토']
const TIME = /(\d{1,2}):(\d{2})~\d{1,2}:\d{2}/

export function week(classes: Klass[]) {
  const out: Record<string, Slot[]> = Object.fromEntries(DAYS.map(d => [d, []]))
  for (const k of classes) for (const [day, text] of k.tables.find(t => t.title === '시간표')?.rows ?? []) {
    let name = ''
    for (const line of text.split('\n')) {
      const m = TIME.exec(line)
      if (!m) { name = line.trim(); continue }
      ;(out[day] ??= []).push({ k, name: line.replace(TIME, '').trim() || name, time: m[0], from: +m[1] * 60 + +m[2] })
    }
  }
  for (const d in out) out[d].sort((a, b) => a.from - b.from)
  return out
}
/** 회비 표. 없으면 그 수업의 첫 표(운영 안내)를 보여 줘요. */
export const fees = (k: Klass) => k.tables.find(t => t.title === '회비') ?? k.tables[0]
