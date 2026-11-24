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
