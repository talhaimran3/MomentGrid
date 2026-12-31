import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { approvedVisionChain, extractRankingFrames, sampleTimes, parseClipAnalysis, parseRankingTitle, rankAnalysis } from '../src/services/ranking-analysis.js';
import { createAIService } from '../src/services/ai.js';

const clip = { id: 'clip', assetId: 'asset', start: 1, end: 5 };
const suggestion = { label: 'Big jump', caption: 'Watch the jump', observation: 'A person on a trampoline', reason: 'Clear subject', clarity: 80, interest: 90, story: 70, trimStart: 1.5, trimEnd: 4.5 };
test('validates visual evidence, scores, text bounds and source-relative cuts', () => {
  const result = parseClipAnalysis(JSON.stringify(suggestion), clip, 'video');
  assert.equal(result.score, 82);
  assert.equal(result.assetId, 'asset');
  assert.equal(result.trimStart, 1.5);
  for (const invalid of [{ clarity: 101 }, { label: 'x'.repeat(61) }, { caption: '' }, { trimStart: 0 }, { trimEnd: 6 }, { trimStart: 4.6 }, { observation: '' }]) {
    assert.throws(() => parseClipAnalysis(JSON.stringify({ ...suggestion, ...invalid }), clip, 'video'));
  }
  assert.throws(() => parseClipAnalysis(JSON.stringify(suggestion), clip, 'image'));
  assert.equal(parseRankingTitle('{"title":"Top trampoline jumps"}'), 'Top trampoline jumps');
  assert.throws(() => parseRankingTitle('{"title":""}'));
  assert.deepEqual(rankAnalysis([{ score: 12 }, { score: 90 }, { score: 30 }]).map(item => [item.score, item.rank]), [[90,1],[30,2],[12,3]]);
  assert.ok(sampleTimes(clip, 'video').every(time => time > clip.start && time < clip.end));
  assert.deepEqual(sampleTimes(clip, 'image'), [1]);
});

test('only saved explicit supported vision candidates are accepted', () => {
  const gemini = { provider: 'gemini', model: 'gemini-3.1-flash-lite', dailyTokenLimit: null, dailyRequestLimit: 5 };
  const groq = { provider: 'groq', model: 'text' };
  const policy = { chain: [gemini, groq] };
  assert.deepEqual(approvedVisionChain([gemini], policy), [gemini]);
  for (const chain of [[], [groq], [{ ...gemini, dailyRequestLimit: 20 }], [{ ...gemini, model: 'unknown' }]]) {
    assert.throws(() => approvedVisionChain(chain, policy), /saved free vision model/);
  }
});

const today = new Date().toISOString().slice(0, 10);
const image = Buffer.from([255, 216, 255, 217]);
const env = {
  GEMINI_API_KEY: 'test', GEMINI_FREE_TIER_CONFIRMED: 'true', GEMINI_FREE_TIER_CONFIRMED_ON: today,
  OPENROUTER_API_KEY: 'test', OPENROUTER_FREE_TIER_CONFIRMED: 'true', OPENROUTER_FREE_TIER_CONFIRMED_ON: today
};

test('Gemini uses inline JPEGs with existing live allowlist and daily confirmation', async () => {
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, options });
    if (options.method === 'GET') return Response.json({ models: [{ name: 'models/gemini-3.1-flash-lite', supportedGenerationMethods: ['generateContent'] }] });
    return Response.json({ candidates: [{ content: { parts: [{ text: 'observed' }] } }] });
  };
  const ai = createAIService(env, fetcher);
  assert.equal((await ai.listModels('gemini', 'vision')).length, 1);
  assert.equal((await ai.generateVisionDetailed('gemini', 'gemini-3.1-flash-lite', 'review', [image], 768)).output, 'observed');
  const body = JSON.parse(calls.at(-1).options.body);
  assert.deepEqual(body.contents[0].parts[1].inlineData, { mimeType: 'image/jpeg', data: image.toString('base64') });
  calls.length = 0;
  await assert.rejects(createAIService({ ...env, GEMINI_FREE_TIER_CONFIRMED_ON: '2000-01-01' }, fetcher)
    .generateVisionDetailed('gemini', 'gemini-3.1-flash-lite', 'review', [image], 768));
  assert.equal(calls.length, 0);
});

test('OpenRouter blocks non-vision, paid, funded and quota-exhausted image calls', async () => {
  let funded = false;
  let remaining = 5;
  const posts = [];
  const model = (id, inputs, pricing = { prompt: '0', completion: '0', image: '0' }) => ({
    id, pricing, architecture: { input_modalities: inputs, output_modalities: ['text'] }
  });
  const ai = createAIService(env, async (url, options) => {
    if (url.endsWith('/models')) return Response.json({ data: [
      model('vendor/vision:free', ['text', 'image']), model('vendor/text:free', ['text']),
      model('vendor/paid:free', ['text', 'image'], { prompt: '0', completion: '0', image: '1' })
    ] });
    if (url.endsWith('/key')) return Response.json({ data: { is_free_tier: !funded, free_model_daily_requests: { limit: 5, remaining } } });
    posts.push(JSON.parse(options.body));
    return Response.json({ choices: [{ message: { content: 'observed' } }] });
  });
  assert.deepEqual((await ai.listModels('openrouter', 'vision')).map(model => model.id), ['vendor/vision:free']);
  for (const id of ['vendor/text:free', 'vendor/paid:free']) {
    await assert.rejects(ai.generateVisionDetailed('openrouter', id, 'review', [image], 768));
  }
  funded = true;
  await assert.rejects(ai.generateVisionDetailed('openrouter', 'vendor/vision:free', 'review', [image], 768));
  funded = false; remaining = 0;
  await assert.rejects(ai.generateVisionDetailed('openrouter', 'vendor/vision:free', 'review', [image], 768));
  assert.equal(posts.length, 0);
  remaining = 5;
  await ai.generateVisionDetailed('openrouter', 'vendor/vision:free', 'review', [image], 768);
  assert.equal(posts.length, 1);
  assert.deepEqual(posts[0].provider, { allow_fallbacks: false, max_price: { prompt: 0, completion: 0, request: 0, image: 0 } });
  assert.equal(posts[0].messages[0].content[1].image_url.url, 'data:image/jpeg;base64,' + image.toString('base64'));
});

test('real FFmpeg extracts actual JPEG frames from video and image sources', { skip: process.env.TEST_FFMPEG !== '1' }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'momentgrid-ranking-test-'));
  try {
    execFileSync('ffmpeg', ['-v','error','-f','lavfi','-i','testsrc2=size=160x120:rate=30','-t','3','-c:v','libx264','-pix_fmt','yuv420p','-f','mp4',join(dir,'media-asset')]);
    execFileSync('ffmpeg', ['-v','error','-f','lavfi','-i','color=red:size=160x120','-frames:v','1','-threads','1','-f','image2','-vcodec','mjpeg',join(dir,'media-still')]);
    const sampled = await extractRankingFrames({ ...clip, start: 0, end: 3 }, { kind: 'video' }, dir);
    assert.equal(sampled.images.length, 5);
    assert.ok(sampled.images.every(frame => frame[0] === 255 && frame[1] === 216 && frame.length > 100));
    assert.notDeepEqual(sampled.images[0], sampled.images[4]);
    const still = await extractRankingFrames({ ...clip, assetId: 'still', start: 0, end: 3 }, { kind: 'image' }, dir);
    assert.equal(still.images.length, 1);
    assert.equal(still.images[0][0], 255);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('Groq accepts supported free Qwen vision with at most three sampled JPEGs', async () => {
  const posts = [];
  const config = { GROQ_API_KEY: 'test', GROQ_FREE_TIER_CONFIRMED: 'true', GROQ_FREE_TIER_CONFIRMED_ON: today };
  const ai = createAIService(config, async (url, options) => {
    if (url.endsWith('/models')) return Response.json({ data: [{ id: 'qwen/qwen3.8-27b' }, { id: 'openai/gpt-oss-20b' }] });
    posts.push(JSON.parse(options.body));
    return Response.json({ choices: [{ message: { content: 'observed' } }] });
  });
  assert.deepEqual((await ai.listModels('groq', 'vision')).map(model => model.id), ['qwen/qwen3.8-27b']);
  assert.equal(sampleTimes(clip, 'video', 3).length, 3);
  await assert.rejects(ai.generateVisionDetailed('groq', 'qwen/qwen3.8-27b', 'review', Array(4).fill(image), 768));
  await assert.rejects(ai.generateVisionDetailed('groq', 'openai/gpt-oss-20b', 'review', [image], 768));
  assert.equal(posts.length, 0);
  await ai.generateVisionDetailed('groq', 'qwen/qwen3.8-27b', 'review', Array(3).fill(image), 768);
  assert.equal(posts[0].messages[0].content.length, 4);
  assert.equal(posts[0].messages[0].content[1].image_url.url, 'data:image/jpeg;base64,' + image.toString('base64'));
});
