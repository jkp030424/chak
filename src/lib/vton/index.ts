import { fitditProvider } from "./fitdit";
import { idmVtonProvider } from "./idm-vton";
import { leffaProvider } from "./leffa";
import { splitProvider } from "./split";
import type { TryOnProvider } from "./types";

export type * from "./types";

/**
 * 기본은 상의 IDM-VTON + 하의 FitDiT다. 둘 다 CC BY-NC-SA 4.0 (비상업).
 *
 * 한 Space로 다 하려다 둘 다 문제가 있어서 나눴다. IDM-VTON은 마스크를
 * 몸 모양으로 잡아 상의가 자연스럽지만 상의 전용이고, FitDiT는 마스크가
 * 사각형이라 상의 밑단이 잘리지만 하의는 잘 잡는다. 근거는
 * docs/quality/README.md.
 *
 * VTON_SPACE로 하나만 쓰게 바꿀 수 있다: `fitdit`, `idm-vton`, `leffa`.
 */
export function tryOnProvider(): TryOnProvider {
  switch (process.env.VTON_SPACE) {
    case "fitdit":
      return fitditProvider;
    case "idm-vton":
      return idmVtonProvider;
    case "leffa":
      return leffaProvider;
    default:
      return splitProvider;
  }
}
