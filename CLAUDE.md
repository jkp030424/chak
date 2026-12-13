# 착: 입어보고 고르는 내 옷장

내 정면 사진에 옷 이미지를 입혀 보고, 마음에 드는 조합을 별점과 함께 저장하는 모바일 웹앱.

## 맥락

- 인하대 인공지능창의설계(AIE1004) 개인 프로젝트. 기준 문서는 10주차 **서비스 설계서**이고, 아래 F1~F6, N1~N3가 그 수용 기준이다.
- 최종 제출: 실제 접속 가능한 주소, 6쪽 이내 보고서, 3분 이내 시연 영상, 코드 저장소.
- **오늘(12/11) 안에 F1~F6 구현, 배포, 테스트까지 끝내는 게 목표다.** 일정이 빠듯하니 설계서에 없는 기능은 만들지 말고, 기능을 늘리자는 제안도 하지 말 것.
- 채점은 기능 수가 아니라 문제 정의, 요구사항과 범위, 테스트와 개선 근거, 설계와 구현의 차이를 설명하는지로 한다.

## 사용자 과업

- 시작: 앱을 열면 **저장한 조합 목록이 첫 화면**이다.
- 갈림길: 마음에 드는 조합이 있으면 열어서 끝낸다. 없으면 상의·하의를 골라 새로 입혀 본다.
- 완료: 결과에 별점(1~5)을 주고 저장한다.
- 사전 준비(처음 1회): 정면 전신 사진 1장 등록, 옷 등록
- 보조 과업: 쇼핑몰 상품 이미지를 옷장에 넣지 않고 바로 입어보기

## 요구사항과 수용 기준 (설계서 그대로)

| ID | 요구사항 | 수용 기준 |
| --- | --- | --- |
| F1 | 내 사진 등록 | 사용 동의에 체크하고 정면 전신 사진 1장을 올리면 미리보기가 뜬다. 저장 후 다시 열어도 같은 사진이 보인다. 동의 전에는 저장 버튼이 눌리지 않는다. |
| F2 | 옷 등록 | 옷 사진을 올리고 종류(상의/하의)를 고르면, 배경이 지워진 옷 이미지가 옷장의 해당 종류 목록에 나타난다. |
| F3 | 입어보기 | 상의·하의 중 1벌 이상을 고르고 [입어보기]를 누르면 진행 표시가 보이고, 내 사진에 고른 옷을 입힌 정면 결과 이미지 1장이 나온다. |
| F4 | 쇼핑몰 옷 바로 입어보기 | 옷장에 없는 상품 이미지를 올려 입어보면 결과는 나오지만, 옷장 목록에는 추가되지 않는다. |
| F5 | 선호 조합 저장 | 결과 화면에서 별점(1~5)을 주고 저장하면, "저장한 조합" 목록에 결과 이미지와 사용한 옷이 별점 높은 순으로 보인다. 앱을 다시 열면 이 목록이 첫 화면이다. |
| F6 | 삭제 | 내 사진·옷·저장한 조합을 삭제하면 목록과 저장소에서 사라진다. 내 사진을 지우면 그 사진으로 만든 결과도 함께 지워진다. |
| N1 | 모바일 세로 화면 | 폭 390px 세로 화면에서 F3~F5를 가로 스크롤 없이 끝낼 수 있다. |
| N2 | 생성 대기 | 1회 생성이 60초 이내에 끝나고, 기다리는 동안 진행 상태가 계속 보인다. 실제 시간을 측정해 test-log에 남긴다. |
| N3 | 개인정보 보호 | 사진과 결과는 본인 계정에서만 보인다. 다른 계정으로 로그인하면 목록에 나타나지 않는다. |

### 하지 않는 것

- 측면·후면 착용, 아우터·원피스·신발·가방
- 쇼핑몰 링크 자동 수집, 코디 자동 추천, 치수·사이즈 판단
- 얼굴 인식, 키·몸무게 수집
- 조합 나란히 비교 화면

## 화면

모바일 세로 기준, UI 문구는 한국어로 쓴다. 하단 탭은 저장한 조합 / 입어보기 / 옷장 / 내 사진.

1. **저장한 조합 (첫 화면)**: 별점 높은 순 카드 목록(결과 이미지, 별점, 사용한 옷 썸네일). 상세 보기, 삭제, [새로 입어보기] 버튼. 비어 있으면 시작 안내를 보여준다.
2. **입어보기**: 상의 하나와 하의 하나를 옷장에서 고르거나, 각 칸에 상품 이미지를 바로 올린다(F4). [입어보기]를 누르면 진행 표시가 나온다.
3. **결과 확인**: 결과 이미지, "예상 착용 모습이며 실제와 다를 수 있습니다" 문구, 별점 1~5, [저장], [다시 생성].
4. **옷장**: 상의/하의 탭과 그리드. 등록 시 배경 제거 미리보기를 보여주고 [이대로 저장] / [원본으로 저장] 중 고르게 한다. 종류는 상세에서 수정할 수 있고, 삭제도 된다.
5. **내 사진**: 촬영 가이드(정면, 전신, 단색 배경, 몸에 붙는 옷), 동의 체크박스, 업로드, 교체, 삭제. 사진이 없으면 입어보기 화면에서 여기로 안내한다.

## 기술 스택

- Next.js 16 (App Router) + TypeScript + Tailwind v4. 미들웨어는 `src/proxy.ts`
- Supabase: Auth, Postgres, Storage
- 배포: Vercel. 저장소 GitHub `jkp030424/chak`
- 로그인: **이메일+비밀번호**(채점자용 데모 계정 포함). 매직링크 코드는 남겨도 되지만 화면에서는 비밀번호 로그인을 기본으로 한다.
- VTON: **상의는 `yisol/IDM-VTON`, 하의는 `BoyuanJiang/FitDiT`** (둘 다 ZeroGPU, **CC BY-NC-SA 4.0 · 비상업**)를 `@gradio/client`로 호출한다. 한 Space로 다 하려다 둘 다 문제가 있어 나눴다: IDM-VTON은 마스크를 몸 모양으로 잡아 상의 밑단이 자연스럽지만 상의 전용이고, FitDiT는 마스크가 사각형이라 상의가 잘리지만 하의는 잘 잡는다. Leffa(MIT)는 어두운 상의·하의가 이어지면 전신을 다시 그렸다. 근거는 docs/quality/README.md. `VTON_SPACE`로 하나만 쓰게 바꿀 수 있다 (`fitdit` / `idm-vton` / `leffa`).
  - `/leffa_predict_vt`가 `vt_garment_type`으로 `upper_body` / `lower_body` / `dresses`를 받는다. **상의와 하의 모두 된다.**
  - 대체 경로 둘: `VTON_SPACE=idm-vton` (yisol/IDM-VTON, 상의만, CC BY-NC-SA 4.0), Replicate(유료, 토큰이 있을 때만).
- 배경 제거: **Hugging Face Space `ZhengPeng7/BiRefNet_demo`** (MIT)의 `/URL` 엔드포인트를 서버에서 호출한다. 약 3초. 실패하면 원본으로 저장한다. `@imgly/background-removal`은 AGPL 라이선스라 쓰지 않는다.
- 새 의존성은 추가하기 전에 이유를 말하고 확인받는다. 현재 추가된 것: `@supabase/supabase-js`, `@supabase/ssr`, `@gradio/client`.
- Space의 입력·출력 모양은 추측하지 말고 `scripts/view-api.mjs`로 실제 확인한 뒤 쓴다.

## 데이터 모델

모든 테이블에 `user_id`(auth.users 참조)와 RLS(`auth.uid() = user_id`)를 둔다. 마이그레이션은 `supabase/migrations/`에 SQL 파일로 남기고, 사용자가 대시보드 SQL Editor에서 번호 순서대로 실행할 수 있게 안내한다. 이미 실행한 파일은 고치지 않고 새 번호를 붙인다.

- `body_photos`: id, user_id, image_path, consented_at, created_at (사용자당 1장)
- `garments`: id, user_id, category (`top` | `bottom`), original_path, cutout_path(null 가능), created_at
- `tryons`: id, user_id, body_photo_id (on delete cascade), top_garment_id, bottom_garment_id, temp_top_path, temp_bottom_path, result_path, provider (`hf-space` | `replicate`), model (호출한 Space나 모델 이름, 예: `yisol/IDM-VTON`), status (`pending` | `done` | `failed`), step, prediction_id, error, duration_ms, created_at
- `outfits`: id, user_id, tryon_id (on delete cascade), rating (1~5), created_at

Storage는 `photos`, `garments`, `temp`, `results` 버킷을 쓰고, 전부 **비공개**로 만든다. 경로는 `{user_id}/...`이고, 버킷 정책도 본인 폴더만 허용한다. 화면에는 signed URL로 보여준다. Replicate에 넘길 때도 짧은 만료의 signed URL을 쓴다.

## VTON 모듈

```ts
// src/lib/vton/types.ts
export type GarmentCategory = 'top' | 'bottom';

export interface TryOnInput {
  personImageUrl: string;   // 짧은 만료의 signed URL
  garmentImageUrl: string;
  category: GarmentCategory;
}

export type TryOnOutcome =
  | { status: 'done'; imageUrl: string; durationMs: number }
  | { status: 'failed'; error: string; durationMs: number };

export interface TryOnProvider {
  name: 'hf-space' | 'replicate';   // tryons.provider
  modelId(): string;                // tryons.model (예: yisol/IDM-VTON)
  configured(): boolean;
  supports(category: GarmentCategory): boolean;
  run(input: TryOnInput): Promise<TryOnOutcome>;
}
```

- `VTON_PROVIDER` 환경변수로 제공자를 고른다. 기본값은 `hf-space`다.
- `franciszzj/Leffa`의 `/leffa_predict_vt` 파라미터는 실제로 호출해 확인했다: `src_image_path`(사람), `ref_image_path`(옷), `ref_acceleration`(false), `step`(30), `scale`(2.5), `seed`(42), `vt_model_type`(상의 `viton_hd` / 하의 `dress_code`), `vt_garment_type`(`upper_body` / `lower_body`), `vt_repaint`(false). 반환은 `[결과 이미지, 마스크, DensePose]`.
  - 스키마에는 불리언 인자가 `Literal['True','False']`로 나오지만 **실제로는 불리언**을 넣어야 한다. 문자열을 주면 거절된다.
  - 실측: 상의 13.9초, 하의 10.9초. N2 기준(60초) 안이다.
- 상의와 하의를 모두 골랐으면 **하의 → 상의 순서**로 두 번 실행한다(실제로 옷 입는 순서와 같다). 하의 마스크가 허리까지 덮어서, 상의를 먼저 입히면 밑단을 바지가 덮어 버린다. 두 번째 입력의 사람 이미지는 첫 결과다. 진행 표시에 "하의 입히는 중 (1/2)"처럼 단계를 보여준다. 화면 배치 순서(상의 위·하의 아래)와는 별개다.
- `supports()`가 false를 돌려주는 제공자(IDM-VTON)로 바꿔 끼운 경우에는 화면에서 하의 선택을 막고 이유를 보여준다.

### 왜 start/check가 아니라 run인가

Gradio Space는 Replicate처럼 작업 id로 나중에 다시 붙을 수 없다. 그래서 한 번의 호출 안에서 끝내고, 그 호출을 서버리스 함수의 백그라운드로 돌린다.

1. `POST /api/tryon` — `tryons` 행을 `pending`으로 만들고 **즉시 응답**한다. 실제 생성은 Next.js `after()`로 응답 뒤에 돌린다.
2. 백그라운드 작업이 끝나면 결과 이미지를 `results` 버킷에 올리고 행을 `done`으로, 실패하면 `failed`로 갱신한다. 걸린 시간은 `duration_ms`에 적는다(N2 측정).
3. 클라이언트는 `GET /api/tryon/[id]`를 2~3초마다 폴링한다.

이 구조를 쓰는 이유는 Vercel의 두 가지 제한이 다르기 때문이다.

- 함수 실행 시간: Hobby 플랜 기본값이자 최대값 **300초**. 생성 라우트에 `export const maxDuration = 300`을 둔다.
- 프록시 요청 타임아웃: 모든 플랜 **120초**. 즉 브라우저가 한 요청을 120초 넘게 붙잡고 있을 수 없다.

따라서 생성을 동기로 기다리는 라우트는 대기열이 길면 120초에서 끊긴다. 시작과 상태 확인을 나누면 각 요청은 짧고, 느린 작업은 함수 안에서 최대 300초까지 이어진다.

- 실패하거나 120초가 지나면 `failed`로 바꾸고, 고른 옷을 유지한 채 [다시 시도]를 보여준다.

## 개인정보·보안 규칙

- `REPLICATE_API_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`는 서버 환경변수에만 둔다. `NEXT_PUBLIC_` 접두사를 절대 붙이지 않는다. `.env.example`에는 키 이름만 둔다.
- 사진은 비공개 버킷에 저장하고, 동의 시각을 기록한다.
- F4 상품 이미지는 `temp`에만 두고, 옷장 테이블에 넣지 않는다.
- 내 사진 화면과 입어보기 화면에 "사진은 착용 이미지 생성을 위해 외부 AI 서비스(Replicate)로 전송됩니다"를 표시한다.
- F6: 사진을 삭제하면 DB 행(cascade)과 Storage 파일(사진, 관련 결과 이미지)을 같이 지운다.

## 작업 방식

- 단계마다 실행해서 확인한 뒤 커밋하고, 커밋 메시지에 이슈 번호를 붙인다. 오늘은 속도가 우선이라 계획은 짧게 보여주고 바로 진행한다.
- 사용자가 직접 해야 하는 단계(대시보드 설정, SQL 실행, 키 발급, Vercel 설정)가 나오면 멈추고 어디서 뭘 하면 되는지 번호로 알려준다.
- 에러는 한국어로 보여주고 다시 시도할 수 있게 한다.
- `docs/ai-log.md`: AI 결과를 수용·수정·폐기했을 때 한 줄씩 남긴다 (`날짜 | 무엇 | 수용/수정/폐기 | 이유 | 확인 방법`).
- `docs/test-log.md`: `확인한 조건 | 기대한 결과 | 실제 결과 | 발견·수정 | 다시 확인` 형식으로 남긴다. 수용 기준 F1~N3마다 최소 한 줄씩, 실제로 실행한 결과만 적는다.
- `docs/design-changes.md`: 설계서와 다르게 구현한 점을 `처음 정한 방식 | 실제 구현 | 이유와 영향` 형식으로 남긴다.

## 오늘 진행 순서

- [x] P0 준비: Supabase 키 연결, 이메일+비밀번호 로그인, 데모 계정, 로컬 로그인 확인
- [x] P1 배포: Vercel 배포 복구. 차단 원인은 커밋 작성자 이메일이 GitHub 계정에 연결되지 않은 것이었다. 저장소 로컬 작성자를 `199735914+jkp030424@users.noreply.github.com`으로 바꾸고 해결. 배포본에서 로그인·F1·F4·F6 확인
- [x] P2 F1 내 사진 + F2 옷장 (마이그레이션, 버킷, RLS 포함)
- [x] P3 F3·F4 입어보기 (Leffa, 폴링, 상의+하의 순차, 실패 처리)
- [x] P4 F5 저장한 조합(첫 화면, 별점) + F6 삭제
- [x] P5 테스트: F1~N3 수용 기준 확인(로컬), test-log 작성, 수정·재확인, README 실행 안내
- [~] 제출: 배포본 전체 경로 확인 완료(생성 35.6초, `after()` 검증). 남은 것은 시연 영상과 보고서 (docs/HANDOFF.md)

시간이 부족하면 이 순서로 줄인다: 배경 제거(원본 저장으로 대체) → 상의+하의 동시(한 벌만) → F4.
