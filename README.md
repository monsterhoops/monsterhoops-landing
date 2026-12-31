# monsterhoops.kr 새 홈페이지

Next.js(App Router)로 만들어요. 모든 페이지를 미리 만들어 두어서 검색과 카톡 미리보기가 글마다 읽혀요.

- `npm install`, `npm run dev`: 개발 화면
- `npm run build`: 실제 사이트와 같은 빌드

## 글 올리기
`/admin`에서 로그인하고 써요. 글과 사진은 저장소가 아니라 Vercel 비공개 저장 공간(monsterhoops-website-blob, 서울)에 있어요. 실제 사이트는 `web/`, 시험 주소는 `try/` 아래를 써요.
- `content/magazine/이름.md`는 처음 한 번 저장 공간으로 옮겨져요. 그 뒤에 새로 넣은 파일은 관리자 화면에 "작성 중"으로 들어오고, 이미 옮긴 파일은 고쳐도 사이트가 바뀌지 않아요.
- 본문 한 줄에 `{{spacing}}`, `{{crossover}}`, `{{distance}}`를 쓰면 움직이는 그림이 들어가요.
- 저장 공간은 배포하기 전에 연결돼 있어야 해요. 연결 없이 빌드한 페이지는 글이 바뀌어도 새로 만들어지지 않아요.
- 비밀번호를 정하는 새 링크: `node lib/admin/link.mjs https://monsterhoops.kr` 뒤에 올리기. 저장소에는 링크의 지문만 남아요.
- 시험: `sh test/build.sh` 뒤 `sh test/run.sh server`, `sh test/run.sh md`

## 시간표와 회비
`content/classes/*.md` 맨 위의 tables를 고쳐요. 주소, 카톡, 인스타그램은 `lib/site.ts`에 있어요.

## 사업자 정보와 개인정보처리방침
사업자 정보는 `lib/site.ts`의 BIZ, 처리방침 글은 `content/privacy.md`에서 고쳐요. `{{전화}}`처럼 적은 곳은 사업자 정보로 채워져요.

## 주소
- 새 주소: `/`, `/classes`, `/training`, `/magazine/글`, `/classes/youth|amateur|elite-pro|elite-prep`, `/privacy`
- 옛 주소: `youth.html` 같은 네 개와 `index.html`은 새 주소로 넘어가요(임시 이동 307).
- 그대로 두는 페이지: `/academy`, `/openday.html`, `/openclaw` (public 폴더)
- 전 홈페이지 파일은 `old-site`에 있고, 웹에는 나오지 않아요.

## 디자인
글자 크기와 라이트 색은 애플 디자인 지침을, 다크 색은 몬스터훕스 앱을 기준으로 해요. 밝기는 기기 설정을 따르고, 노란색은 문의 버튼에만 써요. 글꼴은 Pretendard(SIL OFL 1.1)예요.

화면은 창 크기로만 나눠요. 폭 760px 이상, 높이 500px 이상이면 넓은 화면(PC, 아이패드), 그보다 작으면 휴대폰 화면이에요. 조건은 `components/wide.ts`와 `app/globals.css` 두 곳에 같게 적어요. 넓은 화면의 한 주 시간표와 회비는 `content/classes`에서 저절로 만들어져요(`lib/schedule.ts`).
