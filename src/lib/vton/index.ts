import { hfSpaceProvider } from "./hf-space";
import type { TryOnProvider } from "./types";

export type * from "./types";

/** 기본은 무료인 HF Space. VTON_PROVIDER로 바꿔 끼운다. */
export function tryOnProvider(): TryOnProvider {
  // 대체 경로(Replicate IDM-VTON)는 토큰이 생기면 여기에 추가한다.
  return hfSpaceProvider;
}
