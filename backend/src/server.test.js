import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_KEY = 'test-key-not-for-production';
process.env.JWT_SECRET = 'test-secret-not-for-production';
const { app } = await import('./server.js');

test('API sociale seule : bootstrap, routes privées et fonctionnalités retirées', async () => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const health = await fetch(`${base}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'OK' });
    for (const path of [
      '/api/referrals/me',
      '/api/referrals/rewards',
      '/api/social/explore?q=test',
      '/api/favorites/other/student',
      '/api/admin/dashboard',
      '/api/admin/moderation/reports',
      '/api/admin/audit',
    ]) {
      assert.equal((await fetch(base + path)).status, 401, path);
    }
    for (const path of [
      '/',
      '/api/gamification/stats/member/student',
      '/api/badges/member/student',
      '/api/stats/api-keys',
    ]) {
      assert.equal((await fetch(base + path)).status, 404, path);
    }
    assert.equal(
      (
        await fetch(base + '/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        })
      ).status,
      404
    );
    const invalid = await fetch(base + '/api/referrals/email-verification/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'invalid' }),
    });
    assert.equal(invalid.status, 400);
    assert.match((await invalid.json()).error, /invalide/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
