import type { NextConfig } from 'next'

/** 예전 주소. 되돌릴 수 있게 처음에는 임시 이동(307)으로 두고, 자리 잡으면 permanent: true로 바꿔요. */
const old: Record<string, string> = {
  '/index.html': '/', '/youth.html': '/classes/youth', '/amateur.html': '/classes/amateur',
  '/elite-pro.html': '/classes/elite-pro', '/elite-prep.html': '/classes/elite-prep', '/magazine': '/',
}
const config: NextConfig = {
  poweredByHeader: false,
  redirects: async () => Object.entries(old).map(([source, destination]) => ({ source, destination, permanent: false })),
  /** 그대로 두는 옛 페이지. 파일은 public 폴더에 있어요. */
  rewrites: async () => [
    { source: '/academy', destination: '/academy/index.html' },
    { source: '/openday', destination: '/openday.html' },
    { source: '/openclaw', destination: '/openclaw/index.html' },
    { source: '/openclaw/privacy', destination: '/openclaw/privacy/index.html' },
  ],
}
export default config
