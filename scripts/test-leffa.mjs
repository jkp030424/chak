// Leffa Space가 상의/하의 둘 다 되는지 확인한다.
//   HF_TOKEN=... node scripts/test-leffa.mjs
import { Client, handle_file } from "@gradio/client";

const PERSON =
  "https://huggingface.co/spaces/yisol/IDM-VTON/resolve/main/example/human/00034_00.jpg";
const TOP =
  "https://huggingface.co/spaces/yisol/IDM-VTON/resolve/main/example/cloth/09163_00.jpg";
const BOTTOM = process.env.BOTTOM_IMAGE ?? TOP;

const app = await Client.connect("franciszzj/Leffa", { token: process.env.HF_TOKEN });

async function run(label, garment, modelType, garmentType) {
  const started = Date.now();
  try {
    const result = await app.predict("/leffa_predict_vt", {
      src_image_path: handle_file(PERSON),
      ref_image_path: handle_file(garment),
      ref_acceleration: false,
      step: 30,
      scale: 2.5,
      seed: 42,
      vt_model_type: modelType,
      vt_garment_type: garmentType,
      vt_repaint: false,
    });
    const first = result.data?.[0];
    console.log(`[${label}] ${Date.now() - started}ms  성공  url=${first?.url ? "있음" : "없음"}`);
    return first?.url ?? null;
  } catch (e) {
    console.log(`[${label}] ${Date.now() - started}ms  실패: ${String(e).slice(0, 200)}`);
    return null;
  }
}

const upper = await run("상의 viton_hd/upper_body", TOP, "viton_hd", "upper_body");
const lower = await run("하의 dress_code/lower_body", BOTTOM, "dress_code", "lower_body");

if (process.env.OUT_DIR) {
  const { writeFile } = await import("node:fs/promises");
  for (const [name, url] of [["leffa-upper", upper], ["leffa-lower", lower]]) {
    if (!url) continue;
    const res = await fetch(url);
    await writeFile(`${process.env.OUT_DIR}/${name}.png`, Buffer.from(await res.arrayBuffer()));
    console.log("저장:", name);
  }
}
