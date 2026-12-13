# 착 — 입어보고 고르는 내 옷장

내 정면 사진에 옷 이미지를 입혀 보고, 마음에 드는 조합을 별점과 함께 저장하는 모바일 웹앱.
인하대 인공지능창의설계(AIE1004) 개인 프로젝트.

- **배포 주소**: https://chak-alpha.vercel.app
- **데모 계정**: `demo@example.com` (비밀번호는 보고서에 기재)
- **저장소**: https://github.com/jkp030424/chak

> 배포본에서 로그인 → 내 사진 등록 → 입어보기 → 별점 저장 → 삭제까지 확인했습니다.
> 생성 시간은 상의만 **16.3초**, 상의+하의 **39.3초**(배포본, 각 1회 측정).
> 결과는 [docs/HANDOFF.md](docs/HANDOFF.md) 3번, 생성 품질 비교는
> [docs/quality/README.md](docs/quality/README.md)를 보세요.

## 기능

| ID | 기능 | 내용 |
| --- | --- | --- |
| F1 | 내 사진 등록 | 동의 체크 후 정면 전신 사진 1장 등록. 교체·삭제 |
| F2 | 옷 등록 | 옷 사진을 올리고 상의/하의를 고르면 배경을 지워 옷장에 넣는다. 배경 제거가 실패하면 원본으로 저장 |
| F3 | 입어보기 | 상의·하의 중 1벌 이상을 고르면 내 사진에 입힌 결과 이미지 1장을 만든다. 둘 다 고르면 **하의 → 상의** 순서로 두 번 돌린다 (실제로 옷 입는 순서와 같다) |
| F4 | 쇼핑몰 옷 바로 입어보기 | 옷장에 넣지 않고 상품 이미지를 바로 올려 입어본다 |
| F5 | 선호 조합 저장 | 결과에 별점(1~5)을 주고 저장. 목록은 별점 높은 순이고 앱의 첫 화면이다 |
| F6 | 삭제 | 내 사진·옷·저장한 조합을 지우면 목록과 저장소에서 사라진다. 내 사진을 지우면 그 사진으로 만든 결과도 함께 사라진다 |

화면은 모바일 세로(390px) 기준이고, 하단 탭은 **저장한 조합 / 입어보기 / 옷장 / 내 사진**이다.
화면 캡처는 [docs/screenshots/](docs/screenshots/)에 있다.

## 기술 스택

- Next.js 16 (App Router) + TypeScript + Tailwind CSS v4. 미들웨어는 `src/proxy.ts`
- Supabase: Auth(이메일+비밀번호), Postgres(RLS), Storage(비공개 버킷 4개)
- 배포: Vercel

앱 코드는 **service role 키를 쓰지 않는다.** 모든 접근이 로그인 사용자의 세션과 RLS를 통과한다.

## 코드 구조 (핵심 기능 위치)

앱 코드는 `src/` 아래에 있다. 화면은 `src/app/(app)/`, 서버 라우트는 `src/app/api/`,
공통 로직은 `src/lib/`에 둔다. 수용 기준별 담당 파일은 아래와 같다.

| ID | 기능 | 담당 파일 |
| --- | --- | --- |
| F1 | 내 사진 등록 | `src/app/(app)/photos/page.tsx`, `src/app/(app)/photos/photo-manager.tsx` (동의 체크·미리보기·교체), `src/app/(app)/photos/actions.ts` (`saveBodyPhoto`), `src/lib/fit-photo.ts` (업로드 전 768×1024로 맞춤) |
| F2 | 옷 등록 | `src/app/(app)/closet/new/garment-form.tsx` (종류 선택·배경 제거 미리보기), `src/app/(app)/closet/actions.ts` (`createGarment`), `src/app/(app)/closet/page.tsx` (상의/하의 그리드), `src/app/api/remove-background/route.ts` + `src/lib/bg/` (배경 제거, 실패 시 원본) |
| F3 | 입어보기 | `src/app/(app)/tryon/tryon-screen.tsx` (선택·진행 표시·폴링), `src/app/api/tryon/route.ts` (행 생성 후 즉시 응답, `after()`, `RUN_ORDER = ["bottom", "top"]`), `src/app/api/tryon/[id]/route.ts` (상태 조회), `src/lib/tryon/run.ts` (단계 실행·타임아웃·결과 저장), `src/lib/vton/` (제공자) |
| F4 | 쇼핑몰 옷 바로 입어보기 | `src/app/(app)/tryon/tryon-screen.tsx` (`kind: "temp"`, `temp` 버킷에만 업로드), `src/app/(app)/tryon/actions.ts` (`discardTempUploads`), `src/app/api/tryon/route.ts` (`temp_top_path`, `temp_bottom_path`) |
| F5 | 선호 조합 저장 | `src/app/(app)/outfits/page.tsx` (첫 화면), `src/app/page.tsx` (`/` → `/outfits`), `src/app/(app)/outfits/stars.tsx` (별점 1~5), `src/app/(app)/outfits/actions.ts` (`saveOutfit`), `src/lib/outfits.ts` (`loadOutfits`, 별점 높은 순 정렬) |
| F6 | 삭제 | `src/app/(app)/photos/actions.ts` (`deleteBodyPhoto`), `src/app/(app)/closet/actions.ts` (`deleteGarment`), `src/app/(app)/outfits/actions.ts` (`deleteOutfit`), `src/lib/storage.ts` (`removeObjects`), `src/app/(app)/confirm-delete.tsx` (확인 UI), `supabase/migrations/0001_init.sql` (`tryons.body_photo_id` cascade) |
| N1 | 모바일 세로 화면 | `src/app/layout.tsx` (`viewport`, `viewportFit: "cover"`), `src/app/(app)/layout.tsx` (`max-w-md`·`min-h-dvh` 한 칸 레이아웃), `src/app/(app)/bottom-nav.tsx` (하단 고정 탭), `src/app/manifest.ts` (`portrait`) |
| N2 | 생성 대기 | `src/lib/tryon/run.ts` (`JOB_TIMEOUT_MS = 120_000`, `duration_ms` 기록), `src/app/(app)/tryon/tryon-screen.tsx` (`POLL_INTERVAL_MS = 2500`, 단계 표시, 걸린 시간 표시), `src/app/api/tryon/[id]/route.ts` (상태·`durationMs` 응답), `src/app/api/tryon/[id]/cancel/route.ts` |
| N3 | 개인정보 보호 | `supabase/migrations/0001_init.sql` (테이블 RLS `auth.uid() = user_id`, 비공개 버킷 4개, `{user_id}/...` 폴더 정책), `src/lib/supabase/server.ts`·`client.ts` (세션으로만 접근, service role 미사용), `src/proxy.ts` (세션 갱신·비로그인 차단), `src/lib/storage.ts` (`signedUrl`), `src/app/(app)/ai-notice.tsx` (외부 전송 안내) |

입어보기 파이프라인은 세 파일에 나뉘어 있다. `src/app/api/tryon/route.ts`가 `tryons` 행을
`pending`으로 만들고 즉시 응답한 뒤 `after()`로 생성을 백그라운드에 넘기고(`RUN_ORDER`로
**하의 → 상의** 순서), `src/lib/tryon/run.ts`가 제공자를 단계별로 호출해 결과를 `results`
버킷에 올리며 `duration_ms`를 적는다. 화면(`src/app/(app)/tryon/tryon-screen.tsx`)은
`GET /api/tryon/[id]`를 **2.5초**마다 폴링해 단계와 걸린 시간을 보여준다.

기능에 걸쳐 쓰는 것:

| 역할 | 파일 |
| --- | --- |
| VTON 제공자 선택 | `src/lib/vton/index.ts` (`VTON_SPACE`로 갈라짐), `src/lib/vton/split.ts` (기본값: 상의 IDM-VTON + 하의 FitDiT) |
| VTON 제공자 구현 | `src/lib/vton/idm-vton.ts`, `src/lib/vton/fitdit.ts`, `src/lib/vton/leffa.ts`, `src/lib/vton/types.ts`, `src/lib/vton/errors.ts` |
| 로그인·세션 | `src/app/login/`, `src/lib/supabase/` (`client.ts`, `server.ts`, `config.ts`), `src/proxy.ts` (세션 갱신) |
| 화면 틀 | `src/app/(app)/layout.tsx`, `src/app/(app)/bottom-nav.tsx` (하단 탭 4개), `src/app/(app)/ai-notice.tsx` (외부 전송 안내) |
| 업로드 제한 | `src/lib/images.ts` (형식·10MB), `src/lib/storage.ts` (버킷 이름, signed URL) |
| 스키마·RLS | `supabase/migrations/0001_init.sql`, `supabase/migrations/0002_tryons_provider.sql` |

## 외부 모델·라이브러리와 라이선스

| 용도 | 쓰는 것 | 라이선스 | 비고 |
| --- | --- | --- | --- |
| 가상 착용 — 상의 | Hugging Face Space `yisol/IDM-VTON` | CC BY-NC-SA 4.0 (비상업) | 기본값. 마스크를 몸 모양으로 잡아 밑단이 자연스럽다. 상의 전용 |
| 가상 착용 — 하의 | Hugging Face Space `BoyuanJiang/FitDiT` | CC BY-NC-SA 4.0 (비상업) | 기본값. 마스크가 사각형이라 상의에는 쓰지 않고 하의에만 쓴다 |
| 배경 제거 | Hugging Face Space `ZhengPeng7/BiRefNet_demo` | **MIT** | 실패하면 원본으로 저장 |
| VTON 대체 경로 | `franciszzj/Leffa` | MIT | **기본 미사용.** `VTON_SPACE=leffa`일 때만. 어두운 상의와 하의가 이어지면 마스크를 전신으로 잡는다 |
| VTON 대체 경로 | 한 Space만 쓰기 | CC BY-NC-SA 4.0 | **기본 미사용.** `VTON_SPACE=idm-vton`(상의만) \| `fitdit`(상의·하의) |
| VTON/배경 제거 대체 경로 | Replicate | 유료 | **기본 미사용.** 토큰이 있을 때만 |
| Space 호출 | `@gradio/client` | Apache-2.0 | |
| DB·인증·저장소 | `@supabase/supabase-js`, `@supabase/ssr` | MIT | |

배경 제거에 `@imgly/background-removal`은 쓰지 않는다 (AGPL).

기본 VTON 경로(IDM-VTON + FitDiT)는 둘 다 **CC BY-NC-SA 4.0**이라 비상업 용도로만 쓸 수 있다.
수업 과제라 이 제약 안에서 쓰고, 근거는 [docs/quality/README.md](docs/quality/README.md)에 남겼다.
MIT만 쓰려면 `VTON_SPACE=leffa`로 바꿀 수 있지만, 어두운 상의와 하의가 이어질 때 마스크를
전신으로 잡아 품질이 떨어진다. 배경 제거(BiRefNet)는 MIT다.

Space를 둘로 나눈 이유: IDM-VTON은 마스크가 몸 모양이라 상의 밑단이 자연스럽지만 상의 전용이고,
FitDiT는 마스크가 사각형이라 상의가 배꼽티처럼 잘리지만 하의는 잘 잡는다.
비교한 과정은 [docs/design-changes.md](docs/design-changes.md)에 적어 두었다.

## 로컬 실행

```bash
git clone https://github.com/jkp030424/chak.git
cd chak
npm install
cp .env.example .env.local   # 값을 채운다 (아래 표)
npm run dev                  # http://localhost:3000
```

빌드와 검사:

```bash
npm run build && npm run lint
```

## 환경변수

`.env.example`에 이름만 들어 있다. 값은 커밋하지 않는다.

| 이름 | 필수 | 어디서 | 설명 |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | O | Supabase > Project Settings > API | 프로젝트 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | O | 같은 화면 | publishable(anon) 키 |
| `SUPABASE_SERVICE_ROLE_KEY` | - | 같은 화면 | 앱은 쓰지 않는다. 관리용 스크립트에만. **`NEXT_PUBLIC_` 금지** |
| `HF_TOKEN` | O | huggingface.co > Settings > Access Tokens | Space 호출용. 서버 전용 |
| `VTON_PROVIDER` | - | - | `hf-space`(기본) \| `replicate` |
| `BG_PROVIDER` | - | - | `hf-space`(기본) \| `replicate` |
| `VTON_SPACE` | - | - | 비우면 상의 IDM-VTON + 하의 FitDiT. `fitdit` \| `idm-vton` \| `leffa`로 한 Space만 쓸 수 있다 |
| `HF_VTON_SPACE`, `HF_BG_SPACE` | - | - | Space 이름을 바꿔 끼울 때만. `HF_VTON_SPACE`는 `VTON_SPACE=leffa`일 때만 본다 |
| `REPLICATE_API_TOKEN` 외 | - | replicate.com | 대체 경로. 없으면 쓰지 않는다 |

## 마이그레이션

Supabase 대시보드 > SQL Editor에서 **번호 순서대로** 실행한다.

1. `supabase/migrations/0001_init.sql` — 테이블 4개(`body_photos`, `garments`, `tryons`, `outfits`),
   RLS 정책(`auth.uid() = user_id`), 비공개 버킷 4개(`photos`, `garments`, `temp`, `results`),
   Storage 정책(본인 폴더 `{user_id}/...`만 허용)
2. `supabase/migrations/0002_tryons_provider.sql` — `tryons.provider` 칸 추가와 체크 제약 교체

이미 실행한 파일은 고치지 않는다. 바뀔 것이 있으면 새 번호를 붙인다.

대시보드에서 추가로 할 설정:

- Authentication > Providers > Email: **Confirm email 끄기** (데모 계정이 바로 로그인되게)
- Authentication > URL Configuration: Site URL과 Redirect URL을 배포 주소로

## 테스트용 입력 예시

- **내 사진**: 정면을 보고 선 **전신** 사진 1장. 단색 배경, 몸에 붙는 옷. 얼굴이 잘리지 않게.
  가로보다 세로가 긴 사진이 잘 나온다.
- **옷 사진**: 옷만 펼쳐 찍거나 쇼핑몰 상품컷처럼 **배경이 단순한** 사진.
  상의는 상의만, 하의는 하의만 나오게. 사람이 입고 있는 사진도 되지만 옷만 있는 쪽이 낫다.
- JPG·PNG·WEBP, 10MB 이하.
- 개발 중 확인에는 VITON-HD 공개 샘플
  (`huggingface.co/spaces/yisol/IDM-VTON` 저장소의 `example/human`, `example/cloth`)을 썼다.

## 알아 둘 점

- **Hugging Face ZeroGPU 무료 할당량**이 하루 단위로 정해져 있다. 입어보기(IDM-VTON, FitDiT)와
  배경 제거(BiRefNet)가 같은 할당량을 나눠 쓴다. 다 쓰면 화면에
  "무료 GPU 사용량을 모두 썼습니다"가 나오고 [다시 시도]를 누를 수 있다.
- 생성은 `POST /api/tryon`이 행을 만들고 바로 응답한 뒤 `after()`로 백그라운드에서 돈다.
  클라이언트는 `GET /api/tryon/[id]`를 2.5초마다 폴링한다. 120초를 넘기면 실패로 바꾼다.
- 결과는 **예상 착용 모습**이며 실제와 다를 수 있다. 화면에도 그렇게 적어 두었다.

## 문서

- [docs/test-log.md](docs/test-log.md) — 수용 기준별 테스트 기록
- [docs/design-changes.md](docs/design-changes.md) — 설계서와 다르게 구현한 점
- [docs/ai-log.md](docs/ai-log.md) — AI 결과를 수용·수정·폐기한 기록
- [docs/report-materials.md](docs/report-materials.md) — 최종보고서 재료
- [docs/demo-script.md](docs/demo-script.md) — 시연 영상 대본
- [docs/HANDOFF.md](docs/HANDOFF.md) — 남은 일과 제출 전 체크리스트
