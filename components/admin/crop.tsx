'use client'
import { useEffect, useRef, useState } from 'react'
import { crop, RATIO, type Box } from './photo'
import { Err, Sheet, Spin } from './ui'

/** 표지 사진 자리 맞추기. 끌어서 옮기고, 막대나 두 손가락으로 키워요. 화살표 키로도 돼요. */
export function Crop({ img, close, done }: { img: HTMLImageElement; close: () => void; done: (r: { blob: Blob; color: string }) => Promise<void> }) {
  const W = img.naturalWidth, H = img.naturalHeight, base = Math.min(W, H * RATIO)
  const [z, setZ] = useState(1), [c, setC] = useState({ x: W / 2, y: H * .45 }), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const box = useRef<HTMLDivElement>(null), pts = useRef(new Map<number, { x: number; y: number }>())
  const w = base / z, h = w / RATIO, clamp = (p: { x: number; y: number }, w: number) => ({ x: Math.min(W - w / 2, Math.max(w / 2, p.x)), y: Math.min(H - w / RATIO / 2, Math.max(w / RATIO / 2, p.y)) })
  const at = clamp(c, w), b: Box = { x: at.x - w / 2, y: at.y - h / 2, w, h }
  const max = Math.max(1, Math.min(4, base / 500))
  const zoom = (n: number) => setZ(Math.min(max, Math.max(1, n)))
  useEffect(() => { const e = box.current!, on = (ev: WheelEvent) => { ev.preventDefault(); setZ(z => Math.min(max, Math.max(1, z * Math.exp(-ev.deltaY / 400)))) }; e.addEventListener('wheel', on, { passive: false }); return () => e.removeEventListener('wheel', on) }, [max])
  const move = (e: React.PointerEvent) => {
    const P = pts.current, o = P.get(e.pointerId); if (!o) return
    const n = { x: e.clientX, y: e.clientY }, k = w / box.current!.clientWidth
    if (P.size === 2) {
      const q = [...P].find(([i]) => i !== e.pointerId)![1], d = (a: typeof n) => Math.hypot(a.x - q.x, a.y - q.y)
      zoom(z * d(n) / Math.max(1, d(o)))
    } else setC(clamp({ x: at.x - (n.x - o.x) * k, y: at.y - (n.y - o.y) * k }, w))
    P.set(e.pointerId, n)
  }
  const up = (e: React.PointerEvent) => { pts.current.delete(e.pointerId) }
  const key = (e: React.KeyboardEvent) => { const s = w / 25, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (m) { e.preventDefault(); setC(clamp({ x: at.x + m[0], y: at.y + m[1] }, w)) } }
  const go = async () => { setBusy(true); setErr(''); try { await done(await crop(img, b)) } catch (e) { setErr((e as Error).message); setBusy(false) } }
  return (
    <Sheet title="사진 자리 맞추기" close={close} full done={<button type="button" className="ad-go" disabled={busy} onClick={go}>{busy ? <><Spin /><span className="vh">저장 중</span></> : '완료'}</button>}>
      <Err>{err}</Err>
      <div className="ad-crop" ref={box} tabIndex={0} role="group" aria-label="표지 사진. 끌거나 화살표 키로 옮겨요" onKeyDown={key} style={{ aspectRatio: '5/6' }}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }) }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <img src={img.src} alt="" draggable={false} style={{ width: `${W / w * 100}%`, left: `${-b.x / w * 100}%`, top: `${-b.y / h * 100}%` }} />
        <i aria-hidden>글자가 놓이는 자리</i>
      </div>
      {max > 1.05 && <label className="ad-zoom"><span>크기</span><input type="range" min={1} max={max} step={.01} value={z} onChange={e => zoom(+e.target.value)} /></label>}
      <p className="gf">{base < 800 ? '작은 사진이라 PC에서 조금 흐릿할 수 있어요. ' : ''}학생 얼굴이 보이는 사진은 보호자 동의를 먼저 받아 주세요.</p>
    </Sheet>
  )
}
