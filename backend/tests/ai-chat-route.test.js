import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import { createAIRouter } from '../src/routes/ai.routes.js';

test('AI assistant conversations require authentication, CSRF and explicit data-sharing consent', async t => {
  const secret = 'assistant-route-test-secret-long-enough';
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;
  // requireAuth only accepts addresses in the private workspace allowlist.
  const owner = 'talhatlh3@gmail.com';
  const threads = [];
  const db = {
    aiChatThread: {
      async findMany({ where }) { return threads.filter(thread => thread.owner === where.owner); },
      async count({ where }) { return threads.filter(thread => thread.owner === where.owner).length; },
      async create({ data, select }) {
        const thread = { ...data, createdAt: new Date(), updatedAt: new Date() };
        threads.push(thread);
        return select ? Object.fromEntries(Object.keys(select).filter(key => select[key] === true).map(key => [key, thread[key]])) : thread;
      },
      async findFirst({ where }) { return threads.find(thread => thread.id === where.id && thread.owner === where.owner) || null; },
      async deleteMany({ where }) {
        const index = threads.findIndex(thread => thread.id === where.id && thread.owner === where.owner);
        if (index < 0) return { count: 0 };
        threads.splice(index, 1);
        return { count: 1 };
      }
    }
  };
  const app = express();
  app.use(express.json());
  app.use('/api/ai', createAIRouter({}, { async listModels() { return []; } }, db));
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  });
  await new Promise(resolve => server.once('listening', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/ai';
  const session = jwt.sign({ sub: 'owner', email: owner }, secret, { issuer: 'momentgrid', audience: 'momentgrid-app' });
  const cookie = 'mg_session=' + session;
  const token = createHmac('sha256', secret).update('ai-test:' + session).digest('hex');
  const headers = { Cookie: cookie, 'Content-Type': 'application/json', 'X-MomentGrid-AI': token };

  assert.equal((await fetch(url + '/conversations')).status, 401);
  assert.equal((await fetch(url + '/conversations', {
    method: 'POST', headers, body: JSON.stringify({ provider: 'gemini', model: 'gemini-3.1-flash-lite' })
  })).status, 400);

  const created = await fetch(url + '/conversations', {
    method: 'POST', headers,
    body: JSON.stringify({ provider: 'gemini', model: 'gemini-3.1-flash-lite', consent: true })
  });
  assert.equal(created.status, 201);
  const { conversation } = await created.json();
  assert.equal(conversation.consentedProvider, 'gemini');
  assert.ok(conversation.consentedAt);
  assert.equal('owner' in conversation, false);

  const switchedWithoutConsent = await fetch(url + '/conversations/' + conversation.id + '/messages', {
    method: 'POST', headers,
    body: JSON.stringify({ message: 'Check my projects', provider: 'groq', model: 'openai/gpt-oss-20b' })
  });
  assert.equal(switchedWithoutConsent.status, 400, 'changing providers requires fresh consent');

  assert.equal((await fetch(url + '/conversations', { headers })).status, 200);
  assert.equal((await fetch(url + '/conversations/not-this-users-thread', { headers })).status, 404);
  const invalidDelete = await fetch(url + '/conversations/' + conversation.id, {
    method: 'DELETE', headers: { ...headers, 'X-MomentGrid-AI': 'invalid-token' }
  });
  assert.equal(invalidDelete.status, 403, 'DELETE still rejects an invalid CSRF token');

  assert.equal((await fetch(url + '/conversations/' + conversation.id, {
    method: 'DELETE', headers
  })).status, 200);
});
