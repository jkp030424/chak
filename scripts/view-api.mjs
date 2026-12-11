import { Client } from "@gradio/client";

const space = process.argv[2];
const token = process.env.HF_TOKEN;

const app = await Client.connect(space, token ? { hf_token: token } : {});
const api = await app.view_api();
console.log(JSON.stringify(api, null, 2));
