// Leffa 진단: 실제로 전송되는 인자를 찍고, 결과·마스크·DensePose를 받아 저장한다.
// 사용: node scripts/diag-leffa.mjs <person-url> <garment-url> <out-dir> [garment_type] [model_type]
import { Client, handle_file } from "@gradio/client";
import { writeFile, mkdir } from "node:fs/promises";

const [personUrl, garmentUrl, outDir, garmentType = "upper_body", modelType = "viton_hd"] =
  process.argv.slice(2);
await mkdir(outDir, { recursive: true });

// 큐에 실제로 올라가는 본문을 가로채 찍는다 (이름→순서 매핑이 맞는지 보려고).
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input?.url ?? "";
  if (url.includes("/queue/join") && init?.body) {
    try {
      const body = JSON.parse(init.body);
      console.log("  전송된 data(순서대로):");
      body.data.forEach((v, i) => {
        const short = v && typeof v === "object" ? `{url: ${String(v.url).slice(0, 60)}…}` : JSON.stringify(v);
        console.log(`    [${i}] ${short}`);
      });
    } catch {}
  }
  return realFetch(input, init);
};

const app = await Client.connect("franciszzj/Leffa", { token: process.env.HF_TOKEN });

const args = {
  src_image_path: handle_file(personUrl),
  ref_image_path: handle_file(garmentUrl),
  ref_acceleration: false,
  step: 30,
  scale: 2.5,
  seed: 42,
  vt_model_type: modelType,
  vt_garment_type: garmentType,
  vt_repaint: false,
};
console.log("보낸 이름 인자:", JSON.stringify(
  Object.fromEntries(Object.entries(args).filter(([k]) => !k.endsWith("image_path"))), null, 0));

const t0 = Date.now();
const result = await app.predict("/leffa_predict_vt", args);
const ms = Date.now() - t0;
console.log(`걸린 시간: ${(ms / 1000).toFixed(1)}초`);

const names = ["result", "mask", "densepose"];
for (const [i, item] of result.data.entries()) {
  const url = typeof item === "string" ? item : item?.url;
  if (!url) { console.log(`  [${i}] ${names[i]}: 없음`); continue; }
  const res = await realFetch(url);
  const buf = Buffer.from(await res.arrayBuffer());
  const path = `${outDir}/${names[i] ?? i}.png`;
  await writeFile(path, buf);
  console.log(`  [${i}] ${names[i]} → ${path} (${buf.length} bytes)`);
}
