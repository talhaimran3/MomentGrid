import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

test('health shows backend liveness', async () => {
  const server = createApp().listen(0, '127.0.0.1');
  try {
    await new Promise((resolve, reject) => {
      if (server.listening) resolve();
      else {
        server.once('listening', resolve);
        server.once('error', reject);
      }
    });
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok', service: 'momentgrid-backend' });
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
