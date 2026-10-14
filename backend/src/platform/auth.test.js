/**
 * Tests unitaires du socle d'authentification (node:test).
 * Lancer : `npm test` depuis backend/.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

// Secret défini AVANT l'import du module (config le lit au chargement).
process.env.SUPABASE_URL ||= 'https://example.supabase.co';
process.env.SUPABASE_KEY ||= 'test-key-not-for-production';
process.env.JWT_SECRET = 'secret-de-test-unitaire-ne-pas-utiliser-en-prod';

const { generateToken } = await import('../middleware/auth.js');

test('generateToken émet un token étudiant vérifiable', () => {
  const token = generateToken('stu-1', 'a@b.c', 'student');
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  assert.equal(decoded.userId, 'stu-1');
  assert.equal(decoded.role, 'student');
  assert.equal(decoded.studentId, 'stu-1'); // compat rétro
});

test('generateToken émet un token organisation sans studentId', () => {
  const token = generateToken('org-9', 'org@b.c', 'organization');
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  assert.equal(decoded.role, 'organization');
  assert.equal(decoded.studentId, undefined);
});

test('un token falsifié est rejeté', () => {
  const token = generateToken('stu-1', 'a@b.c', 'student');
  assert.throws(() => jwt.verify(`${token}tampered`, process.env.JWT_SECRET));
});

test('un token signé avec un autre secret est rejeté', () => {
  const forged = jwt.sign({ userId: 'attacker', role: 'super_admin' }, 'mauvais-secret');
  assert.throws(() => jwt.verify(forged, process.env.JWT_SECRET));
});
