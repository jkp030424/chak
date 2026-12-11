import type { BackgroundRemovalResult, BackgroundRemover } from "./types";

// 대체 경로. REPLICATE_API_TOKEN이 있을 때만 쓴다 (유료).
const REPLICATE_API = "https://api.replicate.com/v1";
const DEFAULT_MODEL = "851-labs/background-remover";
const DEFAULT_INPUT_KEY = "image";

function pickOutputUrl(output: unknown): string | null {
  if (typeof output === "string") return output;
  if (Array.isArray(output)) {
    const first = output.find(
      (item) => typeof item === "string" && item.startsWith("http"),
    );
    return typeof first === "string" ? first : null;
  }
  if (output && typeof output === "object") {
    for (const value of Object.values(output)) {
      if (typeof value === "string" && value.startsWith("http")) return value;
    }
  }
  return null;
}

export const replicateRemover: BackgroundRemover = {
  name: "replicate",

  configured() {
    return Boolean(process.env.REPLICATE_API_TOKEN);
  },

  async remove(imageUrl: string): Promise<BackgroundRemovalResult> {
    const token = process.env.REPLICATE_API_TOKEN;
    if (!token) return { error: "REPLICATE_API_TOKEN이 설정되지 않았습니다." };

    const model = process.env.REPLICATE_BG_MODEL ?? DEFAULT_MODEL;
    const inputKey = process.env.REPLICATE_BG_INPUT_KEY ?? DEFAULT_INPUT_KEY;

    let response: Response;
    try {
      response = await fetch(`${REPLICATE_API}/models/${model}/predictions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Prefer: "wait=50",
        },
        body: JSON.stringify({ input: { [inputKey]: imageUrl } }),
      });
    } catch {
      return { error: "배경 제거 서버에 연결하지 못했습니다." };
    }

    if (!response.ok) {
      return { error: `배경 제거 요청이 거절되었습니다 (${response.status}).` };
    }

    const prediction = (await response.json()) as {
      status?: string;
      output?: unknown;
      error?: unknown;
    };

    if (prediction.error) return { error: "배경 제거에 실패했습니다." };
    if (prediction.status && prediction.status !== "succeeded") {
      return { error: "배경 제거가 제 시간에 끝나지 않았습니다." };
    }

    const url = pickOutputUrl(prediction.output);
    return url ? { url } : { error: "배경 제거 결과를 읽지 못했습니다." };
  },
};
