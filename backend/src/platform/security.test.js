/** Tests : IP réelle derrière Cloudflare et anti-robot Turnstile. */
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

const { cloudflareClientIp } = await import('./clientIp.js');
const { turnstileGuard, setTurnstileVerifier } = await import('./turnstile.js');

function app() {
  const a = express();
  a.set('trust proxy', 1);
  a.use(express.json());
  a.use(cloudflareClientIp);
  a.use(turnstileGuard);
  a.post('/api/auth/login', (req, res) => res.json({ ok: true, ip: req.ip }));
  a.post('/api/autre', (req, res) => res.json({ ok: true }));
  a.get('/ip', (req, res) => res.json({ ip: req.ip }));
  return a;
}

async function call(a, method, path, { headers = {}, body } = {}) {
  const server = a.listen(0);
  const { port } = server.address();
  try {
    const r = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: r.status, json: await r.json() };
  } finally {
    server.close();
  }
}

test('IP : CF-Connecting-IP est utilisée quand elle est valide', async () => {
  const r = await call(app(), 'GET', '/ip', { headers: { 'cf-connecting-ip': '203.0.113.9' } });
  assert.equal(r.json.ip, '203.0.113.9');
  const bad = await call(app(), 'GET', '/ip', { headers: { 'cf-connecting-ip': 'nimporte-quoi' } });
  assert.notEqual(bad.json.ip, 'nimporte-quoi');
});

test('Turnstile : sans clé secrète, aucun contrôle', async () => {
  delete process.env.TURNSTILE_SECRET_KEY;
  const r = await call(app(), 'POST', '/api/auth/login', { body: {} });
  assert.equal(r.status, 200);
});

test('Turnstile enforce : refuse sans jeton ou avec un jeton invalide, accepte un jeton valide', async () => {
  process.env.TURNSTILE_SECRET_KEY = 'secret-test';
  process.env.TURNSTILE_MODE = 'enforce';
  setTurnstileVerifier(async ({ token }) => ({ success: token === 'bon' }));
  try {
    const sans = await call(app(), 'POST', '/api/auth/login', { body: {} });
    assert.equal(sans.status, 403);
    assert.equal(sans.json.code, 'TURNSTILE_FAILED');
    const faux = await call(app(), 'POST', '/api/auth/login', { body: { turnstileToken: 'mauvais' } });
    assert.equal(faux.status, 403);
    const bon = await call(app(), 'POST', '/api/auth/login', { headers: { 'cf-turnstile-response': 'bon' } });
    assert.equal(bon.status, 200);
    const autre = await call(app(), 'POST', '/api/autre', { body: {} });
    assert.equal(autre.status, 200, 'les autres routes ne sont pas concernées');
  } finally {
    setTurnstileVerifier(null);
    delete process.env.TURNSTILE_SECRET_KEY;
    delete process.env.TURNSTILE_MODE;
  }
});

test('Turnstile monitor : laisse passer mais vérifie ; panne Cloudflare = accepté', async () => {
  process.env.TURNSTILE_SECRET_KEY = 'secret-test';
  process.env.TURNSTILE_MODE = 'monitor';
  setTurnstileVerifier(async () => ({ success: false }));
  try {
    assert.equal((await call(app(), 'POST', '/api/auth/login', { body: {} })).status, 200);
    process.env.TURNSTILE_MODE = 'enforce';
    setTurnstileVerifier(async () => { throw new Error('réseau'); });
    assert.equal((await call(app(), 'POST', '/api/auth/login', { body: { turnstileToken: 'x' } })).status, 200);
  } finally {
    setTurnstileVerifier(null);
    delete process.env.TURNSTILE_SECRET_KEY;
    delete process.env.TURNSTILE_MODE;
  }
});
