// 새 비밀번호 링크 만들기: node lib/admin/link.mjs https://주소 [시간=72] → setup.ts의 지문을 바꾸고 링크를 보여 줘요. 바꾼 뒤 올려야 링크가 돼요
import { createHash, randomBytes } from 'node:crypto'
import fs from 'node:fs'
const t = randomBytes(32).toString('base64url'), f = new URL('./setup.ts', import.meta.url), h = +(process.argv[3] || 72)
const hash = createHash('sha256').update(t).digest('hex')
fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/const setup: Setup = .*/, `const setup: Setup = { hash: '${hash}', until: ${Date.now() + h * 3600e3} }`))
console.log(`${process.argv[2] || ''}/admin#setup=${t}`)
