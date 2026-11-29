import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { once } from 'node:events';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_KEY = 'test-key-not-for-production';
process.env.JWT_SECRET = 'test-secret-not-for-production';

const { parseDuration, parsePagination, parsePeriod, requireText } = await import('./validation.js');
const { createMemoryStore, setAdminStore, loginLimiter, resetLimiter } = await import('./security.js');
const { captureMail } = await import('../../platform/mailer.js');
const { analyticsToCsv } = await import('./routes.js');
const { app } = await import('../../server.js');

const PASSWORD = 'Correct-Horse-42';
const hash = await bcrypt.hash(PASSWORD, 4);
const ADMINS = {
  super: { id: '00000000-0000-4000-8000-000000000001', email: 'admin@example.test', name: 'Admin', role: 'super_admin', password_hash: hash, rules_accepted_at: '2026-01-01T00:00:00Z' },
  analyst: { id: '00000000-0000-4000-8000-000000000002', email: 'analyst@example.test', name: 'Analyste', role: 'analyst', password_hash: hash },
  suspended: { id: '00000000-0000-4000-8000-000000000003', email: 'suspendu@example.test', name: 'Suspendu', role: 'moderator', status: 'suspended', password_hash: hash },
  mfa: { id: '00000000-0000-4000-8000-000000000004', email: 'mfa@example.test', name: 'Double', role: 'moderator', mfa_enabled: true, password_hash: hash },
};

let store;
let outbox;
let base;
let server;

test.before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}/api/admin`;
});
test.after(async () => {
  setAdminStore(null);
  await new Promise((resolve) => server.close(resolve));
});
test.beforeEach(() => {
  store = createMemoryStore({ admins: Object.values(ADMINS).map((a) => ({ ...a })) });
  setAdminStore(store);
  outbox = captureMail();
  loginLimiter.clear();
  resetLimiter.clear();
});

const post = (path, body, token) => fetch(base + path, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  body: JSON.stringify(body),
});
const get = (path, token) => fetch(base + path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
async function login(email) {
  const response = await post('/auth/login', { email, password: PASSWORD });
  assert.equal(response.status, 200);
  return (await response.json()).token;
}

test('validation admin : périodes, pagination et décisions temporaires', () => {
  assert.equal(parsePeriod('24h').key, '24h');
  assert.throws(() => parsePeriod('2d'), /Période invalide/);
  assert.deepEqual(parsePagination({ limit: '999', offset: '-2' }), { limit: 100, offset: 0 });
  assert.equal(parseDuration('24'), 24);
  assert.equal(parseDuration(''), null);
  assert.throws(() => parseDuration('-1'), /Durée temporaire invalide/);
  assert.equal(requireText('  motif  ', 'Motif'), 'motif');
  assert.throws(() => requireText(' ', 'Motif'), /Motif requis/);
});

test('connexion : identifiants faux puis blocage après 5 tentatives', async () => {
  for (let i = 0; i < 5; i += 1) {
    const response = await post('/auth/login', { email: 'admin@example.test', password: 'faux' });
    assert.equal(response.status, 401);
    assert.equal((await response.json()).code, 'ADMIN_LOGIN_INVALID');
  }
  const locked = await post('/auth/login', { email: 'admin@example.test', password: PASSWORD });
  assert.equal(locked.status, 429);
  assert.equal((await locked.json()).code, 'ADMIN_LOGIN_LOCKED');
});

test('connexion : un compte suspendu reçoit un code dédié, jamais un jeton', async () => {
  const response = await post('/auth/login', { email: 'suspendu@example.test', password: PASSWORD });
  assert.equal(response.status, 403);
  const body = await response.json();
  assert.equal(body.code, 'ACCOUNT_SUSPENDED');
  assert.equal(body.token, undefined);
});

test('session : un jeton sans session et une session révoquée sont refusés', async () => {
  const forged = jwt.sign({ userId: ADMINS.super.id, role: 'super_admin', admin: true }, process.env.JWT_SECRET, { expiresIn: '5m' });
  assert.equal((await get('/me', forged)).status, 401);
  const token = await login('admin@example.test');
  const sessions = await get('/settings/sessions', token);
  assert.equal(sessions.status, 200);
  assert.equal((await sessions.json()).sessions[0].current, true);
  assert.equal((await post('/auth/logout', {}, token)).status, 200);
  const after = await get('/settings/sessions', token);
  assert.equal(after.status, 401);
  assert.equal((await after.json()).code, 'SESSION_CLOSED');
});

test('session : une suspension en base coupe l’accès malgré un jeton valide', async () => {
  const token = await login('analyst@example.test');
  assert.equal((await get('/settings/sessions', token)).status, 200);
  store.db.admins.find((a) => a.id === ADMINS.analyst.id).status = 'suspended';
  setAdminStore(store); // vide le cache de session comme le ferait la route de changement d'accès
  const response = await get('/settings/sessions', token);
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, 'ACCOUNT_SUSPENDED');
});

test('code de vérification : envoi, code faux, code valide, réutilisation refusée', async () => {
  const start = await post('/auth/login', { email: 'mfa@example.test', password: PASSWORD });
  const { challenge } = await start.json();
  assert.equal(challenge.destination, 'm•••@example.test');
  const code = outbox.at(-1).text.match(/\d{6}/)[0];
  const wrong = await post('/auth/verify', { challengeId: challenge.id, code: code === '000000' ? '111111' : '000000' });
  assert.equal((await wrong.json()).code, 'CODE_INVALID');
  const ok = await post('/auth/verify', { challengeId: challenge.id, code });
  assert.equal(ok.status, 200);
  assert.ok((await ok.json()).token);
  const again = await post('/auth/verify', { challengeId: challenge.id, code });
  assert.equal((await again.json()).code, 'CODE_USED');
});

test('récupération : lien envoyé, critères, différence, succès puis lien déjà utilisé', async () => {
  assert.equal((await (await post('/auth/password/forgot', { email: 'admin@' })).json()).code, 'EMAIL_INVALID');
  const unknown = await post('/auth/password/forgot', { email: 'inconnu@example.test' });
  assert.equal(unknown.status, 202);
  assert.equal(outbox.length, 0);
  assert.equal((await post('/auth/password/forgot', { email: 'admin@example.test' })).status, 202);
  const token = outbox.at(-1).text.match(/jeton=([\w-]+)/)[1];
  assert.equal((await (await get(`/auth/password/reset/${token}`)).json()).state, 'valid');
  assert.equal((await (await post('/auth/password/reset', { token, password: 'court', confirmation: 'court' })).json()).code, 'PASSWORD_POLICY');
  assert.equal((await (await post('/auth/password/reset', { token, password: 'Nouveau-Secret-9', confirmation: 'Autre-Secret-99' })).json()).code, 'PASSWORD_MISMATCH');
  assert.equal((await post('/auth/password/reset', { token, password: 'Nouveau-Secret-9', confirmation: 'Nouveau-Secret-9' })).status, 200);
  assert.equal((await (await get(`/auth/password/reset/${token}`)).json()).state, 'used');
  assert.equal((await post('/auth/login', { email: 'admin@example.test', password: 'Nouveau-Secret-9' })).status, 200);
});

test('RBAC admin : un analyste ne peut pas décider une modération ni lire les comptes', async () => {
  const token = await login('analyst@example.test');
  const decision = await post('/moderation/reports/test/decisions', { decision: 'remove', reason: 'test', confirmed: true }, token);
  assert.equal(decision.status, 403);
  const roles = await get('/access/roles', token);
  assert.equal(roles.status, 200);
  const moderator = (await roles.json()).roles.find((role) => role.id === 'moderator');
  assert.equal(moderator.permissions.includes('payments.write'), false);
  assert.equal((await get('/management/admins', token)).status, 403);
});

test('une action critique exige une réauthentification récente', async () => {
  const token = await login('admin@example.test');
  const response = await post('/management/users/member/status', { status: 'suspended', reason: 'test' }, token);
  assert.equal(response.status, 428);
  assert.equal((await response.json()).code, 'ADMIN_REAUTH_REQUIRED');
  const reauth = await post('/auth/reauthenticate', { password: PASSWORD }, token);
  assert.equal(reauth.status, 200);
  const { token: fresh } = await reauth.json();
  assert.ok(jwt.decode(fresh).reauthAt > 0);
  assert.equal(jwt.decode(fresh).sid, jwt.decode(token).sid);
});

test('catalogue des rôles : la lecture seule n’a aucune écriture', async () => {
  const { ROLE_CATALOG, assertProvisionalPassword } = await import('./roles.js');
  const readOnly = ROLE_CATALOG.find((role) => role.id === 'read_only_admin');
  assert.ok(readOnly);
  assert.equal(readOnly.permissions.some((permission) => permission.endsWith('.write') || permission === '*'), false);
  assert.equal(ROLE_CATALOG.length, 6);
  assert.throws(() => assertProvisionalPassword('court'), /12 caractères/);
});

test('export CSV : toutes les valeurs de l’analyse, échappées', () => {
  const csv = analyticsToCsv({ domain: 'global', period: '30d', start: 'a', end: 'b', data: { members: { total: 12 }, series: [{ day: 'J1', value: 3 }], label: 'a,b' } });
  assert.match(csv, /members\.total,12/);
  assert.match(csv, /series\[0\]\.value,3/);
  assert.match(csv, /label,"a,b"/);
});
