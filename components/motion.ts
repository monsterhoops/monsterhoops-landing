'use client'
/** 카드가 글로 펼쳐지고 다시 접히는 움직임. */

import { isWide } from './wide'

/** 튕기지 않는 스프링. soon.work에서 잰 빠르기(약 0.35초)에 맞췄어요. */
const curve = (() => {
  const o: string[] = []
  for (let i = 0; i <= 32; i++) { const x = (i / 32) * 12; o.push((1 - (1 + x) * Math.exp(-x)).toFixed(4)) }
  o[32] = '1'
  return `linear(${o.join(',')})`
})()
export const spring = () =>
  typeof CSS !== 'undefined' && CSS.supports?.('transition-timing-function', 'linear(0,1)') ? curve : 'cubic-bezier(.22,.8,.2,1)'
export const OPEN = 440
export const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function animate(el: Element, frames: Keyframe[], duration: number, easing = spring()): Promise<unknown> {
  if (typeof el.animate !== 'function') return Promise.resolve()
  return el.animate(frames, { duration, easing, fill: 'both' }).finished.then(a => a.cancel(), () => {})
}

/** 방금 누른 카드. 여기서부터 글이 펼쳐져요. */
let source: HTMLElement | null = null
export const setSource = (el: HTMLElement | null) => { source = el }
let ready = false
/** 브라우저가 옆으로 밀어서 뒤로 가는 화면을 이미 보여 줬으면, 우리 움직임은 겹쳐 하지 않아요. */
let swiped = 0
export const setReady = () => {
  if (!ready) addEventListener('popstate', e => { if ((e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition) swiped = performance.now() }, true)
  ready = true
}
const skip = () => swiped > 0 && performance.now() - swiped < 700

function rect(el: HTMLElement, screen: HTMLElement) {
  const a = el.getBoundingClientRect(), b = screen.getBoundingClientRect()
  const k = b.width / screen.offsetWidth || 1
  return { left: (a.left - b.left) / k, top: (a.top - b.top) / k, width: a.width / k, height: a.height / k }
}
const px = (r: ReturnType<typeof rect>, radius: number): Keyframe => ({
  left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: radius + 'px',
})
const full = (s: HTMLElement) => px({ left: 0, top: 0, width: s.offsetWidth, height: s.offsetHeight }, 0)
const inView = (el: HTMLElement, s: HTMLElement) => { const r = rect(el, s); return r.top + r.height > 40 && r.top < s.offsetHeight - 40 }
const cardOf = (s: HTMLElement, href: string) => s.querySelector<HTMLElement>(`.scr .card[data-href="${href}"]`)

/** 글에서 글로 넘어간 순서와 읽던 자리. 뒤로 가면 읽던 곳이 나와요. */
let stack: string[] = [], back = false
const tops: Record<string, number> = {}
/** 글을 연 링크. 닫으면 키보드 자리가 여기로 돌아와요. */
const opener: Record<string, HTMLElement> = {}

export async function openLayer(el: HTMLElement, href: string) {
  back = stack[stack.length - 2] === href
  const next = !back && stack.length > 0 && stack[stack.length - 1] !== href
  if (back) { stack.pop(); el.scrollTop = tops[href] ?? 0 } else if (stack[stack.length - 1] !== href) stack.push(href)
  const from = source; source = null
  const screen = el.closest<HTMLElement>('.screen')
  if (!ready || !screen) return
  const at = document.activeElement
  if (!back && at instanceof HTMLElement && at.closest('.scr')) opener[href] = at
  el.focus({ preventScroll: true })
  if (skip()) return
  if (calm()) return void animate(el, [{ opacity: 0 }, { opacity: 1 }], 200, 'ease')
  if (back) return
  /* 넓은 화면은 크게 움직이면 어지러워서, 누른 자리에서 살짝 커지며 나타나요 */
  if (isWide()) {
    if (from) { const r = rect(from, screen); el.style.transformOrigin = `${r.left + r.width / 2}px ${r.top + r.height / 2}px` }
    return void animate(el, [{ opacity: 0, transform: 'scale(.965)' }, { opacity: 1, transform: 'none' }], 300)
  }
  if (next || !(from?.isConnected && from.dataset.href === href)) {
    return void animate(el, [{ transform: 'translateX(100%)' }, { transform: 'none' }], OPEN)
  }
  const r = rect(from, screen)
  from.style.visibility = 'hidden'
  el.style.setProperty('--w', screen.offsetWidth + 'px')
  el.classList.add('moving')
  const body = el.querySelector('.body')
  if (body) animate(body, [{ opacity: 0 }, { opacity: 1 }], 260, 'ease-out')
  await animate(el, [px(r, 24), full(screen)], OPEN)
  el.classList.remove('moving')
}

/** 리액트가 글을 지우기 직전에 불러요. 그림자(ghost)를 남겨 접히는 움직임을 보여 줘요. */
export function closeLayer(el: HTMLElement, href: string) {
  const screen = el.closest<HTMLElement>('.screen')
  tops[href] = el.scrollTop
  queueMicrotask(() => { if (!document.querySelector('.art:not(.ghost)')) stack = [] })
  if (!ready || !screen) return
  if (skip()) { const c = cardOf(screen, href); if (c) c.style.visibility = ''; return }
  const top = el.scrollTop
  const ghost = el.cloneNode(true) as HTMLElement
  ghost.classList.add('ghost'); ghost.classList.remove('moving')
  ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true
  queueMicrotask(async () => {
    (screen.querySelector('.under') ?? screen).append(ghost)
    const card = cardOf(screen, href), link = opener[href]?.isConnected ? opener[href] : card
    const done = () => { ghost.remove(); if (card && !screen.querySelector(`.art:not(.ghost)[data-href="${href}"]`)) card.style.visibility = '' }
    if (screen.querySelector('.art:not(.ghost)')) {       // 글에서 다른 글로 넘어갈 때
      ghost.scrollTop = top
      if (isWide()) return void setTimeout(done, back ? 0 : 300)
      if (!back) return void setTimeout(done, OPEN)
      ghost.style.zIndex = '5'
      await animate(ghost, calm() ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none' }, { transform: 'translateX(100%)' }], calm() ? 180 : 320)
      return done()
    }
    if (calm() || isWide()) {
      ghost.scrollTop = top
      link?.focus?.({ preventScroll: true })
      await animate(ghost, [{ opacity: 1 }, { opacity: 0 }], 180, 'ease'); return done()
    }
    if (card && card.style.visibility === 'hidden' && inView(card, screen)) {
      ghost.scrollTop = 0
      ghost.style.setProperty('--w', screen.offsetWidth + 'px')
      ghost.classList.add('moving')
      const body = ghost.querySelector('.body')
      if (body) animate(body, [{ opacity: 1 }, { opacity: 0 }], 220, 'ease-out')
      await animate(ghost, [full(screen), px(rect(card, screen), 24)], 400)
    } else {
      ghost.scrollTop = top
      await animate(ghost, [{ transform: 'none' }, { transform: 'translateX(100%)' }], 320)
    }
    done()
    link?.focus?.({ preventScroll: true })
  })
}
