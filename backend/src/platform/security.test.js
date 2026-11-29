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

const { sniff, matchesExtension } = await import('./fileSniff.js');

test('Fichiers : le vrai contenu doit correspondre à l’extension', () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
  const pdf = Buffer.from('%PDF-1.7\n');
  const html = Buffer.from('<!DOCTYPE html><script>alert(1)</script>');
  const exe = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
  const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom'), Buffer.alloc(8)]);
  const docx = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0]);
  assert.ok(matchesExtension('png', sniff(png)));
  assert.ok(matchesExtension('jpg', sniff(jpg)));
  assert.ok(matchesExtension('pdf', sniff(pdf)));
  assert.ok(matchesExtension('mp4', sniff(mp4)));
  assert.ok(matchesExtension('docx', sniff(docx)));
  assert.ok(matchesExtension('txt', sniff(Buffer.from('bonjour'))));
  assert.ok(!matchesExtension('jpg', sniff(html)), 'HTML déguisé en image refusé');
  assert.ok(!matchesExtension('txt', sniff(html)), 'HTML déguisé en texte refusé');
  assert.ok(!matchesExtension('pdf', sniff(exe)), 'exécutable refusé');
  assert.ok(!matchesExtension('mp4', sniff(png)), 'image déguisée en vidéo refusée');
});

const { attemptLimiter, resetAttemptLimiter } = await import('./attemptLimiter.js');

test('Tentatives : 8 mots de passe faux sur un compte → 429, même en changeant d’IP', async () => {
  resetAttemptLimiter();
  const a = express();
  a.use(express.json());
  a.use(cloudflareClientIp);
  a.use(attemptLimiter);
  a.post('/api/auth/login', (req, res) => (req.body.password === 'bon' ? res.json({ ok: true }) : res.status(401).json({ error: 'non' })));
  for (let i = 0; i < 8; i++) {
    const r = await call(a, 'POST', '/api/auth/login', { headers: { 'cf-connecting-ip': `198.51.100.${i}` }, body: { email: 'Cible@ex.com', password: 'faux' } });
    assert.equal(r.status, 401);
  }
  const bloque = await call(a, 'POST', '/api/auth/login', { headers: { 'cf-connecting-ip': '203.0.113.50' }, body: { email: 'cible@ex.com', password: 'bon' } });
  assert.equal(bloque.status, 429);
  assert.equal(bloque.json.code, 'TOO_MANY_ATTEMPTS');
  const autre = await call(a, 'POST', '/api/auth/login', { headers: { 'cf-connecting-ip': '203.0.113.50' }, body: { email: 'autre@ex.com', password: 'bon' } });
  assert.equal(autre.status, 200, 'les autres comptes ne sont pas bloqués');
  resetAttemptLimiter();
});
