'use client'
import { useLayoutEffect, useRef } from 'react'
import { closeLayer, openLayer } from './motion'

/** 목록 위로 펼쳐지는 글 한 장 */
export function Layer({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    openLayer(el, href)
    return () => closeLayer(el, href)
  }, [href])
  return <main className="art" data-href={href} ref={ref} tabIndex={-1} aria-label={label}>{children}</main>
}
