import { Client, handle_file } from "@gradio/client";

import { koreanVtonError } from "./errors";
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

/**
 * 이미지를 우리가 받아서 Space에 직접 올린다. signed URL을 그대로 넘기면
 * Space가 그 주소를 다시 받아와야 하는데, 그 방식으로 실패한 적이 있다
 * (docs/quality/README.md 7번).
 */
async function fetchImage(url: string): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`이미지를 가져오지 못했습니다 (${response.status})`);
  }
  return new Blob([await response.arrayBuffer()]);
}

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
    // HF_VTON_SPACE는 보지 않는다. Space마다 엔드포인트가 달라서,
    // 남아 있는 값이 엉뚱한 Space를 부르게 된다.
    return DEFAULT_SPACE;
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

      const [person, garment] = await Promise.all([
        fetchImage(input.personImageUrl),
        fetchImage(input.garmentImageUrl),
      ]);

      const result = await app.predict(ENDPOINT, {
        dict: {
          background: handle_file(person),
          layers: [],
          composite: handle_file(person),
        },
        garm_img: handle_file(garment),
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
      return {
        status: "failed",
        error: koreanVtonError(error),
        durationMs: Date.now() - started,
      };
    }
  },
};
