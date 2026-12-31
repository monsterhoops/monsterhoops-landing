import type { NextConfig } from 'next'

/** 예전 주소. 되돌릴 수 있게 처음에는 임시 이동(307)으로 두고, 자리 잡으면 permanent: true로 바꿔요. */
const old: Record<string, string> = {
  '/index.html': '/', '/youth.html': '/classes/youth', '/amateur.html': '/classes/amateur',
  '/elite-pro.html': '/classes/elite-pro', '/elite-prep.html': '/classes/elite-prep', '/magazine': '/',
}
/** 글을 올리면 서버가 그 자리에서 페이지와 카톡 그림을 다시 만들어요. 그때 읽는 파일을 함께 보내요. */
const need = ['./content/**/*', './public/img/*', './public/icons/icon-192.png', './assets/*']
const config: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: { '/*': need },
  headers: async () => [{
    source: '/admin', headers: [
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'same-origin' }, { key: 'X-Content-Type-Options', value: 'nosniff' },
    ],
  }],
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
