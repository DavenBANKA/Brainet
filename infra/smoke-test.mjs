#!/usr/bin/env node
/**
 * Test de fumée de l'API Brainet déployée (base vide).
 * Usage : node infra/smoke-test.mjs https://api.horyzonshq.tech [email-admin mot-de-passe-admin]
 * Crée deux comptes de test (smoke.*@exemple.test) puis parcourt les fonctions principales.
 */
const base = (process.argv[2] || 'http://127.0.0.1:5055').replace(/\/$/, '');
const [adminEmail, adminPassword] = process.argv.slice(3);
const results = [];
const tag = Date.now().toString(36);

async function call(token, method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: res.status, body: json };
}
async function step(name, fn) {
  try {
    const detail = await fn();
    results.push(['OK', name, detail ?? '']);
  } catch (e) {
    results.push(['ÉCHEC', name, e.message]);
  }
}
const expect = (r, status, label = '') => {
  if (r.status !== status) throw new Error(`${label} HTTP ${r.status} (attendu ${status}) ${JSON.stringify(r.body).slice(0, 300)}`);
  return r.body;
};

let a, b, postId, convId, groupId;
await step('santé', async () => expect(await call(null, 'GET', '/api/health'), 200).status);
await step('inscription A', async () => {
  const r = expect(await call(null, 'POST', '/api/auth/register', { firstName: 'Ama', lastName: 'Test', email: `smoke.a.${tag}@exemple.test`, password: 'Motdepasse-2026' }), 201);
  a = { id: r.student.id, token: r.token };
});
await step('inscription B', async () => {
  const r = expect(await call(null, 'POST', '/api/auth/register', { firstName: 'Kofi', lastName: 'Test', email: `smoke.b.${tag}@exemple.test`, password: 'Motdepasse-2026' }), 201);
  b = { id: r.student.id, token: r.token };
});
await step('connexion', async () => expect(await call(null, 'POST', '/api/auth/login', { email: `smoke.a.${tag}@exemple.test`, password: 'Motdepasse-2026' }), 200).token ? 'jeton reçu' : '');
await step('auth/me', async () => expect(await call(a.token, 'GET', '/api/auth/me'), 200) && 'ok');
await step('pseudo libre', async () => expect(await call(null, 'GET', `/api/students/check-username/smoke${tag}`), 200).available);
await step('/api/me', async () => expect(await call(a.token, 'GET', '/api/me'), 200).email);
await step('paramètres', async () => expect(await call(a.token, 'PATCH', '/api/me/settings', { theme: 'dark', notifications: { mentions: false } }), 200).theme);
await step('profil', async () => expect(await call(a.token, 'PATCH', '/api/me/profile', { username: `smoke_${tag}`, bio: 'Test' }), 200).username);
await step('publication', async () => {
  const r = expect(await call(a.token, 'POST', '/api/social/posts', { authorId: a.id, authorType: 'student', content: `Bonjour Brainet ${tag}`, mediaType: 'text' }), 201);
  postId = r.id;
  return postId;
});
await step('fil', async () => {
  const r = expect(await call(b.token, 'GET', `/api/social/feed?userId=${b.id}&userType=student&limit=20`), 200);
  if (!r.some((p) => p.id === postId)) throw new Error('publication absente du fil');
  return `${r.length} publications`;
});
await step('publication seule', async () => expect(await call(b.token, 'GET', `/api/social/posts/${postId}?userId=${b.id}`), 200).id);
await step('j’aime', async () => JSON.stringify(expect(await call(b.token, 'POST', `/api/social/posts/${postId}/like`, { userId: b.id, userType: 'student' }), 200)).slice(0, 60));
await step('commentaire', async () => expect(await call(b.token, 'POST', `/api/social/posts/${postId}/comments`, { authorId: b.id, authorType: 'student', content: 'Super !' }), 201).id);
await step('liste commentaires', async () => `${expect(await call(b.token, 'GET', `/api/social/posts/${postId}/comments`), 200).length} commentaire(s)`);
await step('favori', async () => JSON.stringify(expect(await call(b.token, 'POST', '/api/favorites/toggle', { userId: b.id, userType: 'student', itemId: postId, itemType: 'post' }), 200)).slice(0, 60));
await step('suivre', async () => JSON.stringify(expect(await call(b.token, 'POST', '/api/social/follow', { followerId: b.id, followerType: 'student', followingId: a.id, followingType: 'student' }), 200)).slice(0, 80));
await step('abonnés', async () => `${expect(await call(a.token, 'GET', `/api/social/profile/${a.id}/followers`), 200).length} abonné(s)`);
await step('profil public', async () => expect(await call(b.token, 'GET', `/api/social/profile/${a.id}?userType=student&viewerId=${b.id}`), 200) && 'ok');
await step('relation', async () => expect(await call(b.token, 'GET', `/api/me/relationships/${a.id}`), 200).following);
await step('notifications', async () => `${expect(await call(a.token, 'GET', `/api/students/${a.id}/notifications`), 200).length ?? 'ok'} notification(s)`);
await step('conversation', async () => {
  convId = expect(await call(b.token, 'POST', '/api/messages/conversations/init', { userId1: b.id, type1: 'student', userId2: a.id, type2: 'student' }), 200).conversationId;
  return convId;
});
await step('message', async () => expect(await call(b.token, 'POST', '/api/messages/messages', { conversationId: convId, senderId: b.id, senderType: 'student', content: 'Salut !' }), 201).id);
await step('messages non lus', async () => expect(await call(a.token, 'GET', '/api/messages/unread-count'), 200).unread);
await step('lire messages', async () => `${expect(await call(a.token, 'GET', `/api/messages/messages/${convId}`), 200).length} message(s)`);
await step('liste conversations', async () => `${expect(await call(a.token, 'GET', `/api/messages/conversations/${a.id}`), 200).length} conversation(s)`);
await step('communauté', async () => {
  const r = expect(await call(a.token, 'POST', `/api/students/${a.id}/communities`, { name: `Smoke ${tag}`, description: 'Test' }), 201);
  groupId = r.id || r.group?.id;
  return groupId;
});
await step('réglages communauté', async () => expect(await call(a.token, 'PATCH', `/api/groups/${groupId}`, { rules: ['Respect'], joinPolicy: 'approval' }), 200).joinPolicy);
await step('demande d’adhésion', async () => expect(await call(b.token, 'POST', `/api/groups/${groupId}/join`), 200).status);
await step('approbation', async () => expect(await call(a.token, 'POST', `/api/groups/${groupId}/requests/${b.id}/approve`), 200).approved);
await step('communautés publiques', async () => `${expect(await call(a.token, 'GET', '/api/students/groups/public'), 200).length ?? 'ok'}`);
await step('reels', async () => `${expect(await call(a.token, 'GET', `/api/social/reels?userId=${a.id}`), 200).length} reel(s)`);
await step('explorer', async () => expect(await call(a.token, 'GET', '/api/social/explore?q=Bonjour'), 200) && 'ok');
await step('tendances', async () => `${expect(await call(a.token, 'GET', '/api/social/trending'), 200).length} publication(s)`);
await step('parrainage', async () => expect(await call(a.token, 'GET', '/api/referrals/me'), 200) && 'ok');
await step('badge : offres', async () => `${expect(await call(a.token, 'GET', '/api/member/badge/offers'), 200).offers.length} offre(s)`);
await step('badge : statut', async () => expect(await call(a.token, 'GET', '/api/member/badge/status'), 200).active === false ? 'inactif' : 'actif');
await step('assistance', async () => expect(await call(a.token, 'POST', '/api/member/support/tickets', { subject: 'Test', body: 'Message de test' }), 201).id);
await step('avis', async () => expect(await call(a.token, 'POST', '/api/feedbacks', { userId: a.id, content: 'Très bien', rating: 5 }), 201) && 'ok');
await step('signalement', async () => expect(await call(b.token, 'POST', '/api/reports', { targetType: 'post', targetId: postId, reason: 'Test de modération' }), 201).id);
await step('brouillon', async () => expect(await call(a.token, 'POST', '/api/me/drafts', { kind: 'post', payload: { text: 'brouillon' } }), 201).id);
await step('blocage', async () => expect(await call(a.token, 'POST', '/api/me/blocks', { userId: b.id }), 200).blocked);
await step('message refusé après blocage', async () => expect(await call(b.token, 'POST', '/api/messages/messages', { conversationId: convId, senderId: b.id, senderType: 'student', content: 'Encore ?' }), 403).code);
await step('déblocage', async () => expect(await call(a.token, 'DELETE', `/api/me/blocks/${b.id}`), 200).blocked === false);
await step('suppression publication', async () => expect(await call(a.token, 'DELETE', `/api/social/posts/${postId}?userId=${a.id}&userType=student`), 200) && 'ok');
await step('sessions', async () => `${expect(await call(a.token, 'GET', '/api/me/sessions'), 200).length} session(s)`);
await step('déconnexion', async () => expect(await call(a.token, 'POST', '/api/auth/logout'), 200).loggedOut);
await step('jeton refusé après déconnexion', async () => expect(await call(a.token, 'GET', '/api/me'), 403) && 'ok');

if (adminEmail) {
  let admin;
  await step('admin : connexion', async () => {
    const r = expect(await call(null, 'POST', '/api/admin/auth/login', { email: adminEmail, password: adminPassword }), 200);
    admin = r.token;
    return r.needsRules ? 'règles à accepter' : 'ok';
  });
  await step('admin : règles', async () => expect(await call(admin, 'POST', '/api/admin/me/rules/accept'), 200) && 'ok');
  await step('admin : tableau de bord', async () => expect(await call(admin, 'GET', '/api/admin/dashboard'), 200) && 'ok');
  await step('admin : signalements', async () => `${(expect(await call(admin, 'GET', '/api/admin/moderation/reports?status=pending'), 200).items || []).length} signalement(s)`);
  await step('admin : membres', async () => `${(expect(await call(admin, 'GET', '/api/admin/management/users'), 200).items || []).length} membre(s)`);
  await step('admin : sécurité membre', async () => expect(await call(admin, 'GET', `/api/admin/management/users/${b.id}/safety`), 200) && 'ok');
  await step('admin : assistance', async () => `${(expect(await call(admin, 'GET', '/api/admin/management/support'), 200).items || []).length} demande(s)`);
  await step('admin : analyses', async () => expect(await call(admin, 'GET', '/api/admin/analytics/global?period=7d'), 200) && 'ok');
  await step('admin : journal', async () => expect(await call(admin, 'GET', '/api/admin/audit'), 200) && 'ok');
}

const width = Math.max(...results.map((r) => r[1].length));
for (const [s, n, d] of results) console.log(`${s.padEnd(6)} ${n.padEnd(width)}  ${String(d).slice(0, 140)}`);
const failed = results.filter((r) => r[0] !== 'OK').length;
console.log(`\n${results.length - failed}/${results.length} réussis`);
process.exit(failed ? 1 : 0);
