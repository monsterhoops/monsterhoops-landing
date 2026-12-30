'use client'
import { useSyncExternalStore } from 'react'

/** 넓은 화면. 기기 종류가 아니라 창 크기로만 정해요(layout.md). globals.css의 조건과 같아야 해요. */
export const WIDE = '(min-width:760px) and (min-height:500px)'
export const isWide = () => typeof matchMedia !== 'undefined' && matchMedia(WIDE).matches
const sub = (f: () => void) => { const m = matchMedia(WIDE); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }
export const useWide = () => useSyncExternalStore(sub, isWide, () => false)
