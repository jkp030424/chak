import { Client, handle_file } from "@gradio/client";

import type { GarmentCategory, TryOnInput, TryOnOutcome, TryOnProvider } from "./types";

// franciszzj/Leffa — ZeroGPU Space, MIT 라이선스.
// scripts/view-api.mjs와 scripts/test-leffa.mjs로 확인한 /leffa_predict_vt를 쓴다.
// 상의(upper_body)와 하의(lower_body)를 모두 지원한다.
const DEFAULT_SPACE = "franciszzj/Leffa";
const ENDPOINT = "/leffa_predict_vt";
const STEP = 30;
const SCALE = 2.5;
const SEED = 42;

// viton_hd는 상의만 학습했다. 하의는 dress_code 쪽을 쓴다.
const MODEL_TYPE: Record<GarmentCategory, "viton_hd" | "dress_code"> = {
  top: "viton_hd",
  bottom: "dress_code",
};

const GARMENT_TYPE: Record<GarmentCategory, "upper_body" | "lower_body"> = {
  top: "upper_body",
  bottom: "lower_body",
};

function fileUrl(value: unknown): string | null {
  if (typeof value === "string" && value.startsWith("http")) return value;
  if (value && typeof value === "object") {
    const url = (value as { url?: unknown }).url;
    if (typeof url === "string") return url;
  }
  return null;
}

export const leffaProvider: TryOnProvider = {
  name: "hf-space",

  modelId() {
    return process.env.HF_VTON_SPACE ?? DEFAULT_SPACE;
  },

  configured() {
    return Boolean(process.env.HF_TOKEN);
  },

  supports() {
    return true; // 상의·하의 둘 다 된다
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

    try {
      const app = await Client.connect(this.modelId(), {
        token: token as `hf_${string}`,
      });

      const result = await app.predict(ENDPOINT, {
        src_image_path: handle_file(input.personImageUrl),
        ref_image_path: handle_file(input.garmentImageUrl),
        // 스키마에는 Literal['True','False']로 나오지만 실제로는 불리언을 받는다.
        ref_acceleration: false,
        step: STEP,
        scale: SCALE,
        seed: SEED,
        vt_model_type: MODEL_TYPE[input.category],
        vt_garment_type: GARMENT_TYPE[input.category],
        vt_repaint: false,
      });

      // returns: [결과 이미지, 마스크, DensePose]
      const data = result.data as unknown;
      const url = fileUrl(Array.isArray(data) ? data[0] : null);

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
