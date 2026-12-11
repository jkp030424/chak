import { Client, handle_file } from "@gradio/client";

import type { GarmentCategory, TryOnInput, TryOnOutcome, TryOnProvider } from "./types";

// 대체 경로: yisol/IDM-VTON (ZeroGPU). 상의만 되고 라이선스가 CC BY-NC-SA 4.0이라 기본값이 아니다.
// scripts/view-api.mjs로 확인한 /tryon 파라미터를 그대로 쓴다.
// 카테고리 입력이 없다. VITON-HD로 학습된 상의 전용 모델이다.
const DEFAULT_SPACE = "yisol/IDM-VTON";
const ENDPOINT = "/tryon";
const DENOISE_STEPS = 30;
const SEED = 42;

const DESCRIPTION: Record<GarmentCategory, string> = {
  top: "a top garment",
  bottom: "a bottom garment",
};

function fileUrl(value: unknown): string | null {
  if (typeof value === "string" && value.startsWith("http")) return value;
  if (value && typeof value === "object") {
    const url = (value as { url?: unknown }).url;
    if (typeof url === "string") return url;
  }
  return null;
}

export const idmVtonProvider: TryOnProvider = {
  name: "hf-space",

  modelId() {
    return process.env.HF_VTON_SPACE ?? DEFAULT_SPACE;
  },

  configured() {
    return Boolean(process.env.HF_TOKEN);
  },

  supports(category) {
    return category === "top";
  },

  async run(input: TryOnInput): Promise<TryOnOutcome> {
    const started = Date.now();
    const token = process.env.HF_TOKEN;

    if (!token) {
      return {
        status: "failed",
        error: "HF_TOKEN이 설정되지 않았습니다.",
        durationMs: Date.now() - started,
      };
    }

    if (!this.supports(input.category)) {
      return {
        status: "failed",
        error: "이 모델은 상의만 입힐 수 있습니다.",
        durationMs: Date.now() - started,
      };
    }

    try {
      const app = await Client.connect(this.modelId(), {
        token: token as `hf_${string}`,
      });

      const result = await app.predict(ENDPOINT, {
        dict: {
          background: handle_file(input.personImageUrl),
          layers: [],
          composite: null,
        },
        garm_img: handle_file(input.garmentImageUrl),
        garment_des: DESCRIPTION[input.category],
        is_checked: true, // 자동 마스킹
        is_checked_crop: false,
        denoise_steps: DENOISE_STEPS,
        seed: SEED,
      });

      // returns: [결과 이미지, 마스크 이미지]
      const data = result.data as unknown;
      const first = Array.isArray(data) ? data[0] : null;
      const url = fileUrl(first);

      if (!url) {
        return {
          status: "failed",
          error: "결과 이미지를 읽지 못했습니다.",
          durationMs: Date.now() - started,
        };
      }

      return { status: "done", imageUrl: url, durationMs: Date.now() - started };
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "생성에 실패했습니다.";
      return {
        status: "failed",
        error: message.slice(0, 300),
        durationMs: Date.now() - started,
      };
    }
  },
};
