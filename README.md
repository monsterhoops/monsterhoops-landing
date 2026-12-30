# monsterhoops.kr 새 홈페이지

Next.js(App Router)로 만들어요. 모든 페이지를 미리 만들어 두어서 검색과 카톡 미리보기가 글마다 읽혀요.

- `npm install`, `npm run dev`: 개발 화면
- `npm run build`: 실제 사이트와 같은 빌드

## 글 올리기
`content/magazine/이름.md` 파일 하나를 넣으면 돼요. 주소는 `/magazine/이름`이에요.
맨 위 칸: title(줄바꿈은 \n), kicker, summary, image(`public/img` 안의 파일), color(아래쪽 색), class(이어 줄 수업), order(순서), cover(표지 글이면 true), date.
`draft: true`가 있으면 실제 사이트에는 나오지 않고 시험 주소에서만 보여요.
본문 한 줄에 `{{spacing}}`, `{{crossover}}`, `{{distance}}`를 쓰면 움직이는 그림이 들어가요.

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
