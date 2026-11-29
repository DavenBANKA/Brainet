import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
process.env.SUPABASE_URL ||= 'http://localhost:54321';
process.env.SUPABASE_KEY ||= 'cle-de-test';
const { ouvrirFlux, publish } = await import('./realtime.js');

function connexion() {
  const req = new EventEmitter();
  const morceaux = [];
  const res = { status() { return this; }, set() { return this; }, flushHeaders() {}, write: (m) => morceaux.push(m) };
  return { req, res, morceaux, texte: () => morceaux.join('') };
}

test('SSE : un membre reçoit ses événements, pas ceux des autres ; la console reçoit les siens', async () => {
  delete process.env.DATABASE_URL;
  const a = connexion(), b = connexion(), admin = connexion();
  await ouvrirFlux(a.req, a.res, { keys: ['alice'] });
  await ouvrirFlux(b.req, b.res, { keys: ['bob'] });
  await ouvrirFlux(admin.req, admin.res, { keys: ['root'], admin: true });
  publish({ type: 'message:new', to: ['alice'], data: { conversationId: 'c1' } });
  publish({ type: 'admin:report', audience: 'admins', data: { id: 'r1' } });
  publish({ type: 'post:counts', audience: 'all', data: { id: 'p1', likes_count: 3 } });
  assert.match(a.texte(), /event: ready/);
  assert.match(a.texte(), /event: message:new\ndata: {"conversationId":"c1"}/);
  assert.doesNotMatch(b.texte(), /message:new/);
  assert.doesNotMatch(a.texte(), /admin:report/);
  assert.match(admin.texte(), /admin:report/);
  assert.match(b.texte(), /post:counts/);
  assert.match(admin.texte(), /post:counts/);
  a.req.emit('close'); b.req.emit('close'); admin.req.emit('close');
  publish({ type: 'message:new', to: ['alice'], data: {} });
  assert.equal((a.texte().match(/message:new/g) || []).length, 1);
});
