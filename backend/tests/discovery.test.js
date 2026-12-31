import test from 'node:test';
import assert from 'node:assert/strict';
import { searchVideos } from '../src/services/research.js';
import { discoveryDay, discoveryDiagnostics, discoveryHistory, filterVideos, verifyVideo,
  reserveDiscovery, saveDiscoverySnapshots, purgeDiscovery, DISCOVERY_LIMIT } from '../src/services/discovery.js';

const now = new Date('2026-12-31T04:00:00Z');
const checkedAt = now.toISOString();
const video = (id, views, publishedAt = '2026-12-30T00:00:00Z') =>
  verifyVideo({ id, views, publishedAt, likes: '0', comments: null }, checkedAt);

test('disabled providers cannot contact any API, including when filters are valid', async () => {
  for (const platform of ['instagram', 'tiktok', 'unknown']) {
    await assert.rejects(searchVideos({ platform, query: 'trampoline' }, {}, async () => {
      assert.fail('Disabled provider contacted an API');
    }), /disabled|Unknown discovery/);
  }
  await assert.rejects(searchVideos({ query: 'trampoline', minimumViews: '-1' }, {}, async () => {
    assert.fail('Invalid filter contacted an API');
  }), /minimum views/);
});

test('official verification, minimum views, dates, duplicates and exact count sorting', () => {
  const videos = [
    video('a', '100000'), video('b', '9007199254740993'), video('b', '9007199254740993'),
    video('c', null), video('d', '99999'), video('e', '200000', '2026-12-01'),
    video('f', '400000', 'bad date'), video('g', '500000', '2027-01-01')
  ];
  const result = filterVideos(videos, { verifiedOnly: true, minimumViews: '100000' }, 7, 'viewCount', checkedAt);
  assert.deepEqual(result.map(row => row.id), ['b', 'a']);
  assert.equal(result[0].provider, 'YouTube Data API');
  assert.equal(result[0].views, '9007199254740993');
  assert.equal(result[0].comments, null);
  assert.equal(videos[3].verification, 'incomplete');
  assert.equal(filterVideos([videos[3]], { verifiedOnly: false, minimumViews: '0' }, 0, 'relevance', checkedAt).length, 1);
});

test('shared quota is reserved atomically and resets on Pacific day, not UTC', async () => {
  let requests = 0;
  const db = { discoveryQuota: {
    async createMany({ data, skipDuplicates }) { assert.equal(data[0].day, discoveryDay(now)); assert.equal(skipDuplicates, true); },
    async updateMany({ where, data }) {
      assert.equal(where.requests.lt, DISCOVERY_LIMIT);
      if (requests >= where.requests.lt) return { count: 0 };
      requests += data.requests.increment;
      return { count: 1 };
    }
  } };
  assert.equal(discoveryDay(now), '2026-12-30');
  assert.equal(discoveryDay(new Date('2026-12-31T08:00:00Z')), '2026-12-31');
  const results = await Promise.allSettled(Array.from({length: DISCOVERY_LIMIT + 2}, () => reserveDiscovery(db, now)));
  assert.equal(results.filter(row => row.status === 'fulfilled').length, DISCOVERY_LIMIT);
  assert.equal(results.filter(row => row.status === 'rejected' && row.reason.status === 429).length, 2);
});

test('history stores only verified raw statistics, scopes to owner and expires data', async () => {
  const db = { discoverySnapshot: {
    async createMany({data, skipDuplicates}) {
      assert.equal(skipDuplicates, true);
      assert.deepEqual(data, [{owner: 'owner', videoId: 'abcdefghijk', views: '100000', likes: '0', comments: null, checkedAt: now}]);
    },
    async findMany({where, take}) {
      assert.equal(where.owner, 'owner');
      assert.equal(where.videoId, 'abcdefghijk');
      assert.equal(where.checkedAt.gt.toISOString(), '2026-12-24T04:00:00.000Z');
      assert.equal(take, 50);
      return [];
    },
    async deleteMany({where}) {
      assert.equal(where.checkedAt.lte.toISOString(), '2026-12-24T04:00:00.000Z');
    }
  }, discoveryQuota: { async deleteMany({where}) { assert.equal(where.day.lt, '2026-12-23'); } } };
  await saveDiscoverySnapshots(db, 'owner', [video('abcdefghijk', '100000'), video('lmnopqrstuv', null)]);
  assert.deepEqual(await discoveryHistory(db, 'owner', 'abcdefghijk', now), []);
  await assert.rejects(discoveryHistory(db, 'owner', '../bad', now), /Invalid YouTube video ID/);
  await purgeDiscovery(db, now);
});

test('diagnostics do not equate configured credentials or missing attempts with healthy', async () => {
  const db = {
    youtubeConnection: { async findUnique() { return null; } },
    discoveryQuota: { async findUnique() { return null; } }
  };
  const status = await discoveryDiagnostics(db, {YOUTUBE_API_KEY: 'fake'}, now);
  assert.equal(status.providers[0].status, 'not-tested');
  assert.equal(status.providers[1].enabled, false);
  assert.equal(status.providers[2].enabled, false);
  assert.equal(status.limit, DISCOVERY_LIMIT);
  assert.equal(JSON.stringify(status).includes('fake'), false);
});

test('expired daily source data is removed without changing schedule settings', async () => {
  const { stripExpiredDailyDiscovery, purgeDailyDiscovery } = await import('../src/services/discovery.js');
  const fresh = { config: { approved: true }, discovery: [{id: 'video'}], discoveredAt: '2026-12-30T00:00:00Z' };
  const expired = { ...fresh, discoveredAt: '2026-12-01T00:00:00Z' };
  assert.equal(stripExpiredDailyDiscovery(fresh, now), fresh);
  assert.deepEqual(stripExpiredDailyDiscovery(expired, now), { config: { approved: true } });
  let updates = 0;
  await purgeDailyDiscovery({ studioJob: {
    async findMany() { return [{id: 'fresh', result: fresh}, {id: 'expired', result: expired}]; },
    async updateMany({where, data}) {
      updates++;
      assert.equal(where.id, 'expired');
      assert.equal(where.result.equals, expired);
      assert.deepEqual(data.result, { config: { approved: true } });
    }
  } }, now);
  assert.equal(updates, 1);
});
