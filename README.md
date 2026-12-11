# 착: 입어보고 고르는 내 옷장

내 정면 사진에 옷 이미지를 입혀 보고, 마음에 드는 조합을 별점과 함께 저장하는 모바일 웹앱.
인하대 인공지능창의설계(AIE1004) 개인 프로젝트.

제품 범위와 설계 기준은 [CLAUDE.md](./CLAUDE.md)에 있다.

## 접속 주소

- 배포: https://chak-alpha.vercel.app
- 데모 계정: `demo@example.com` (비밀번호는 보고서에 적는다)

## 기술 스택

- Next.js 16 (App Router) + TypeScript + Tailwind CSS v4
- Supabase (인증, Postgres, Storage)
- Vercel 배포

## 로컬 실행

```bash
npm install
cp .env.example .env.local   # 값은 Supabase 대시보드에서 복사
npm run dev
```

http://localhost:3000 에서 확인한다.

처음 한 번은 DB를 만들어야 한다. Supabase 대시보드 > SQL Editor에서
[supabase/migrations/0001_init.sql](./supabase/migrations/0001_init.sql)을 붙여넣고 실행하면
테이블, RLS, Storage 버킷과 정책이 한 번에 만들어진다.

필요한 환경변수는 [.env.example](./.env.example)에 이름만 적어 두었다. 실제 값은 `.env.local`에 넣고 커밋하지 않는다.

## 기록

- [docs/ai-log.md](./docs/ai-log.md) — AI 활용 기록
- [docs/test-log.md](./docs/test-log.md) — 테스트와 개선 기록
