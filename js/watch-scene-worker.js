import {
  AutoProcessor, AutoTokenizer, CLIPTextModelWithProjection, CLIPVisionModelWithProjection, RawImage, env,
} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';

const model = 'Xenova/clip-vit-base-patch32';
const options = { revision: '6b7c523703ae26e39be4b03774966f8571c7f523', dtype: 'q8', device: 'wasm' };
const WEIGHTS_BYTES = 153_621_508;
const comparisons = [
  'a close-up of a face',
  'people standing or talking',
  'a person posing for a photograph',
  'an empty room or a landscape',
  'a title card or text on a screen',
];

env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;

let processor;
let vision;
let textVectors;

function unitVector(values) {
  const length = Math.hypot(...values) || 1;
  return Float32Array.from(values, value => value / length);
}

function embeddings(tensor) {
  const [count, size] = tensor.dims;
  return Array.from({ length: count }, (_, index) =>
    unitVector(tensor.data.subarray(index * size, (index + 1) * size)));
}

function dot(a, b) {
  return a.reduce((sum, value, index) => sum + value * b[index], 0);
}

async function prepare(target) {
  const downloaded = new Map();
  let lastPercent = -1;
  const progress_callback = event => {
    if (event.status !== 'progress' || !event.file?.endsWith('.onnx') || !Number.isFinite(event.loaded)) return;
    downloaded.set(event.file, event.loaded);
    const percent = Math.min(100, Math.floor([...downloaded.values()].reduce((total, bytes) =>
      total + bytes, 0) / WEIGHTS_BYTES * 100));
    if (percent !== lastPercent) {
      lastPercent = percent;
      self.postMessage({ percent });
    }
  };
  const [tokenizer, nextProcessor, language, nextVision] = await Promise.all([
    AutoTokenizer.from_pretrained(model, options),
    AutoProcessor.from_pretrained(model, options),
    CLIPTextModelWithProjection.from_pretrained(model, { ...options, progress_callback }),
    CLIPVisionModelWithProjection.from_pretrained(model, { ...options, progress_callback }),
  ]);
  try {
    const tokens = tokenizer([target, ...comparisons].map(label => 'A video frame showing ' + label), {
      padding: true,
      truncation: true,
      max_length: 77,
    });
    const result = await language(tokens);
    textVectors = embeddings(result.text_embeds);
  } finally {
    await language.dispose();
  }
  processor = nextProcessor;
  vision = nextVision;
}

async function score(frames, size) {
  const images = frames.map(buffer => {
    const rgba = new Uint8Array(buffer);
    const pixels = new Uint8Array(size * size * 3);
    for (let src = 0, dst = 0; src < rgba.length; src += 4, dst += 3) {
      pixels[dst] = rgba[src];
      pixels[dst + 1] = rgba[src + 1];
      pixels[dst + 2] = rgba[src + 2];
    }
    return new RawImage(pixels, size, size, 3);
  });
  const result = await vision(await processor(images));
  return embeddings(result.image_embeds).map(vector =>
    dot(vector, textVectors[0]) - Math.max(...textVectors.slice(1).map(label => dot(vector, label))));
}

self.onmessage = async ({ data }) => {
  try {
    const result = data.target !== undefined
      ? await prepare(data.target)
      : await score(data.frames, data.size);
    self.postMessage({ result });
  } catch {
    self.postMessage({ error: true });
  }
};
