# AI 활용 기록

주요 생성 결과(구조, 라이브러리 선택, 큰 코드 덩어리)를 받아들이거나 고치거나 버린 기록.

| 날짜 | 무엇 | 수용/수정/폐기 | 이유 | 확인 방법 |
| --- | --- | --- | --- | --- |
| 2026-11-04 | Next.js 16.4.4 스캐폴딩 (App Router, TS, Tailwind v4, src/) | 수용 | CLAUDE.md의 기술 스택과 일치 | `npm run build` 통과 |
| 2026-11-04 | 세션 미들웨어를 `middleware.ts`로 작성 | 수정 → `src/proxy.ts` | Next 16에서 `middleware.ts`는 deprecated. 설치된 `node_modules/next/dist/docs`로 확인 | 빌드 출력에 `ƒ Proxy (Middleware)` 표시 |
| 2026-11-04 | 스캐폴딩 기본값 `cacheComponents: true` | 수정 → false | 켜두면 세션 쿠키를 읽는 화면마다 Suspense 경계가 필요해 범위가 커진다 | 빌드·로컬 실행 통과 |
| 2026-11-04 | 기본 폰트 Geist (next/font/google) | 폐기 | latin subset이라 한글 글리프가 없고, 빌드가 외부 폰트 요청에 의존한다. 시스템 한글 폰트 스택으로 교체 | 로그인 화면 한글 렌더 확인 |
| 2026-11-04 | 세션 처리에 `@supabase/ssr` 쿠키 방식 | 수용 | App Router 서버 컴포넌트에서 로그인 상태를 읽어야 한다 | 로그인 후 헤더에 이메일 표시 |
| 2026-11-04 | `createClient()`에서 환경변수 검사를 `cookies()`보다 먼저 호출 | 수정 → 순서 교체 | 먼저 검사하면 라우트가 동적으로 판정되기 전에 예외가 나서 빌드가 프리렌더에서 실패 | `npm run build` 통과 |
