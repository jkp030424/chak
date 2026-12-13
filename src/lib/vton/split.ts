import { fitditProvider } from "./fitdit";
import { idmVtonProvider } from "./idm-vton";
import type { GarmentCategory, TryOnInput, TryOnOutcome, TryOnProvider } from "./types";

/**
 * 상의는 IDM-VTON, 하의는 FitDiT로 나눠 쓴다.
 *
 * 왜 나누는가 (docs/quality/README.md):
 * - IDM-VTON은 바꿀 영역을 **몸 모양**으로 잡는다. 그래서 밑단이 바지 위로
 *   자연스럽게 떨어진다. 다만 상의 전용이다.
 * - FitDiT는 영역을 **사각형**으로 잡는다. 상의에 쓰면 밑단이 그 경계에서
 *   직선으로 잘리고 허리께 바지까지 다시 그려진다. 반면 하의는 허리~발목을
 *   제대로 잡아 주고, 상의와 달리 경계가 허리선이라 눈에 덜 띈다.
 * - Leffa는 어두운 상의와 바지를 한 덩어리로 보고 전신을 다시 그렸다.
 */
const BY_CATEGORY: Record<GarmentCategory, TryOnProvider> = {
  top: idmVtonProvider,
  bottom: fitditProvider,
};

export const splitProvider: TryOnProvider = {
  name: "hf-space",

  modelId() {
    return `${idmVtonProvider.modelId()} (상의) + ${fitditProvider.modelId()} (하의)`;
  },

  configured() {
    return idmVtonProvider.configured() && fitditProvider.configured();
  },

  supports() {
    return true;
  },

  run(input: TryOnInput): Promise<TryOnOutcome> {
    return BY_CATEGORY[input.category].run(input);
  },
};
