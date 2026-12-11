export type BackgroundRemovalResult = { url: string } | { error: string };

export interface BackgroundRemover {
  name: "hf-space" | "replicate";
  /** 공개적으로 접근 가능한 이미지 URL을 받아 배경을 지운 이미지 URL을 돌려준다. */
  remove(imageUrl: string): Promise<BackgroundRemovalResult>;
  configured(): boolean;
}
