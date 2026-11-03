# 착: 입어보고 고르는 내 옷장

내 정면·측면·후면 사진에 옷 이미지를 2D로 입혀 보고, 마음에 드는 조합을 저장하는 모바일 우선 웹앱.
인하대 인공지능창의설계(AIE1004) 개인 프로젝트.

제품 범위와 설계 기준은 [CLAUDE.md](./CLAUDE.md)에 있다.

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

필요한 환경변수는 [.env.example](./.env.example)에 이름만 적어 두었다. 실제 값은 `.env.local`에 넣고 커밋하지 않는다.

## 기록

- [docs/ai-log.md](./docs/ai-log.md) — AI 활용 기록
- [docs/test-log.md](./docs/test-log.md) — 테스트와 개선 기록
