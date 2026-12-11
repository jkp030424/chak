import type { GarmentCategory } from "@/lib/garments";

export type { GarmentCategory };

export interface TryOnInput {
  /** 공개 접근 가능한 사람 사진 URL (짧은 만료의 signed URL) */
  personImageUrl: string;
  /** 공개 접근 가능한 옷 이미지 URL */
  garmentImageUrl: string;
  category: GarmentCategory;
}

export type TryOnOutcome =
  | { status: "done"; imageUrl: string; durationMs: number }
  | { status: "failed"; error: string; durationMs: number };

export interface TryOnProvider {
  /** tryons.provider에 기록한다 */
  name: "hf-space" | "replicate";
  /** tryons.model에 기록한다 (예: yisol/IDM-VTON) */
  modelId(): string;
  configured(): boolean;
  /** 이 제공자가 해당 종류를 입힐 수 있는지 */
  supports(category: GarmentCategory): boolean;
  /**
   * 한 번의 호출 안에서 생성을 끝낸다.
   * Gradio Space는 작업 id로 다시 붙을 수 없어서, 호출부가 백그라운드로 돌리고
   * 결과를 tryons 행에 기록한다.
   */
  run(input: TryOnInput): Promise<TryOnOutcome>;
}
