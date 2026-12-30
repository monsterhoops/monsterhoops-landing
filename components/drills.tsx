'use client'
/** 글과 트레이닝 화면에 들어가는 움직이는 훈련 그림 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { img } from './paths'

/** 화면에 보일 때만 움직이고, 멈춤 버튼으로 세울 수 있어요. */
function useLoop(draw: (t: number) => void) {
  const box = useRef<HTMLDivElement>(null)
  const [play, setPlay] = useState(true)
  const t = useRef(0)
  const fn = useRef(draw)
  useEffect(() => { fn.current = draw; fn.current(t.current) }, [draw])
  useEffect(() => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) setPlay(false) }, [])
  useEffect(() => {
    const el = box.current
    if (!el || !play || typeof IntersectionObserver === 'undefined') return
    let id = 0, last = 0
    const step = (now: number) => {
      if (last) t.current += Math.min(50, now - last) / 1000
      last = now; fn.current(t.current); id = requestAnimationFrame(step)
    }
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(id); last = 0
      if (e.isIntersecting) id = requestAnimationFrame(step)
    })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(id) }
  }, [play])
  return { box, play, toggle: () => setPlay(p => !p), reset: () => { t.current = 0 } }
}

const Pause = ({ play, toggle }: { play: boolean; toggle: () => void }) => (
  <button type="button" className="pp" onClick={toggle} aria-label={play ? '움직임 멈추기' : '움직임 보기'}>
    <svg viewBox="0 0 18 18" fill="currentColor" aria-hidden>
      {play ? <path d="M4.5 3H7.500V15H4.500ZM10.5 3H13.500V15H10.500Z" /> : <path d="M5 2.500V15.500L15 9Z" />}
    </svg>
  </button>
)
const Ball = ({ r = 13, ...p }: { r?: number } & React.SVGProps<SVGGElement>) => (
  <g {...p}><circle r={r} fill="#d8561c" /><path d={`M${-r} 0H${r}M0 ${-r}V${r}M${-r * .72} ${-r * .7}Q0 0 ${-r * .72} ${r * .7}M${r * .72} ${-r * .7}Q0 0 ${r * .72} ${r * .7}`} fill="none" stroke="#1b0d05" strokeWidth={r * .11} /></g>
)

/* 1. 크로스오버: 튀기는 높이에 따라 공이 지나는 길이 달라져요 */
const LX = 112, RX = 250, MX = 181, FLOOR = 222
export function Crossover({ still }: { still?: boolean }) {
  const [low, setLow] = useState(true)
  const ball = useRef<SVGGElement>(null), trail = useRef<(SVGGElement | null)[]>([])
  const l = useRef<SVGGElement>(null), r = useRef<SVGGElement>(null)
  const h = low ? 172 : 78
  const at = useCallback((s: number) => {
    const len = 2 * Math.hypot(MX - LX, FLOOR - h), move = len / 330, hold = .16, c = move + hold
    const n = Math.floor(s / c), u = Math.min(1, (s - n * c) / move), right = n % 2 === 0
    const x = right ? LX + (RX - LX) * u : RX - (RX - LX) * u
    const y = u < .5 ? h + (FLOOR - h) * u * 2 : FLOOR - (FLOOR - h) * (u - .5) * 2
    return [x, y] as const
  }, [h])
  const loop = useLoop(useCallback(t => {
    const [x, y] = at(t + 100)
    ball.current?.setAttribute('transform', `translate(${x} ${y - 13}) rotate(${x * 2})`)
    trail.current.forEach((g, i) => { const [a, b] = at(t + 100 - (i + 1) * .045); g?.setAttribute('transform', `translate(${a} ${b - 13})`) })
    l.current?.setAttribute('transform', `translate(${LX} ${h - 24})`); r.current?.setAttribute('transform', `translate(${RX} ${h - 24})`)
  }, [at, h]))
  return (
    <div className="drill" ref={loop.box}><div className="stagebox">
      <svg viewBox="0 0 362 272" data-dark role="img" aria-label="공이 왼손에서 바닥을 지나 오른손으로 넘어가는 크로스오버 그림">
        <rect width="362" height="272" style={{ fill: 'var(--stg)' }} /><rect y={FLOOR} width="362" height="50" style={{ fill: 'var(--stg2)' }} />
        <path d={`M20 142H342`} stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="5 6" />
        <text x="20" y="134" fill="#fff" fillOpacity=".7" fontSize="13">무릎</text>
        <path className="way" d={`M${LX} ${h - 13}L${MX} ${FLOOR - 13}L${RX} ${h - 13}`} fill="none" stroke="#ffd600" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {[0, 1, 2, 3].map(i => <g key={i} ref={e => { trail.current[i] = e }} opacity={.34 - i * .08} transform={`translate(${LX} ${h - 13})`}><circle r={12 - i} fill="#d8561c" /></g>)}
        <Ball ref={ball} transform={`translate(${LX} ${h - 13})`} />
        <g className="hand" ref={l} transform={`translate(${LX} ${h - 24})`}><rect x="-19" y="-11" width="38" height="12" rx="6" fill="#fff" /></g>
        <g className="hand" ref={r} transform={`translate(${RX} ${h - 24})`}><rect x="-19" y="-11" width="38" height="12" rx="6" fill="#fff" /></g>
      </svg>
      {!still && <button type="button" className="sw" onClick={() => setLow(!low)}>{low ? '높게 튀기기' : '낮게 튀기기'}</button>}
      <Pause {...loop} /></div>
      {!still && <p className="cp" aria-live="polite">{low ? '낮게 튀기면 공이 지나는 길이 짧아요.' : '높게 튀기면 길이 길어져서 늦게 도착해요.'}</p>}
    </div>
  )
}

/* 2. 슛 거리: 다섯 번 들어가면 한 걸음 뒤로 */
const SPOT = [232, 178, 120], RIM = [302, 104] as const, SHOT = .95, WAIT = .25, STEP = .9
export function Distance({ still }: { still?: boolean }) {
  const ball = useRef<SVGGElement>(null), man = useRef<SVGGElement>(null), net = useRef<SVGPathElement>(null)
  const [made, setMade] = useState(0)
  const last = useRef(0)
  const loop = useLoop(useCallback(t => {
    const one = SHOT + WAIT, set = 5 * one + STEP, s = t % (set * 3), k = Math.floor(s / set), u = s - k * set
    const n = Math.min(5, Math.floor(u / one)), v = u - n * one
    const next = SPOT[(k + 1) % 3], x0 = SPOT[k]
    const walk = n === 5 ? Math.min(1, v / STEP) : 0, ease = walk * walk * (3 - 2 * walk), x = x0 + (next - x0) * ease
    const p = n < 5 ? Math.min(1, v / SHOT) : 0
    let bx = x + 9, by = 138, m = n
    if (p > 0 && p < .8) {
      const q = p / .8, peak = 78 + (RIM[0] - x0) * .16
      bx = x + 9 + (RIM[0] - x - 9) * q; by = 138 + (RIM[1] - 138) * q - 4 * peak * q * (1 - q) * .8
    } else if (p >= .8) { bx = RIM[0]; by = RIM[1] + ((p - .8) / .2) * 34; m = n + 1 }
    man.current?.setAttribute('transform', `translate(${x} 0)`)
    ball.current?.setAttribute('transform', `translate(${bx} ${by}) rotate(${-t * 300 % 360})`)
    ball.current?.setAttribute('opacity', n === 5 ? '0' : '1')
    net.current?.setAttribute('transform', `translate(0 ${p >= .8 ? Math.sin(((p - .8) / .2) * Math.PI) * 4 : 0})`)
    if (m !== last.current) { last.current = m; setMade(m) }
  }, []))
  return (
    <div className="drill" ref={loop.box}><div className="stagebox">
      <svg viewBox="0 0 362 272" role="img" aria-label="골대 앞에서 다섯 번 넣고 한 걸음 물러나는 슛 연습 그림">
        <rect width="362" height="272" fill="#ffd600" /><rect y="222" width="362" height="50" fill="#e6bf00" />
        <path d="M334 222V52" stroke="#111" strokeWidth="7" /><rect x="318" y="44" width="7" height="66" rx="2" fill="#fff" stroke="#111" strokeWidth="2" />
        {SPOT.map(x => <ellipse key={x} cx={x} cy="230" rx="17" ry="4.5" fill="none" stroke="#111" strokeWidth="2" strokeDasharray="4 4" opacity=".55" />)}
        <g ref={man} transform={`translate(${SPOT[0]} 0)`}><path d="M-12 230Q-9 184 -6 172H6Q9 184 12 230Z" fill="#111" /><circle cy="160" r="12.5" fill="#111" /><path d="M2 178L11 150" stroke="#111" strokeWidth="6" strokeLinecap="round" /></g>
        <path ref={net} d="M287 105L292 132H312L317 105M291 118H313M297 105L300 132M307 105L304 132" fill="none" stroke="#fff" strokeWidth="2" />
        <Ball r={11} ref={ball} transform="translate(241 138)" />
        <path d="M285 104H319" stroke="#d8361c" strokeWidth="5" strokeLinecap="round" />
        {[0, 1, 2, 3, 4].map(i => <circle key={i} cx={28 + i * 22} cy="32" r="7.5" fill={i < made ? '#111' : 'none'} stroke="#111" strokeWidth="2" />)}
      </svg>
      <Pause {...loop} /></div>
      {!still && <p className="cp">다섯 번 들어가면 한 걸음 뒤로 가요.</p>}
    </div>
  )
}

/* 3. 스페이싱: 단위는 10cm, 골대는 위쪽 가운데 */
const WIDE = [[130, 61], [75, 88], [20, 61], [5, 14], [145, 14]], TIGHT = [[130, 61], [113, 76], [109, 46], [92, 30], [136, 36]]
const gap = (a: number[][]) => { let m = 1e9; a.forEach((p, i) => a.forEach((q, j) => { if (j > i) m = Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1])) })); return (m / 10).toFixed(1) }
export function Spacing({ still }: { still?: boolean }) {
  const [wide, setWide] = useState(false)
  const [auto, setAuto] = useState(!!still)
  useEffect(() => { if (still && matchMedia('(prefers-reduced-motion: reduce)').matches) setAuto(false) }, [still])
  useEffect(() => { if (!auto) return; const id = setInterval(() => setWide(w => !w), 2400); return () => clearInterval(id) }, [auto])
  const pos = wide ? WIDE : TIGHT
  return (
    <div className="drill court"><div className="stagebox">
      <img src={img('top.jpg')} alt="" width={840} height={581} loading="lazy" />
      <svg viewBox="-6 -6 162 112" role="img" aria-label="위에서 본 코트. 노란색이 핸들러, 흰색이 공 없는 네 명">
        <path d="M127 65L72 19.500L78 12.500L133 57Z" fill="#ffd600" opacity=".85" />
        {pos.map((p, i) => (
          <g key={i} className="pl" style={{ transform: `translate(${p[0]}px,${p[1]}px)` }}>
            <circle cy="1.2" r="5.2" opacity=".35" />
            <circle r="5" fill={i ? '#fff' : '#ffd600'} stroke="#000" strokeWidth=".8" />
            {!i && <circle cx="6.5" cy="-5.5" r="3" fill="#d8561c" stroke="#000" strokeWidth=".7" />}
          </g>
        ))}
      </svg>
      {still ? <Pause play={auto} toggle={() => setAuto(a => !a)} /> : <button type="button" className="sw" onClick={() => setWide(!wide)}>{wide ? '다시 모으기' : '넓게 벌리기'}</button>}</div>
      {!still && <p className="cp" aria-live="polite">{wide ? `가까운 두 명 사이 ${gap(WIDE)}m. 골대까지 길이 비었어요.` : `가까운 두 명 사이 ${gap(TIGHT)}m. 동료 두 명이 길 위에 있어요.`}</p>}
    </div>
  )
}

export const DRILLS: Record<string, React.ComponentType<{ still?: boolean }>> = { crossover: Crossover, distance: Distance, spacing: Spacing }
export function Drill({ name, still }: { name: string; still?: boolean }) { const D = DRILLS[name]; return D ? <D still={still} /> : null }
