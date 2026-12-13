/**
 * 사람 사진을 768x1024(3:4)에 맞춰 흰 여백을 채운 JPEG으로 바꾼다.
 *
 * VTON Space들은 사람 사진을 768x1024로 맞춰 쓴다. 그런데 휴대폰으로 찍은
 * 세로 사진은 1:2.8처럼 훨씬 긴 경우가 있고, 그대로 보내면 포즈·사람 영역을
 * 잡는 단계에서 아예 실패한다(Leffa와 FitDiT 모두 같은 입력에서 깨졌다).
 * 올릴 때 한 번 맞춰 두면 저장된 사진과 생성에 쓰는 사진이 같아진다.
 */
export const FIT_WIDTH = 768;
export const FIT_HEIGHT = 1024;

export async function fitPersonPhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);

  try {
    // 이미 비율이 맞고 너무 크지도 않으면 그대로 둔다.
    const ratio = bitmap.width / bitmap.height;
    const target = FIT_WIDTH / FIT_HEIGHT;
    if (Math.abs(ratio - target) < 0.01 && bitmap.width <= FIT_WIDTH * 2) {
      return file;
    }

    const canvas = document.createElement("canvas");
    canvas.width = FIT_WIDTH;
    canvas.height = FIT_HEIGHT;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    // 남는 자리는 흰색으로 채운다 (Space가 쓰는 방식과 같다).
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, FIT_WIDTH, FIT_HEIGHT);

    const scale = Math.min(FIT_WIDTH / bitmap.width, FIT_HEIGHT / bitmap.height);
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    ctx.drawImage(
      bitmap,
      Math.round((FIT_WIDTH - width) / 2),
      Math.round((FIT_HEIGHT - height) / 2),
      width,
      height,
    );

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.92),
    );
    if (!blob) return file;

    return new File([blob], "front.jpg", { type: "image/jpeg" });
  } finally {
    bitmap.close();
  }
}
