'use client'
/** 주소를 바꾸는 일은 이 파일만 해요. 미리보기(preview)는 같은 모양의 다른 파일을 써요. */
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'

export function A(props: React.ComponentProps<typeof Link>) {
  return <Link scroll={false} {...props} />
}


export function useNav() {
  const router = useRouter()
  const path = usePathname()
  return useMemo(
    () => ({ path, push: (p: string) => router.push(p, { scroll: false }), back: () => router.back() }),
    [path, router],
  )
}

const HASH = '#ask'
let mine = false
/** 문의 창. 뒤로 가기로 닫히고, 주소 끝에 #ask를 붙이면 바로 열려요. */
export function useAsk(path: string): [boolean, (on: boolean) => void] {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const read = () => { const on = location.hash === HASH; if (!on) mine = false; setOpen(on) }
    read()
    addEventListener('popstate', read)
    addEventListener('hashchange', read)
    return () => { removeEventListener('popstate', read); removeEventListener('hashchange', read) }
  }, [path])
  const set = useCallback((on: boolean) => {
    if (on === (location.hash === HASH)) return
    if (on) { mine = true; history.pushState(null, '', location.pathname + HASH); setOpen(true) }
    else if (mine) { mine = false; history.back() }
    else { history.replaceState(null, '', location.pathname); setOpen(false) }
  }, [])
  return [open, set]
}
export const shareUrl = (path: string) => location.origin + path
