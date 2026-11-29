import test from 'node:test';
import assert from 'node:assert/strict';

process.env.SUPABASE_URL ||= 'http://localhost:54321';
process.env.SUPABASE_KEY ||= 'test';
process.env.JWT_SECRET = 'secret-de-test';
const { chiffrer, dechiffrer } = await import('./secretStore.js');
const { validerCompteService } = await import('./firebaseAdmin.js');

test('coffre : chiffrement réversible, valeur illisible et unique', () => {
  const a = chiffrer('{"x":1}');
  const b = chiffrer('{"x":1}');
  assert.notEqual(a, b);
  assert.ok(!a.includes('"x"'));
  assert.equal(dechiffrer(a), '{"x":1}');
});

test('coffre : une valeur modifiée est refusée', () => {
  const a = chiffrer('valeur');
  const p = a.split('.');
  p[3] = Buffer.from('autre').toString('base64');
  assert.throws(() => dechiffrer(p.join('.')));
});

test('compte de service : validé, réduit aux champs utiles', () => {
  const brut = { type: 'service_account', project_id: 'brainet-de5f7', client_email: 'x@y.iam.gserviceaccount.com', private_key: '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n', private_key_id: 'z' };
  assert.deepEqual(Object.keys(validerCompteService(JSON.stringify(brut))).sort(), ['client_email', 'private_key', 'project_id', 'type']);
  assert.ok(validerCompteService(Buffer.from(JSON.stringify(brut)).toString('base64')));
  assert.throws(() => validerCompteService('pas du json'), /compte de service/);
  assert.throws(() => validerCompteService({ ...brut, type: 'autre' }), /compte de service/);
});
