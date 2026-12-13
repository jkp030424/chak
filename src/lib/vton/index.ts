import { fitditProvider } from "./fitdit";
import { idmVtonProvider } from "./idm-vton";
import { leffaProvider } from "./leffa";
import type { TryOnProvider } from "./types";

export type * from "./types";

/**
 * 기본은 FitDiT (CC BY-NC-SA 4.0, 비상업). 상의·하의 모두 지원한다.
 *
 * Leffa(MIT)를 먼저 썼지만, 검은 상의와 남색 바지처럼 어두운 옷이 이어지면
 * 마스크를 전신으로 잡아 바지와 신발까지 바꿔 버렸다. FitDiT는 바꿀 영역을
 * 따로 만들어 상체에만 적용한다. 비교는 docs/quality/README.md 참고.
 *
 * VTON_SPACE로 바꿔 끼울 수 있다: `leffa`, `idm-vton`.
 */
export function tryOnProvider(): TryOnProvider {
  switch (process.env.VTON_SPACE) {
    case "idm-vton":
      return idmVtonProvider;
    case "leffa":
      return leffaProvider;
    default:
      return fitditProvider;
  }
}
