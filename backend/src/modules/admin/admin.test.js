import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { once } from 'node:events';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_KEY = 'test-key-not-for-production';
process.env.JWT_SECRET = 'test-secret-not-for-production';

const { parseDuration, parsePagination, parsePeriod, requireText } = await import('./validation.js');
const { app } = await import('../../server.js');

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

test('RBAC admin : un analyste ne peut pas décider une modération', async () => {
  const token = jwt.sign(
    { userId: 'admin-test', email: 'analyst@example.test', role: 'analyst', admin: true },
    process.env.JWT_SECRET,
    { expiresIn: '5m' }
  );
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/admin/moderation/reports/test/decisions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'remove', reason: 'test', confirmed: true }),
    });
    assert.equal(response.status, 403);
    assert.match((await response.json()).error, /Permission|invalide|expiré/i);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('catalogue des rôles : la lecture seule n’a aucune écriture', async () => {
  const { ROLE_CATALOG, assertProvisionalPassword } = await import('./roles.js');
  const readOnly = ROLE_CATALOG.find((role) => role.id === 'read_only_admin');
  assert.ok(readOnly);
  assert.equal(readOnly.permissions.some((permission) => permission.endsWith('.write') || permission === '*'), false);
  assert.equal(ROLE_CATALOG.length, 6);
  assert.throws(() => assertProvisionalPassword('court'), /12 caractères/);
});

test('RBAC admin : un analyste lit les limites mais pas les comptes', async () => {
  const token = jwt.sign(
    { userId: 'admin-test', email: 'analyst@example.test', role: 'analyst', admin: true },
    process.env.JWT_SECRET,
    { expiresIn: '5m' }
  );
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const roles = await fetch(`http://127.0.0.1:${server.address().port}/api/admin/access/roles`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(roles.status, 200);
    const body = await roles.json();
    const moderator = body.roles.find((role) => role.id === 'moderator');
    assert.equal(moderator.permissions.includes('payments.write'), false);
    const accounts = await fetch(`http://127.0.0.1:${server.address().port}/api/admin/management/admins`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(accounts.status, 403);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('une action critique exige une réauthentification récente', async () => {
  const token = jwt.sign(
    { userId: 'admin-test', email: 'admin@example.test', role: 'super_admin', admin: true },
    process.env.JWT_SECRET,
    { expiresIn: '5m' }
  );
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/admin/management/users/member/status`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'suspended', reason: 'test' }),
    });
    assert.equal(response.status, 428);
    assert.equal((await response.json()).code, 'ADMIN_REAUTH_REQUIRED');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
