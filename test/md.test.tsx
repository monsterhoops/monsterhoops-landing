/** 편집 화면을 거쳐도 글이 그대로인지, 굵게가 홈페이지에서 정말 굵게 나오는지 확인해요. */
import fs from 'node:fs'
// @ts-expect-error 형식 파일이 없어요
import { JSDOM } from 'jsdom'
import matter from 'gray-matter'
import Markdown from 'react-markdown'
import { renderToStaticMarkup } from 'react-dom/server'
import { toHtml, toMd } from '../components/admin/md'
const doc = new JSDOM('').window.document
let bad = 0, n = 0
const eq = (name: string, a: string, b: string) => { n++; if (a !== b) { bad++; console.log('✗', name, '\n  나온 것:', JSON.stringify(a), '\n  바란 것:', JSON.stringify(b)) } }
const dom = (h: string) => { const d = doc.createElement('div'); d.innerHTML = h; return d }
for (const f of fs.readdirSync('content/magazine')) { const b = matter(fs.readFileSync('content/magazine/' + f, 'utf8')).content.trim(); eq(f, toMd(dom(toHtml(b))), b) }
/* 화면의 모양과 홈페이지의 모양이 같은지 */
const shape = (d: Element) => [...d.querySelectorAll('p,li,blockquote')].filter(e => !e.querySelector('p,li')).map(e => {
  let o = ''; const w = (x: Node, b: boolean, a: string) => { for (const c of x.childNodes) c.nodeType === 3 ? o += [...c.nodeValue!.replace(/\s/g, '')].map(z => z + (b ? '\u0001' : '') + (a && '@')).join('') : (c as Element).tagName === 'BR' ? o += '/' : w(c, b || /^(B|STRONG)$/.test((c as Element).tagName), a || ((c as Element).tagName === 'A' ? '1' : '')) }
  w(e, false, ''); return o }).filter(Boolean).join('|')
const loose = (s: string) => s.replace(/([\p{P}\p{S}])\u0001/gu, '$1')
const through = (name: string, html: string) => { const a = dom(html), md = toMd(a), r = dom(renderToStaticMarkup(<Markdown>{md}</Markdown>)); eq(name + ' → 홈페이지', loose(shape(r)), loose(shape(a))); eq(name + ' → 다시 열기', toMd(dom(toHtml(md))), md) }
through('문장부호 뒤 굵게', '<p><b>공을 튀겨요.</b>그리고 뛰어요</p>')
through('따옴표 굵게', '<p>그건<b>"리듬"</b>이에요</p>')
through('빈칸 굵게', '<p><b> 앞뒤 빈칸 </b>다음</p>')
through('특수 기호', '<p>5*5=25_a_ [1] &lt;b&gt; # &amp;amp; {{spacing}} `x` ~~1~~</p><p># 제목 아님</p><p>- 목록 아님</p><p>1. 번호 아님</p><p>1) 번호 아님</p><p>&gt; 인용 아님</p><p>+ 1</p><p>---</p><p>===</p><p>10.5초</p>')
through('줄바꿈', '<p>첫 줄<br>둘째 줄</p><blockquote>한 걸음<br>더 넓게</blockquote><ul><li>하나<br>둘</li><li>셋</li></ul>')
through('링크', '<p>여기 <a href="https://monsterhoops.kr/classes">수업 <b>안내</b></a>를 봐요 <a href="javascript:alert(1)">나쁜 링크</a></p>'.replace(' <a href="javascript:alert(1)">나쁜 링크</a>', ''))
through('굵은 링크', '<p><b><a href="https://a.kr/x">전부 굵게</a>예요</b></p>')
through('목록', '<ol><li>하나</li><li><b>둘</b> 셋</li></ol><p>끝</p>')
eq('div로 나뉜 문단', toMd(dom('<div>하나</div><div><b>둘</b></div><p><br></p>셋')), '하나\n\n**둘**\n\n셋')
eq('나쁜 링크는 글자만', toMd(dom('<p><a href="javascript:alert(1)">x</a></p>')), 'x')
eq('사진 설명', toMd(dom(toHtml('![코트 [1]\\] 옆](p-1.jpg)'.replace('[1]\\]', '\\[1\\]')))), '![코트 \\[1\\] 옆](p-1.jpg)')
eq('빈 글', toMd(dom(toHtml(''))), '')
/* 아무렇게나 섞은 글 3천 개 */
const bits = ['공', '을 ', '튀겨요', '. ', '.', '"', '(', ')', '*', '_', ' ', '5', '-', '해요!', '…', '·', '😈', '[', ']', '\\', '&', '1. ', '#']
let seed = 7; const rnd = (k: number) => (seed = (seed * 48271) % 2147483647) % k
for (let i = 0; i < 3000 && bad < 8; i++) {
  const p = doc.createElement('p'); for (let j = 0, k = 1 + rnd(6); j < k; j++) { let t = ''; for (let q = 0, z = 1 + rnd(4); q < z; q++) t += bits[rnd(bits.length)]; const e = rnd(3) === 0 ? doc.createElement('b') : doc.createElement('span'); e.textContent = t; p.append(e) }
  if (p.textContent!.trim()) through('섞은 글 ' + i + ' ' + p.innerHTML, p.outerHTML)
}
console.log(bad ? `실패 ${bad} / ${n}` : `모두 통과 ${n}`); process.exit(bad ? 1 : 0)
