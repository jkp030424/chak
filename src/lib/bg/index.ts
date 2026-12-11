import { hfSpaceRemover } from "./hf-space";
import { replicateRemover } from "./replicate";
import type { BackgroundRemovalResult, BackgroundRemover } from "./types";

export type { BackgroundRemovalResult, BackgroundRemover };

/** 기본은 무료인 HF Space. BG_PROVIDER=replicate로 바꿔 끼운다. */
export function backgroundRemover(): BackgroundRemover {
  return process.env.BG_PROVIDER === "replicate"
    ? replicateRemover
    : hfSpaceRemover;
}

export function backgroundRemovalConfigured(): boolean {
  return backgroundRemover().configured();
}

export function removeBackground(
  imageUrl: string,
): Promise<BackgroundRemovalResult> {
  return backgroundRemover().remove(imageUrl);
}
