import test from 'node:test';
import assert from 'node:assert/strict';
process.env.SUPABASE_URL ||= 'https://example.supabase.co';
process.env.SUPABASE_KEY ||= 'test-key-not-for-production';
process.env.JWT_SECRET ||= 'search-tests-only-secret';
const { default: router } = await import('./searchRoutes.js');
const { supabase } = await import('../../config/supabase.js');
const { socialService } = await import('../../services/socialService.js');
const handler = path => router.stack.find(layer => layer.route?.path === path).route.stack.at(-1).handle;
const response = () => ({ code: 200, data: null, status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } });

test('hashtag suggestions preserve accents and treat prototype names as ordinary tags', async t => {
  t.mock.method(socialService, 'getGlobalFeed', async (_limit, _offset, viewer) => {
    assert.equal(viewer, 'member-1');
    return [{ content: '#Lomé #__proto__ #constructor' }, { content: '#lomé' }];
  });
  const res = response();
  await handler('/hashtags')({ query: {}, user: { userId: 'member-1', role: 'student' } }, res);
  assert.equal(res.code, 200);
  assert.deepEqual(res.data, [{ tag: 'lomé', count: 2 }, { tag: '__proto__', count: 1 }, { tag: 'constructor', count: 1 }]);
});

test('member suggestions search pseudos, hide suspended accounts and exclude private fields', async t => {
  const filters = [];
  t.mock.method(supabase, 'from', table => ({
    select() { return this; }, or(value) { filters.push(value); return this; }, ilike() { return this; }, eq() { return this; },
    async limit() { return { error: null, data: table === 'students' ? [
      { id: 'one', first_name: 'Claire', username: 'claire.photo', status: 'active', password_hash: 'secret' },
      { id: 'two', first_name: 'Suspended', status: 'suspended' },
    ] : [] }; },
  }));
  const res = response();
  await handler('/users')({ query: { q: 'claire.photo' } }, res);
  assert.equal(res.code, 200);
  assert.equal(res.data.length, 1);
  assert.equal(res.data[0].username, 'claire.photo');
  assert.equal(res.data[0].password_hash, undefined);
  assert.ok(filters[0].includes('settings->>username.ilike.%claire.photo%'));
});
