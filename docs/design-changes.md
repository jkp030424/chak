# 설계서와 다르게 구현한 점

| 처음 정한 방식 | 실제 구현 | 이유와 영향 |
| --- | --- | --- |
| 가입 시 이메일 확인을 거친다 (Supabase 기본값) | Supabase의 Confirm email을 끄고, 가입하면 바로 로그인된다 | 채점자용 데모 계정과 시연이 메일함을 거치지 않아야 한다. 대신 아무 이메일로나 가입이 되므로, 실제 서비스라면 다시 켜야 한다 |
| 옷 등록 시 배경 제거 결과를 미리 보고 [이대로 저장] / [원본으로 저장] 중 고른다 | Replicate 토큰이 없으면 배경 제거 단계를 건너뛰고 [원본으로 저장]만 보여준다. 토큰이 있으면 설계서대로 두 선택지를 보여준다 | 토큰 발급이 구현보다 늦다. 배경 제거가 실패해도 같은 경로로 떨어지므로, 설계서의 "실패하면 원본으로 저장한다"와 동작이 같다 |
| 마이그레이션을 기능별로 나눠 실행한다 | `supabase/migrations/0001_init.sql` 하나에 4개 테이블·RLS·버킷·Storage 정책을 모두 넣었다 | 대시보드 SQL Editor에서 사람이 직접 실행해야 해서, 실행 횟수를 한 번으로 줄이는 편이 실수가 적다 |
| VTON은 Replicate의 IDM-VTON(1회 $0.024) | Hugging Face Space `franciszzj/Leffa`(ZeroGPU, MIT)를 `@gradio/client`로 호출 | 무료로 끝내기 위해서. 처음엔 `yisol/IDM-VTON`을 썼는데 그 Space는 상의 전용이고 CC BY-NC-SA(비상업)였다. Leffa는 `vt_garment_type`으로 상의·하의를 모두 받고 MIT라, 설계서의 상의+하의 조합 시나리오를 지킬 수 있었다. IDM-VTON과 Replicate는 대체 경로로 남겨 두었다 |
| VTON 제공자 인터페이스는 `start()` / `check(predictionId)` | `run()` 하나로 바꾸고, 서버 라우트가 `after()`로 백그라운드 실행 후 `tryons` 행을 갱신 | Gradio Space는 작업 id로 다시 붙을 수 없다. 대신 Vercel Hobby의 함수 300초를 쓰고, 브라우저는 짧은 폴링만 한다(프록시 요청 타임아웃이 120초라 동기 대기는 끊긴다) |
| 배경 제거는 Replicate 모델 | Hugging Face Space `ZhengPeng7/BiRefNet_demo`(MIT)의 `/URL` 엔드포인트 | 무료이고 라이선스가 허용적이다. 실제 호출해 약 2.5~2.8초, 알파가 뚫린 PNG가 나오는 것을 확인했다 |
| (라이선스) | 기본 경로는 MIT(Leffa, BiRefNet)로 맞췄다 | 대체 경로로 남긴 IDM-VTON은 CC BY-NC-SA 4.0(비상업)이라, 그 쪽으로 바꿔 끼우면 비상업 제약이 생긴다 |

