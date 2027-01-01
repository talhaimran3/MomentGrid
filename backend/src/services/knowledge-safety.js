import { createHash } from 'node:crypto';

export const LIMITS = Object.freeze({ documents: 20, fileBytes: 512 * 1024, textChars: 30000,
  repoFileBytes: 512 * 1024, repoBytes: 12 * 1024 * 1024, repoChunks: 16000, chunks: 600, chunkChars: 850, resultCount: 8, refreshMinutes: 15 });
export const EMBEDDING_PROVIDERS = Object.freeze(["onnx", "pytorch", "keyword"]);
export const defaultKnowledgeSettings = Object.freeze({ enabled: false, repository: true, uploads: true,
  activity: true, memory: true, shareContext: false, allowRefresh: false, dailyRefresh: false, embeddingProvider: "onnx" });
export const digest = value => createHash('sha256').update(value).digest('hex');
export function publicError(status, message) { return Object.assign(new Error(message), { status }); }

export function redactText(value) {
  return String(value ?? '')
    .replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?-----END [^-]*PRIVATE KEY-----/g, '[private key removed]')
    .replace(/https?:\/\/[^\s"'<>\x60]+|postgres(?:ql)?:\/\/[^\s"'<>]+|redis(?:s)?:\/\/[^\s"'<>]+/gi, '[URL removed]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[email removed]')
    .replace(/\b(?:bearer|basic)\s+[A-Za-z0-9._~+/=-]+/gi, '[authorization removed]')
    .replace(/\b(?:gh[pousr]_|github_pat_|sk-|AIza|xox[baprs]-)[A-Za-z0-9_-]{12,}/g, '[token removed]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[token removed]')
    .replace(/(?:["']?[\w.-]*(?:secret|password|passwd|api[_-]?key|access[_-]?token|refresh[_-]?token|private[_-]?key|authorization|cookie|session[_-]?id|credential)[\w.-]*["']?\s*[:=])[^\r\n]*/gi, '[sensitive assignment removed]')
    .replace(/\b[A-Za-z0-9_+/=]{40,}\b/g, '[long identifier removed]')
    .replace(/\u0000/g, '');
}
export function redactPayload(value, depth = 0) {
  if (depth > 7) return '[nested data omitted]';
  if (typeof value === 'string') return redactText(value).slice(0, 5000);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.slice(0, 120).map(item => redactPayload(item, depth + 1));
  if (value && typeof value === 'object') {
    const safe = {};
    for (const [key, item] of Object.entries(value).slice(0, 100)) {
      if (/secret|password|(?:access|refresh|session|auth|bearer)[_-]?token|^token$|credential|cookie|authorization|encrypted|storagekey|email/i.test(key)) continue;
      safe[key] = redactPayload(item, depth + 1);
    }
    return safe;
  }
  return typeof value === 'bigint' ? String(value) : value;
}

export function allowedRepositoryPath(path) {
  if (typeof path !== 'string' || redactText(path)!==path || /[\x00-\x1f\x7f]/.test(path) || path.includes('\\') || path.includes('\0') || path.split('/').some(part => part === '..' || part.startsWith('.'))) return false;
  if (/(?:^|\/)(?:node_modules|dist|build|coverage|uploads?|vendor|\.git)(?:\/|$)/i.test(path)) return false;
  if (/(?:secret|credential|password|session|\.env|\.pem|\.key|\.p12|lock\.)/i.test(path)) return false;
  if (!/^(?:README(?:\.[a-z]+)?$|AGENTS\.md$|package\.json$|compose\.ya?ml$|(?:backend|frontend)\/(?:package\.json|vite\.config\.[a-z]+)$|docs\/|backend\/(?:src|scripts|tests|prisma|media-worker)\/|frontend\/(?:src|tests)\/|github-workspace\/)/i.test(path)) return false;
  return /\.(?:md|txt|js|jsx|mjs|cjs|ts|tsx|py|prisma|sql|css|json|yaml|yml|sh)$/i.test(path);
}
export function splitKnowledge(text) {
  const clean = redactText(text).trim();
  const parts = [];
  for (let start = 0; start < clean.length;) {
    let end = Math.min(start + LIMITS.chunkChars, clean.length);
    const newline = clean.lastIndexOf('\n', end);
    if (end < clean.length && newline > start + 450) end = newline;
    const part = clean.slice(start, end).trim();
    if (part) parts.push(part);
    if (end === clean.length) break;
    start = Math.max(start + 1, end - 80);
  }
  return parts;
}
export function makeChunks(owner, documents) {
  const sources = documents.map(doc => ({ ...doc, parts: splitKnowledge(doc.content) }));
  const rows = [];
  // Round-robin so one long file cannot consume the whole workspace allowance.
  for (let part = 0; rows.length < LIMITS.chunks; part++) {
    let found = false;
    for (const source of sources) {
      if (!source.parts[part]) continue;
      found = true;
      rows.push({ id: digest(owner + ':' + source.id + ':' + part), owner, sourceId: source.id,
        kind: source.kind, title: redactText(source.title).slice(0, 160),
        sourceRef: (['activity','memory'].includes(source.kind) && /^[a-z]+:[a-zA-Z0-9_-]+$/.test(source.sourceRef || '') ? source.sourceRef : redactText(source.sourceRef || source.title)).slice(0, 240), part: part + 1, text: source.parts[part] });
      if (rows.length >= LIMITS.chunks) break;
    }
    if (!found) break;
  }
  return rows;
}
export function validVector(value) {
  return Array.isArray(value) && value.length === 384 && value.every(n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1.001)
    && value.some(n => n !== 0);
}
export function lexicalTerms(query) {
  const words = redactText(query).replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/_/g,' ').toLowerCase().match(/[a-z0-9]{2,40}/g) || [];
  const ignored = new Set(['what','why','how','can','you','the','and','for','with','this','that','from','my','me','is','are','to','in','of','please','about','tell','which','source','sources','file','files','control','code','implementation','provide','specific','identify']);
  return [...new Set(words.filter(word => !ignored.has(word)))].slice(0, 12).join(' | ');
}
export function explicitRefreshIntent(message) {
  return /^(?:please\s+)?(?:refresh|reindex|sync)\s+(?:(?:my|the)\s+)?knowledge\s+(?:index|base)[.!]?$/i.test(String(message).trim());
}
