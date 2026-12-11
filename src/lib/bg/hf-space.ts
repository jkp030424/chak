import { Client } from "@gradio/client";

import type { BackgroundRemovalResult, BackgroundRemover } from "./types";

// ZhengPeng7/BiRefNet_demo — MIT 라이선스, ZeroGPU.
// /URL 엔드포인트는 공개 URL 문자열을 그대로 받는다 (scripts/view-api.mjs로 확인).
const DEFAULT_SPACE = "ZhengPeng7/BiRefNet_demo";
const ENDPOINT = "/URL";
const WEIGHTS = "BiRefNet";
const RESOLUTION = "";

function fileUrl(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const url = (value as { url?: unknown }).url;
  return typeof url === "string" ? url : null;
}

export const hfSpaceRemover: BackgroundRemover = {
  name: "hf-space",

  configured() {
    return Boolean(process.env.HF_TOKEN);
  },

  async remove(imageUrl: string): Promise<BackgroundRemovalResult> {
    const token = process.env.HF_TOKEN;
    if (!token) return { error: "HF_TOKEN이 설정되지 않았습니다." };

    const space = process.env.HF_BG_SPACE ?? DEFAULT_SPACE;

    try {
      const app = await Client.connect(space, {
        token: token as `hf_${string}`,
      });
      const result = await app.predict(ENDPOINT, {
        images: imageUrl,
        resolution: RESOLUTION,
        weights_file: WEIGHTS,
      });

      // ImageSlider는 [원본, 배경 지운 결과] 순서의 튜플을 돌려준다.
      // 실제로 호출해 확인했다 (scripts/test-bg.mjs): 두 번째 이미지만 알파가 뚫려 있다.
      const data = result.data as unknown;
      const pair = Array.isArray(data) ? data[0] : null;
      const candidates = Array.isArray(pair) ? pair : [pair];

      for (let i = candidates.length - 1; i >= 0; i -= 1) {
        const url = fileUrl(candidates[i]);
        if (url) return { url };
      }

      return { error: "배경 제거 결과를 읽지 못했습니다." };
    } catch {
      return { error: "배경 제거 Space 호출에 실패했습니다." };
    }
  },
};
