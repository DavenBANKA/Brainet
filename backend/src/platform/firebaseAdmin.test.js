import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isFirebaseConfigured, verifyFirebaseToken } from './firebaseAdmin.js';

// Régression (24/11) : avec firebase-admin 14, `admin.apps` n'existe plus sur l'export par défaut
// et la connexion Google renvoyait 500. Sans compte de service, l'init doit réussir (projectId seul)
// et un jeton invalide doit être refusé proprement (erreur auth/…, pas TypeError).
test('firebase admin : initialisation sans compte de service et refus d’un jeton invalide', async () => {
  delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  assert.equal(isFirebaseConfigured(), true);
  await assert.rejects(verifyFirebaseToken('a.b.c'), (e) => typeof e.code === 'string' && e.code.startsWith('auth/'));
});

// Régression (24/11) : un membre Google a un uid Firebase (pas un uuid) ; `id.eq.<uid>` cassait
// la requête et « l'identifiant fourni ne correspond pas au compte connecté » bloquait publier/suivre.
test('byStudentKey : n’interroge `id` (uuid) que pour un uuid', async () => {
  process.env.SUPABASE_URL ||= 'http://localhost:54321';
  process.env.SUPABASE_SERVICE_ROLE_KEY ||= 'test';
  const { byStudentKey } = await import('./identity.js');
  const calls = []
  const q = { or: (v) => (calls.push(['or', v]), q), eq: (c, v) => (calls.push(['eq', c, v]), q) }
  byStudentKey(q, 'Abc123FirebaseUid')
  byStudentKey(q, '3f2b6c1e-8a4d-4e0f-9b1a-2c3d4e5f6a7b')
  assert.deepEqual(calls, [['eq', 'uid', 'Abc123FirebaseUid'], ['or', 'id.eq.3f2b6c1e-8a4d-4e0f-9b1a-2c3d4e5f6a7b,uid.eq.3f2b6c1e-8a4d-4e0f-9b1a-2c3d4e5f6a7b']])
});
