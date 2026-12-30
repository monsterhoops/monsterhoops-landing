'use client'
import { useRef, useState } from 'react'
import { SITE } from '@/lib/site'
import type { Klass } from '@/lib/types'
import { Icon } from './icons'
import { A } from './nav'
import { isWide } from './wide'

/**
 * 문의 내용은 홈페이지에 저장하거나 보내지 않아요.
 * 적은 내용을 정리해서 복사해 주고, 카톡 채널에서 직접 보내게 안내해요.
 * 적던 내용은 이 화면을 닫을 때까지만 남아 있어요.
 */
type Vals = Record<string, string>
let draft: { pick?: string; vals: Vals; ok: boolean } = { vals: {}, ok: false }
export const hasDraft = () => Object.values(draft.vals).some(Boolean)
/** 처리방침을 보고 돌아오면 쓰던 양식을 바로 다시 보여 줘요. */
let away = false
export const cameBack = () => { const v = away; away = false; return v }
export const clearDraft = () => { draft = { vals: {}, ok: false } }

const digits = (s: string) => s.replace(/\D/g, '').length
const NEED = {
  성함: (v: Vals) => v.성함?.trim() ? '' : '성함을 적어 주세요.',
  연락처: (v: Vals) => digits(v.연락처 ?? '') >= 9 ? '' : '전화번호를 끝까지 적어 주세요. 예: 010-1234-5678',
}

export function Inquiry({ classes, first, sending, onReady }: { classes: Klass[]; first?: string; sending: boolean; onReady: () => void }) {
  const forms = classes.filter(k => k.form)
  const [pick, setPick] = useState(draft.pick ?? (forms.some(k => k.slug === first) ? first! : forms[0]?.slug))
  const [vals, setVals] = useState<Vals>(draft.vals)
  const [ok, setOk] = useState(draft.ok)
  const [errs, setErrs] = useState<Vals>({})
  const [copied, setCopied] = useState(false)
  const el = useRef<HTMLFormElement>(null), out = useRef<HTMLTextAreaElement>(null)
  const form = forms.find(k => k.slug === pick)?.form
  if (!form) return null
  draft = { pick, vals, ok }

  const set = (n: string, v: string) => { setVals(o => ({ ...o, [n]: v })); setErrs(o => ({ ...o, [n]: '' })) }
  const text = ['[홈페이지] ' + form.title, ...['성함', '연락처', ...form.fields.map(f => f.name)].filter(n => vals[n]?.trim()).map(n => `${n}: ${vals[n].trim()}`)].join('\n')
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true) } catch { setCopied(false); out.current?.select() } }
  const done = !NEED.성함(vals) && !NEED.연락처(vals) && ok
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const bad: Vals = { 성함: NEED.성함(vals), 연락처: NEED.연락처(vals), 동의: ok ? '' : '개인정보 안내를 읽고 동의를 켜 주세요.' }
    setErrs(bad)
    const at = Object.keys(bad).find(n => bad[n])
    if (at) return el.current?.querySelector<HTMLElement>(`[name="${at}"]`)?.focus()
    copy(); onReady()
  }

  if (sending) return (
    <div className="iq">
      <h3 className="t">카톡으로 보내면 접수돼요</h3>
      <div className="box">
        <p role="status">{copied ? '문의 내용을 복사했어요. 채팅창에 붙여넣고 보내 주세요.' : isWide() ? '아래 내용을 골라 복사한 뒤, 채팅창에 붙여넣고 보내 주세요.' : '아래 내용을 길게 눌러 복사한 뒤, 채팅창에 붙여넣고 보내 주세요.'}</p>
        <textarea ref={out} readOnly value={text} rows={6} aria-label="문의 내용" />
      </div>
      <a className="yes" href={SITE.kakao} target="_blank" rel="noopener">카톡 열기</a>
      <button type="button" className="ln" onClick={copy}>다시 복사하기</button>
    </div>
  )

  const err = (n: string) => errs[n] ? <p className="er" id={'e-' + n} role="alert">{Icon.warn}<span>{errs[n]}</span></p> : null
  const input = (n: string, id: string, label: string, more: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="fd" key={id}>
      <label htmlFor={id}>{label}</label>
      <div className="in">
        <input id={id} name={n} value={vals[n] ?? ''} onChange={e => set(n, e.target.value)} aria-invalid={!!errs[n]} aria-describedby={errs[n] ? 'e-' + n : undefined} {...more} />
        {vals[n] && <button type="button" className="clr" aria-label={n + ' 지우기'} onClick={() => { set(n, ''); document.getElementById(id)?.focus() }}>{Icon.clear}</button>}
      </div>
      {err(n)}
    </div>
  )
  return (
    <form className="iq" ref={el} onSubmit={submit} noValidate>
      <div className="seg" role="group" aria-label="문의할 수업">
        {forms.map(k => <button type="button" key={k.slug} aria-pressed={k.slug === pick} onClick={() => { setPick(k.slug); setErrs({}) }}>{k.short}</button>)}
      </div>
      <h3 className="t">{form.title}</h3>
      <div className="list fs">
        {input('성함', 'iq-name', '성함 (필수)', { autoComplete: 'name', placeholder: '홍길동', enterKeyHint: 'next', required: true })}
        {input('연락처', 'iq-tel', '연락처 (필수)', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: '010-1234-5678', enterKeyHint: 'next', required: true, onBlur: () => { if (vals.연락처) setErrs(o => ({ ...o, 연락처: NEED.연락처(vals) })) } })}
        {form.fields.map((f, i) => f.options ? (
          <div className="fd" key={pick + f.name}>
            <label htmlFor={'iq-' + i}>{f.name}</label>
            <div className="in">
              <select id={'iq-' + i} name={f.name} className={vals[f.name] ? '' : 'un'} value={f.options.includes(vals[f.name]) ? vals[f.name] : ''} onChange={e => set(f.name, e.target.value)}>
                <option value="">고르지 않음</option>{f.options.map(o => <option key={o}>{o}</option>)}
              </select>{Icon.updown}
            </div>
          </div>
        ) : input(f.name, 'iq-' + i, f.name, { enterKeyHint: 'done', placeholder: '하고 싶은 말을 적어 주세요' }))}
      </div>
      <div className="list" style={{ marginTop: 16 }}>
        <label className="li ck"><span><b>개인정보 수집과 이용에 동의 (필수)</b></span><input type="checkbox" role="switch" name="동의" checked={ok} onChange={e => { setOk(e.target.checked); setErrs(o => ({ ...o, 동의: '' })) }} aria-describedby={errs.동의 ? 'e-동의' : 'iq-why'} /></label>
      </div>
      <div className="gf">{err('동의')}<p id="iq-why">상담 연락에만 써요. 이 홈페이지에는 저장하지 않아요.{form.minor && ' 만 14세 미만 학생은 보호자가 작성해 주세요.'}</p><A className="pl" href="/privacy" onClick={() => { away = true }}>개인정보처리방침 보기</A></div>
      <details className="pv"><summary>수집과 이용 안내 보기</summary>
        <p>수집 항목: 성함, 연락처, {form.fields.map(f => f.name + '(선택)').join(', ')}<br />이용 목적: 상담과 수업 안내<br />보유 기간: 문의일부터 3개월, 이후 삭제<br />동의하지 않으실 수 있어요. 이때는 양식 대신 카톡으로 바로 문의하실 수 있어요.</p>
      </details>
      <button className="yes" type="submit" aria-disabled={!done}>문의 내용 만들기</button>
    </form>
  )
}
