import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { isAbsolute, extname, join } from 'node:path';
import { LIMITS, publicError, redactText, validVector } from './knowledge-safety.js';

const script = fileURLToPath(new URL('../../media-worker/knowledge/knowledge.py', import.meta.url));
function localPython(action, payload, timeout, provider = "onnx") {
  const onnx = provider === "onnx";
  return new Promise((resolve, reject) => {
    const env = { PATH: process.env.PATH, HOME: process.env.HOME, LANG: 'C.UTF-8',
      HF_HUB_OFFLINE: '1', TRANSFORMERS_OFFLINE: '1', TOKENIZERS_PARALLELISM: 'false',
      OMP_NUM_THREADS: '2', MKL_NUM_THREADS: '2', KNOWLEDGE_MODEL_DIR: (onnx ? process.env.KNOWLEDGE_ONNX_MODEL_DIR : process.env.KNOWLEDGE_MODEL_DIR) || '' };
    const executable = (onnx ? process.env.KNOWLEDGE_ONNX_PYTHON_PATH : process.env.KNOWLEDGE_PYTHON_PATH) || 'python3';
    const child = execFile(executable, [script, action], { env, timeout, maxBuffer: 12 * 1024 * 1024, killSignal: 'SIGKILL' }, (error, stdout) => {
      if (error) return reject(publicError(503, action === 'embed' ? 'Local embedding model unavailable.' : 'Document extraction failed. Check local Python and file format.'));
      try { resolve(JSON.parse(stdout)); } catch { reject(publicError(503, 'Local knowledge helper returned invalid output.')); }
    });
    child.stdin.on('error', () => {});
    child.stdin.end(JSON.stringify(payload));
  });
}
export function modelConfigured(provider = "onnx") {
  if (provider === "keyword") return false;
  const path = provider === "onnx" ? process.env.KNOWLEDGE_ONNX_MODEL_DIR : process.env.KNOWLEDGE_MODEL_DIR;
  if (!path || !isAbsolute(path)) return false;
  const files = provider === "onnx" ? ["model.onnx", "tokenizer.json"] : ["config.json", "model.safetensors"];
  return files.every(file => existsSync(join(path, file)));
}
let embeddingBusy = false;
export async function embedTexts(texts, provider = "onnx") {
  if (embeddingBusy || !modelConfigured(provider) || texts.length === 0 || texts.length > LIMITS.chunks) return null;
  embeddingBusy = true;
  try {
    const { vectors } = await localPython('embed', { texts, provider }, texts.length === 1 ? 15000 : 180000, provider);
    return Array.isArray(vectors) && vectors.length === texts.length && vectors.every(validVector) ? vectors : null;
  } catch { return null; } finally { embeddingBusy = false; }
}
export async function extractKnowledgeFile(name, base64) {
  const extension = extname(name).toLowerCase();
  if (!['.txt','.md','.csv','.json','.js','.jsx','.ts','.tsx','.py','.sql','.log','.srt','.vtt','.yaml','.yml','.pdf','.docx'].includes(extension)) throw publicError(400, 'File format not supported.');
  if (typeof base64 !== 'string' || base64.length > Math.ceil(LIMITS.fileBytes / 3) * 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) throw publicError(400, 'Upload limit is 512 KiB.');
  const raw = Buffer.from(base64, 'base64');
  if (raw.length > LIMITS.fileBytes || !raw.length) throw publicError(400, 'Upload limit is 512 KiB.');
  const text = ['.pdf','.docx'].includes(extension) ? (await localPython('extract', { extension, base64 }, 20000, process.env.KNOWLEDGE_ONNX_PYTHON_PATH ? 'onnx' : 'pytorch')).text
    : new TextDecoder('utf-8', { fatal: true }).decode(raw);
  const clean = redactText(text).trim();
  if (!clean) throw publicError(400, 'No readable text found. Scanned PDFs require OCR outside this app.');
  return clean.slice(0, LIMITS.textChars);
}
