import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_KEY = 'test-key-not-for-production';
process.env.JWT_SECRET = 'test-secret-not-for-production';

const { app } = await import('../../server.js');
const { setMemberDb } = await import('../member/db.js');
const { createMemberDb, addStudent } = await import('../../test-support/memberFixture.js');
const { issueMemberToken } = await import('../member/sessions.js');
const { appels, lives } = await import('./rtcRoutes.js');

const { db, client } = await createMemberDb();
setMemberDb(client);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => { server.close(); for (const a of appels.values()) clearTimeout(a.minuterie); appels.clear(); lives.clear(); });

const fakeReq = { headers: { 'user-agent': 'Mozilla/5.0 Chrome/120.0' }, ip: '127.0.0.1' };
async function member(first) {
  const id = await addStudent(db, { first });
  return { id, token: await issueMemberToken(fakeReq, { id, email: `${id}@exemple.test` }) };
}
async function call(token, method, path, body) {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}
const suit = (a, b) => db.query('INSERT INTO social_follows(follower_id, following_id) VALUES($1,$2)', [a.id, b.id]);
async function conversation(...ms) {
  const c = (await db.query('INSERT INTO conversations DEFAULT VALUES RETURNING id')).rows[0].id;
  for (const m of ms) await db.query('INSERT INTO conversation_participants(conversation_id, user_id) VALUES($1,$2)', [c, m.id]);
  return c;
}

test('appel en tête-à-tête : abonnement mutuel obligatoire', async () => {
  const a = await member('Ama'); const b = await member('Kofi');
  const conv = await conversation(a, b);
  await suit(a, b);
  const refus = await call(a.token, 'POST', '/api/rtc/calls', { conversationId: conv, kind: 'audio' });
  assert.equal(refus.status, 403);
  assert.match(refus.body.error, /mutuellement/);
  await suit(b, a);
  const ok = await call(a.token, 'POST', '/api/rtc/calls', { conversationId: conv, kind: 'video' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.call.kind, 'video');
  await call(a.token, 'POST', `/api/rtc/calls/${ok.body.call.id}/leave`, {});
});

test('inviter un abonné mutuel dans un appel en cours', async () => {
  const a = await member('Ama'); const b = await member('Kofi'); const c = await member('Yawa'); const d = await member('Léo');
  for (const [x, y] of [[a, b], [b, a], [a, c], [c, a], [a, d]]) await suit(x, y);
  const conv = await conversation(a, b);
  const appel = (await call(a.token, 'POST', '/api/rtc/calls', { conversationId: conv, kind: 'audio' })).body.call;
  assert.equal((await call(b.token, 'POST', `/api/rtc/calls/${appel.id}/accept`, {})).status, 200);

  const liste = await call(a.token, 'GET', '/api/rtc/mutuals');
  assert.deepEqual(liste.body.map((p) => p.name).sort(), ['Kofi Mensah', 'Yawa Mensah']);
  assert.equal((await call(a.token, 'POST', `/api/rtc/calls/${appel.id}/invite`, { memberId: d.id })).status, 403);
  assert.equal((await call(d.token, 'POST', `/api/rtc/calls/${appel.id}/invite`, { memberId: c.id })).status, 403);
  assert.equal((await call(a.token, 'POST', `/api/rtc/calls/${appel.id}/invite`, { memberId: b.id })).status, 409);
  const inv = await call(a.token, 'POST', `/api/rtc/calls/${appel.id}/invite`, { memberId: c.id });
  assert.equal(inv.status, 200);
  assert.deepEqual(inv.body.call.invited, [c.id]);
  const rejoint = await call(c.token, 'POST', `/api/rtc/calls/${appel.id}/accept`, {});
  assert.equal(rejoint.status, 200);
  assert.equal(rejoint.body.peers.length, 2);
  // Un départ ne coupe pas l'appel à trois.
  await call(b.token, 'POST', `/api/rtc/calls/${appel.id}/leave`, {});
  assert.ok(appels.has(appel.id));
  await call(c.token, 'POST', `/api/rtc/calls/${appel.id}/leave`, {});
  assert.ok(!appels.has(appel.id));
});

test('live : commentaires gardés, demande de participation, invité accepté puis retiré', async () => {
  const h = await member('Ama'); const v = await member('Kofi'); const w = await member('Yawa');
  const live = (await call(h.token, 'POST', '/api/rtc/lives', { title: 'Soirée' })).body.live;
  assert.equal((await call(v.token, 'POST', `/api/rtc/lives/${live.id}/join`, {})).status, 200);
  await call(v.token, 'POST', `/api/rtc/lives/${live.id}/comment`, { text: 'Bonsoir !' });
  const vu = await call(w.token, 'POST', `/api/rtc/lives/${live.id}/join`, {});
  assert.equal(vu.body.comments[0].text, 'Bonsoir !');
  assert.equal((await call(w.token, 'GET', `/api/rtc/lives/${live.id}/comments`)).body.length, 1);

  assert.equal((await call(v.token, 'POST', `/api/rtc/lives/${live.id}/guests/${w.id}`, { accept: true })).status, 403);
  assert.equal((await call(v.token, 'POST', `/api/rtc/lives/${live.id}/request`, {})).status, 200);
  const ok = await call(h.token, 'POST', `/api/rtc/lives/${live.id}/guests/${v.id}`, { accept: true });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.guests[0].id, v.id);
  assert.equal((await call(w.token, 'POST', `/api/rtc/lives/${live.id}/request`, {})).status, 200);
  assert.equal((await call(h.token, 'POST', `/api/rtc/lives/${live.id}/guests/${w.id}`, { accept: false })).status, 200);
  assert.equal(lives.get(live.id).guests.size, 1);
  assert.equal((await call(h.token, 'POST', `/api/rtc/lives/${live.id}/guests/${v.id}/leave`, {})).status, 200);
  assert.equal(lives.get(live.id).guests.size, 0);
  await call(h.token, 'POST', `/api/rtc/lives/${live.id}/end`, {});
});
