// Transkrypcja na urządzeniu: Whisper (transformers.js) w osobnym wątku.
import { pipeline, env, Tensor } from "./lib/transformers.min.js";

env.allowLocalModels = false;
// silnik ONNX z plików aplikacji (bez pobierania z internetu)
env.backends.onnx.wasm.wasmPaths = {
  mjs: new URL("lib/ort/ort-wasm-simd-threaded.asyncify.mjs", location.href).href,
  wasm: new URL("lib/ort/ort-wasm-simd-threaded.asyncify.wasm", location.href).href,
};

let asr = null;
let loaded = "";
let dev = "wasm";

async function gpuInfo() {
  try {
    const a = navigator.gpu && (await navigator.gpu.requestAdapter());
    return a ? { f16: a.features.has("shader-f16") } : null;
  } catch {
    return null;
  }
}

async function create(id, device, dtype, progress_callback) {
  return pipeline("automatic-speech-recognition", id, { device, dtype, progress_callback });
}

// big: duży model (large-v3-turbo) – wszędzie wagi 4-bitowe (ok. 500 MB zamiast ponad 1 GB w fp16),
// te same pliki dla karty graficznej i procesora, więc nieudana próba WebGPU nie pobiera drugiego zestawu
async function load(model, wantGpu, big) {
  const key = model + "|" + wantGpu;
  if (asr && loaded === key) return postMessage({ type: "ready", device: dev });
  if (asr) {
    await asr.dispose?.();
    asr = null;
  }
  const files = new Map();
  const progress = (p) => {
    if (p.status !== "progress" || !p.file || !p.total) return;
    files.set(p.file, [p.loaded, p.total]);
    let a = 0, b = 0;
    for (const [l, t] of files.values()) { a += l; b += t; }
    postMessage({ type: "progress", loaded: a, total: b });
  };
  const gpu = wantGpu ? await gpuInfo() : null;
  let device = "wasm";
  if (gpu) {
    try {
      const dtype = big ? "q4" : { encoder_model: gpu.f16 ? "fp16" : "fp32", decoder_model_merged: "q4" };
      asr = await create(model, "webgpu", dtype, progress);
      device = "webgpu";
    } catch (err) {
      postMessage({ type: "warn", message: "WebGPU: " + String(err?.message || err) });
    }
  }
  if (!asr) asr = await create(model, "wasm", big ? "q4" : "q8", progress);
  loaded = key;
  dev = device;
  postMessage({ type: "ready", device });
}

const LANGS = ["pl", "en", "ru"];

// Wykrywanie języka tylko spośród PL / EN / RU (bez tego biblioteka zakłada angielski i tłumaczy).
// Język poprzedniego fragmentu (hint) zostaje, chyba że inny wygrywa wyraźnie – mniej przeskoków na krótkich wtrąceniach.
async function detect(m, enc, hint) {
  const g = m.generation_config;
  const start = new Tensor("int64", BigInt64Array.from([BigInt(g.decoder_start_token_id)]), [1, 1]);
  const out = await m({ encoder_outputs: enc, decoder_input_ids: start });
  const v = out.logits.dims.at(-1), d = out.logits.data, o = d.length - v;
  const score = Object.fromEntries(LANGS.map((l) => [l, d[o + g.lang_to_id[`<|${l}|>`]]]));
  const best = LANGS.reduce((a, b) => (score[b] > score[a] ? b : a));
  return hint && score[best] - score[hint] < 1.5 ? hint : best;
}

async function run({ id, pcm, lang, hint }) {
  const t = performance.now();
  const m = asr.model;
  const { input_features } = await asr.processor(pcm);
  const { encoder_outputs: enc } = await m._prepare_encoder_decoder_kwargs_for_generation({
    inputs_tensor: input_features, model_inputs: { input_features }, model_input_name: "input_features", generation_config: m.generation_config,
  });
  const language = lang === "auto" ? await detect(m, enc, hint) : lang;
  const ids = await m.generate({ inputs: input_features, encoder_outputs: enc, language, task: "transcribe", no_repeat_ngram_size: 4 });
  const text = asr.tokenizer.batch_decode(ids, { skip_special_tokens: true })[0] || "";
  postMessage({ type: "text", id, text: text.trim(), lang: language, ms: performance.now() - t });
}

let chain = Promise.resolve();
onmessage = (e) => {
  const m = e.data;
  chain = chain
    .then(() => (m.type === "load" ? load(m.model, m.gpu, m.big) : run(m)))
    .catch((err) => postMessage({ type: "error", id: m.id, op: m.type, message: String(err?.message || err) }));
};
