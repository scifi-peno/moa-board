# 모아보드 (MOA BOARD) — 함께 붙이는 카드 보드

보드 주인이 보드를 만들고, 보드에 카드(이름·내용·사진·색)를 붙입니다. 링크를 받은 사람은 가입 없이 카드를 붙일 수 있고, 붙인 카드는 모두의 화면에 새로고침 없이 나타납니다. 데이터는 Supabase에 저장됩니다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `public/index.html` | 첫 화면. 소개와 「보드 만들기」 버튼 |
| `public/login.html` | 이메일·비밀번호로 가입하고 로그인 |
| `public/dashboard.html` | 로그인한 사람의 보드 목록, 새 보드 만들기, 링크 복사, 로그아웃 |
| `public/board.html?id=보드id` | 보드 화면. 카드를 보고 붙인다. 보드 주인은 카드를 지운다 |
| `public/app.js` | 모든 페이지가 같이 쓰는 함수: Supabase 연결(계정 · 보드 · 카드 · 사진 · 실시간), 알림, 시간 표시 |
| `public/clarity.js` | Microsoft Clarity 방문자 분석. 실제 주소에서만 켜진다 |
| `public/_headers` | 보안 헤더. 다른 사이트가 이 화면을 끼워 넣지 못하게 한다 |
| `cloudflare.config.ts` · `package.json` | Cloudflare 배포 설정과 배포 도구(`cf`) 버전 |
| `supabase/schema.sql` | 데이터베이스 표, 권한 규칙(RLS), 사진 저장소, 실시간 설정 |
| `public/style.css` | 모든 페이지의 디자인. 색과 글꼴은 맨 위 `:root`에서 바꾼다 |

## 내 컴퓨터에서 열기

이 폴더에서 `python3 -m http.server 8000 -d public` 을 실행하고 `http://localhost:8000` 을 연다. 파일을 더블클릭해서 여는 방법은 쓰지 않는다.

## 배포

주소: https://moa.scifi-peno.com (예비: https://moa-board.sifipeno.workers.dev)

`main` 브랜치에 올리면 Cloudflare가 `npx cf deploy ./public` 을 실행해 `public/` 폴더만 자동으로 배포한다. 손으로 배포하려면 `npm install` 뒤 `npx cf auth login` 으로 로그인하고 같은 명령을 실행한다.

## 알아 둘 한계

- 비공개 보드가 아니다. 기술을 아는 사람은 링크 없이도 보드와 카드를 조회할 수 있으니 개인정보를 올리지 않는다.
- 누구나 카드를 붙일 수 있고 도배를 막는 장치는 없다.
- 무료 Supabase 프로젝트는 1주일 동안 쓰지 않으면 멈춘다.
