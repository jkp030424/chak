export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ACCEPT_ATTRIBUTE = ACCEPTED_IMAGE_TYPES.join(",");

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/** 받아들일 수 없는 파일이면 한국어 이유를, 괜찮으면 null을 돌려준다. */
export function imageRejectionReason(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type as never)) {
    return "JPG, PNG, WEBP 이미지만 올릴 수 있습니다.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "이미지가 너무 큽니다. 10MB 이하로 올려 주세요.";
  }
  return null;
}

export function extensionFor(file: File): string {
  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  return "jpg";
}
