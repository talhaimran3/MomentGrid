import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomUUID } from 'node:crypto';

const flags = {
  gemini: 'GEMINI_FREE_TIER_CONFIRMED',
  groq: 'GROQ_FREE_TIER_CONFIRMED',
  openrouter: 'OPENROUTER_FREE_TIER_CONFIRMED',
  agnes: 'AGNES_FREE_TIER_CONFIRMED',
  requesty: 'REQUESTY_FREE_TIER_CONFIRMED',
  nvidia: 'NVIDIA_FREE_TIER_CONFIRMED',
  freellmapi: 'FREELLMAPI_FREE_ONLY_CONFIRMED'
};
const ids = Object.keys(flags);
const today = () => new Date().toISOString().slice(0, 10);
const keyName = id => id.toUpperCase() + '_API_KEY';
const has = value => typeof value === 'string' && value.trim() !== '';
const enabled = env => env.AI_PROVIDER_CONFIG_ENABLED === 'true';

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function encryptionKey(env) {
  const raw = env.AI_PROVIDER_CONFIG_KEY || '';
  const key = Buffer.from(raw, 'base64');
  if (key.length !== 32 || key.toString('base64') !== raw) fail(503, 'Configure a valid AI_PROVIDER_CONFIG_KEY on the backend and worker.');
  return key;
}

function encrypt(id, value, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from('momentgrid-ai-config:v1:' + id));
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), encrypted.toString('base64url')].join('.');
}

function decrypt(id, value, key) {
  try {
    const [version, iv, tag, encrypted, extra] = value.split('.');
    if (version !== 'v1' || extra !== undefined) throw new Error();
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'));
    decipher.setAAD(Buffer.from('momentgrid-ai-config:v1:' + id));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([decipher.update(Buffer.from(encrypted, 'base64url')), decipher.final()]).toString('utf8');
  } catch {
    fail(503, 'Stored AI credential cannot be decrypted. Check the encryption key.');
  }
}

function fingerprint(id, credential, key) {
  return createHmac('sha256', key).update('momentgrid-ai-confirmation:v1:' + id + ':').update(credential).digest('hex');
}

function effective(id, row, env, key) {
  const flag = flags[id];
  const source = row?.mode || 'environment';
  if (!['environment', 'stored', 'disabled'].includes(source)) fail(503, 'Invalid stored AI configuration.');
  let credential = '';
  if (source === 'stored') credential = decrypt(id, row.encryptedKey, key);
  if (source === 'environment') credential = env[keyName(id)] || '';
  const confirmedOn = row ? row.confirmedOn : env[flag + '_ON'];
  const confirmed = has(credential) && confirmedOn === today() && (row
    ? row.confirmedFingerprint === fingerprint(id, credential, key)
    : env[flag] === 'true');
  return { credential, source, confirmed, confirmedOn: confirmed ? confirmedOn : null };
}

async function database(db) {
  try { return db || (await import('../config/prisma.js')).default; }
  catch { fail(503, 'AI configuration storage unavailable. Check database and migrations.'); }
}

async function rows(db, where) {
  try { return await (await database(db)).aiProviderConfiguration.findMany({ where }); }
  catch { fail(503, 'AI configuration storage unavailable. Check database and migrations.'); }
}

// Reads a fresh configuration for each operation, including worker jobs.
// Opt-in avoids a database dependency for existing environment-only installs.
export async function resolveAIEnvironment(env = process.env, db, id) {
  if (!enabled(env) || (id && !ids.includes(id))) return env;
  const key = encryptionKey(env);
  const records = await rows(db, id ? { id } : { id: { in: ids } });
  const result = { ...env };
  for (const provider of id ? [id] : ids) {
    const state = effective(provider, records.find(row => row.id === provider), env, key);
    const flag = flags[provider];
    result[keyName(provider)] = state.credential;
    result[flag] = state.confirmed ? 'true' : 'false';
    result[flag + '_ON'] = state.confirmedOn || '';
  }
  return result;
}

export async function getAIConfiguration(env = process.env, db) {
  const managed = enabled(env);
  const key = managed ? encryptionKey(env) : null;
  const records = managed ? await rows(db, { id: { in: ids } }) : [];
  return {
    managed,
    utcDate: today(),
    providers: ids.map(id => {
      const row = records.find(item => item.id === id);
      const state = effective(id, row, env, key);
      return {
        id, source: state.source, hasCredential: has(state.credential),
        hasEnvironmentCredential: has(env[keyName(id)]),
        confirmed: state.confirmed, confirmedOn: state.confirmedOn,
        revision: row?.revision || null
      };
    })
  };
}

export async function updateAIConfiguration(id, body, env = process.env, db) {
  if (!ids.includes(id)) fail(400, 'Provider does not support UI credential management.');
  if (!enabled(env)) fail(503, 'Enable AI_PROVIDER_CONFIG_ENABLED to manage credentials.');
  const key = encryptionKey(env);
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).some(field => !['action', 'apiKey', 'confirmFree', 'revision'].includes(field)) ||
      !['save', 'confirm', 'disable', 'use-environment'].includes(body.action) ||
      !(body.revision === null || typeof body.revision === 'string')) fail(400, 'Invalid AI configuration request.');
  const { action, revision } = body;
  if (action !== 'save' && Object.hasOwn(body, 'apiKey')) fail(400, 'Unexpected API key.');
  if (action === 'confirm' && body.confirmFree !== true) fail(400, 'Explicit free-tier confirmation is required.');
  if (action !== 'confirm' && Object.hasOwn(body, 'confirmFree')) fail(400, 'Confirm free-tier access separately after changing credentials.');
  db = await database(db);
  const [row] = await rows(db, { id });
  if ((row?.revision || null) !== revision) fail(409, 'Configuration changed. Refresh before trying again.');
  let mode = row?.mode || 'environment';
  let encryptedKey = row?.encryptedKey || null;
  let confirmedOn = null;
  let confirmedFingerprint = null;
  if (action === 'save') {
    if (typeof body.apiKey !== 'string' || !/^[!-~]{1,2048}$/.test(body.apiKey)) fail(400, 'Enter a valid API key without spaces or line breaks.');
    mode = 'stored';
    encryptedKey = encrypt(id, body.apiKey, key);
  } else if (action === 'disable') {
    mode = 'disabled';
    encryptedKey = null;
  } else if (action === 'use-environment') {
    if (!has(env[keyName(id)])) fail(409, 'No environment credential is configured.');
    mode = 'environment';
    encryptedKey = null;
  } else {
    const state = effective(id, row, env, key);
    if (!has(state.credential)) fail(409, 'Configure a credential before confirming free-tier access.');
    confirmedOn = today();
    confirmedFingerprint = fingerprint(id, state.credential, key);
  }
  const data = { mode, encryptedKey, confirmedOn, confirmedFingerprint, revision: randomUUID() };
  try {
    if (!row) await db.aiProviderConfiguration.create({ data: { id, ...data } });
    else {
      const changed = await db.aiProviderConfiguration.updateMany({ where: { id, revision }, data });
      if (!changed.count) fail(409, 'Configuration changed. Refresh before trying again.');
    }
  } catch (error) {
    if (error.status === 409 || error.code === 'P2002') fail(409, 'Configuration changed. Refresh before trying again.');
    fail(503, 'Could not save AI configuration. Check database and migrations.');
  }
  return getAIConfiguration(env, db);
}
