import test from 'node:test';
import assert from 'node:assert/strict';
process.env.SUPABASE_URL ||= 'https://example.supabase.co';
process.env.SUPABASE_KEY ||= 'test-key';
const { assertMemberSession } = await import('./memberSessions.js');
const claims = { sid: 'session', userId: 'owner' };
const record = { id: 'session', member_id: 'owner', revoked_at: null, expires_at: new Date(Date.now() + 60000).toISOString(), last_seen_at: new Date().toISOString() };
const db = data => ({ from() { return { select() { return this; }, eq() { return this; }, async maybeSingle() { return { data }; } }; } });
test('active session belongs to the authenticated member', async () => {
  assert.equal((await assertMemberSession(claims, db(record))).id, 'session');
  await assert.rejects(assertMemberSession({ ...claims, userId: 'other' }, db(record)));
});
test('expired, revoked, missing and legacy sessions cannot authenticate', async () => {
  await assert.rejects(assertMemberSession(claims, db({ ...record, revoked_at: new Date().toISOString() })));
  await assert.rejects(assertMemberSession(claims, db({ ...record, expires_at: '2020-01-01' })));
  await assert.rejects(assertMemberSession(claims, db(null)));
  await assert.rejects(assertMemberSession({ userId: 'owner' }, db(record)));
});
