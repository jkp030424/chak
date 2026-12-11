import { idmVtonProvider } from "./idm-vton";
import { leffaProvider } from "./leffa";
import type { TryOnProvider } from "./types";

export type * from "./types";

/**
 * 기본은 Leffa (MIT, 상의·하의 모두 지원).
 * ZeroGPU Space가 내려가면 VTON_SPACE=idm-vton으로 돌릴 수 있다 (상의만).
 */
export function tryOnProvider(): TryOnProvider {
  return process.env.VTON_SPACE === "idm-vton" ? idmVtonProvider : leffaProvider;
}
