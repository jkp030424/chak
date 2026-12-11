-- tryons에 provider 칸을 두고, model의 값 제약을 없앤다.
--   provider: 어디로 호출했나 (hf-space | replicate)
--   model   : 무엇을 불렀나 (예: yisol/IDM-VTON). Space 이름은 바뀔 수 있어 제약을 두지 않는다.
-- 여러 번 실행해도 안전하다.

alter table public.tryons
  drop constraint if exists tryons_model_check;

alter table public.tryons
  add column if not exists provider text not null default 'hf-space';

alter table public.tryons
  drop constraint if exists tryons_provider_check;

alter table public.tryons
  add constraint tryons_provider_check
  check (provider in ('hf-space', 'replicate'));
