import { Client, handle_file } from "@gradio/client";

import { koreanVtonError } from "./errors";
import type { GarmentCategory, TryOnInput, TryOnOutcome, TryOnProvider } from "./types";

// BoyuanJiang/FitDiT — ZeroGPU Space, CC BY-NC-SA 4.0 (비상업).
// Leffa는 검은 상의 + 남색 바지에서 마스크를 전신으로 잡아 바지·신발까지
// 바꿔 버렸다. FitDiT는 마스크를 따로 만들어 상체에만 적용한다.
// 비교 결과는 docs/quality/README.md에 있다.
const DEFAULT_SPACE = "BoyuanJiang/FitDiT";
const MASK_ENDPOINT = "/generate_mask";
const RUN_ENDPOINT = "/process";

const CATEGORY: Record<GarmentCategory, "Upper-body" | "Lower-body"> = {
  top: "Upper-body",
  bottom: "Lower-body",
};

/**
 * 상의 마스크를 아래로 얼마나 더 열어 둘지 (픽셀).
 *
 * FitDiT가 기본으로 잡는 상자는 허리 위에서 끊긴다. 그 안에만 그리니
 * 긴 티셔츠도 배꼽티처럼 잘려 나왔다. 80px 내리면 밑단이 엉덩이까지
 * 내려온다. 대신 마스크에 들어간 허리 부분은 다시 그려진다.
 *
 * 사람 사진을 768x1024로 맞춰 올리므로(src/lib/fit-photo.ts) 이 값은
 * 사진마다 달라지지 않는다.
 */
const TOP_OFFSET_BOTTOM = 80;

const STEPS = 20;
const SCALE = 2;
const SEED = 42;
const RESOLUTION = "768x1024";

interface FileRef {
  url?: string;
}

interface MaskEditorValue {
  background: FileRef;
  layers: FileRef[];
  composite: FileRef;
}

/**
 * 이미지를 우리가 받아서 Space에 직접 올린다.
 *
 * signed URL을 그대로 넘기면 Space가 그 주소를 다시 받아와야 하는데,
 * 상의 다음 하의를 입히는 두 번째 호출에서 `/process`가 그 방식으로는
 * 실패했다(`/generate_mask`는 됐다). 바이트를 올리면 안정적으로 되고,
 * 비공개 저장소 주소를 외부에 넘기지 않아도 된다.
 */
async function fetchImage(url: string): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`이미지를 가져오지 못했습니다 (${response.status})`);
  }
  return new Blob([await response.arrayBuffer()]);
}

function urlOf(value: unknown): string | null {
  if (typeof value === "string" && value.startsWith("http")) return value;
  if (value && typeof value === "object") {
    const url = (value as FileRef).url;
    if (typeof url === "string") return url;
    const image = (value as { image?: FileRef }).image;
    if (image && typeof image.url === "string") return image.url;
  }
  return null;
}

export const fitditProvider: TryOnProvider = {
  name: "hf-space",

  modelId() {
    // HF_VTON_SPACE는 일부러 보지 않는다. 그 변수는 Leffa 계열 Space를 바꿔 끼우려고
    // 둔 것이라, 남아 있으면 엔드포인트가 다른 Space를 부르게 된다.
    return DEFAULT_SPACE;
  },

  configured() {
    return Boolean(process.env.HF_TOKEN);
  },

  supports() {
    return true; // Upper-body / Lower-body 둘 다 있다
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

      const [person, garment] = await Promise.all([
        fetchImage(input.personImageUrl),
        fetchImage(input.garmentImageUrl),
      ]);

      // 1단계: 바꿀 영역(마스크)과 포즈를 만든다.
      const maskResult = await app.predict(MASK_ENDPOINT, {
        vton_img: handle_file(person),
        category: CATEGORY[input.category],
        offset_top: 0,
        offset_bottom: input.category === "top" ? TOP_OFFSET_BOTTOM : 0,
        offset_left: 0,
        offset_right: 0,
      });

      const [editor, pose] = maskResult.data as [MaskEditorValue, unknown];
      const layerUrl = urlOf(editor?.layers?.[0]);
      const backgroundUrl = urlOf(editor?.background);
      const compositeUrl = urlOf(editor?.composite);
      const poseUrl = urlOf(pose);

      if (!layerUrl || !backgroundUrl || !compositeUrl || !poseUrl) {
        return {
          status: "failed",
          error: "바꿀 부분을 잡지 못했습니다. 사진을 바꿔 다시 시도해 주세요.",
          durationMs: Date.now() - started,
        };
      }

      // 2단계: 그 마스크로 옷을 입힌다.
      // Space는 layers[0]의 알파 채널을 마스크로 읽으므로 받은 값을 그대로 돌려준다.
      const result = await app.predict(RUN_ENDPOINT, {
        vton_img: handle_file(person),
        garm_img: handle_file(garment),
        pre_mask: {
          background: handle_file(backgroundUrl),
          layers: [handle_file(layerUrl)],
          composite: handle_file(compositeUrl),
        },
        pose_image: handle_file(poseUrl),
        n_steps: STEPS,
        image_scale: SCALE,
        seed: SEED,
        num_images_per_prompt: 1,
        resolution: RESOLUTION,
      });

      const first = Array.isArray(result.data) ? result.data[0] : null;
      const url = urlOf(Array.isArray(first) ? first[0] : first);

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
