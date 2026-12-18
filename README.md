# 희곡읽기모임 기록 (Play Reading Log)

함께 읽은 희곡과 나눈 이야기를 모아 두는 작은 웹앱입니다.
모임 날짜·작품·작가·장소·함께한 사람·읽은 범위·나눈 이야기·기억에 남는 대사·다음 모임·태그를 기록하고,
검색·연도 필터·정렬·텍스트 복사·JSON 내보내기/가져오기를 지원합니다.

두 가지 방식으로 쓸 수 있습니다.

## 1. 개인 모드 (설정 없음)

`index.html`을 브라우저로 열면 바로 쓸 수 있습니다.
기록은 그 브라우저의 localStorage에만 저장되므로, 다른 기기·다른 사람과 공유되지 않습니다.
백업은 화면의 **내보내기** 버튼으로 JSON 파일을 받아 두세요.

## 2. 공유 모드 (모임 사람들이 함께 사용)

기록을 한곳에 모아 링크 하나로 함께 보려면 무료 데이터베이스(Supabase)를 붙입니다.

1. [supabase.com](https://supabase.com)에서 프로젝트를 만듭니다.
2. 대시보드의 **SQL Editor**에 `supabase/schema.sql` 내용을 붙여넣고 실행합니다.
   (읽기는 누구나, 쓰기·수정·삭제는 로그인한 사람만 가능해집니다.)
3. **Project Settings > Data API**에서 Project URL을, **Project Settings > API Keys**에서
   Publishable key(또는 예전 anon public key)를 복사해
   `config.js`의 `supabaseUrl`, `supabaseAnonKey`에 채웁니다.
   Secret key와 service_role key는 앱에 넣지 않습니다.
4. **Authentication > URL Configuration**에 배포한 사이트 주소를
   Site URL과 Redirect URLs로 등록합니다. (이메일 로그인 링크가 돌아올 주소입니다.)

## GitHub에 올리고 배포하기

```bash
git init
git add .
git commit -m "희곡읽기모임 기록 앱"
# GitHub에서 빈 저장소를 만든 뒤 그 주소를 넣어 주세요.
git remote add origin https://github.com/<사용자명>/play-reading-log.git
git branch -M main
git push -u origin main
```

배포는 둘 중 하나면 됩니다.

- **GitHub Pages**: 저장소 Settings > Pages > Source를 `main` 브랜치 루트로 지정.
  `https://<사용자명>.github.io/play-reading-log/` 주소가 생깁니다.
- **Vercel / Netlify**: 저장소를 연결하면 빌드 설정 없이 정적 사이트로 배포됩니다.

공유 모드를 쓴다면 배포된 주소를 위 4번의 Supabase Redirect URLs에 꼭 등록하세요.

## 파일 구성

- `index.html` — 화면
- `styles.css` — 디자인
- `app.js` — 기록 목록·검색·편집·내보내기/가져오기 로직
- `config.js` — Supabase 연결 설정 (비우면 개인 모드)
- `supabase/schema.sql` — 공유 모드용 테이블과 권한 정책
