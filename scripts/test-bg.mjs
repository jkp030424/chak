// 배경 제거 Space의 출력 모양을 실제로 확인하는 스크립트.
//   HF_TOKEN=... OUT_DIR=/tmp node scripts/test-bg.mjs [이미지URL]
import { writeFile } from "node:fs/promises";
import { Client } from "@gradio/client";

const imageUrl =
  process.argv[2] ??
  "https://raw.githubusercontent.com/gradio-app/gradio/main/test/test_files/bus.png";

const app = await Client.connect("ZhengPeng7/BiRefNet_demo", {
  token: process.env.HF_TOKEN,
});
const started = Date.now();
const result = await app.predict("/URL", {
  images: imageUrl,
  resolution: "",
  weights_file: "BiRefNet",
});
console.log("걸린 시간:", Date.now() - started, "ms");

const pair = result.data[0];
console.log("튜플 길이:", pair.length, "(마지막 원소가 배경 제거 결과)");

if (process.env.OUT_DIR) {
  let i = 0;
  for (const item of pair) {
    const res = await fetch(item.url);
    const buf = Buffer.from(await res.arrayBuffer());
    await writeFile(`${process.env.OUT_DIR}/bg-${i}.png`, buf);
    console.log(`[${i}] ${buf.length} bytes`);
    i += 1;
  }
}
