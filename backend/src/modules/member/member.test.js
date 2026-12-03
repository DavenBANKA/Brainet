import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_KEY = 'test-key-not-for-production';
process.env.JWT_SECRET = 'test-secret-not-for-production';
process.env.PUBLIC_SITE_URL = 'https://brainet.test';

const { app } = await import('../../server.js');
const { setMemberDb } = await import('./db.js');
const { createMemberDb, addStudent } = await import('../../test-support/memberFixture.js');
const { generateToken } = await import('../../middleware/auth.js');
const { issueMemberToken } = await import('./sessions.js');
const { captureMail } = await import('../../platform/mailer.js');
const { filterPostsForViewer, shouldNotify } = await import('./policy.js');
const { gateNewFollow } = await import('./follow.js');
const { purgeDueDeletions } = await import('./account.js');

const { db, client } = await createMemberDb();
setMemberDb(client);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => server.close());

const fakeReq = (ua = 'Mozilla/5.0 (Windows NT 10.0) Chrome/120.0') => ({ headers: { 'user-agent': ua }, ip: '127.0.0.1' });
async function member(opts = {}) {
  const id = await addStudent(db, opts);
  const token = await issueMemberToken(fakeReq(), { id, email: `${id}@exemple.test` });
  return { id, token };
}
async function call(token, method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}
const q = async (sql, params) => (await db.query(sql, params)).rows;

test('paramètres : valeurs par défaut, validation et enregistrement', async () => {
  const a = await member();
  const initial = await call(a.token, 'GET', '/api/me/settings');
  assert.equal(initial.status, 200);
  assert.equal(initial.body.notifications.likes, true);
  assert.equal(initial.body.privacy.message, 'everyone');
  assert.equal(initial.body.isPrivate, false);

  assert.equal((await call(a.token, 'PATCH', '/api/me/settings', { notifications: { inconnu: true } })).status, 400);
  assert.equal((await call(a.token, 'PATCH', '/api/me/settings', { privacy: { message: 'amis' } })).status, 400);
  assert.equal((await call(a.token, 'PATCH', '/api/me/settings', { theme: 'rose' })).status, 400);

  const saved = await call(a.token, 'PATCH', '/api/me/settings', { notifications: { mentions: false }, privacy: { message: 'mutuals' }, theme: 'dark', language: 'en', isPrivate: true });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.notifications.mentions, false);
  assert.equal(saved.body.notifications.likes, true);
  assert.equal(saved.body.privacy.message, 'mutuals');
  assert.equal(saved.body.theme, 'dark');
  assert.equal(saved.body.isPrivate, true);
  assert.equal((await call(a.token, 'GET', '/api/me/settings')).body.language, 'en');
});

test('informations personnelles, profil et pseudo unique', async () => {
  const a = await member({ username: 'ama.m' });
  const b = await member();
  assert.equal((await call(b.token, 'PATCH', '/api/me/personal', { birthDate: '2030-01-01' })).status, 400);
  assert.equal((await call(b.token, 'PATCH', '/api/me/personal', { createdAt: '2020-01-01' })).status, 400);
  assert.equal((await call(b.token, 'PATCH', '/api/me/personal', { birthDate: '2001-05-14', country: 'Togo' })).status, 200);
  const personal = await call(b.token, 'GET', '/api/me/personal');
  assert.equal(personal.body.birthDate, '2001-05-14');
  assert.equal(personal.body.country, 'Togo');

  assert.equal((await call(b.token, 'PATCH', '/api/me/profile', { username: 'ama.m' })).status, 409);
  assert.equal((await call(b.token, 'PATCH', '/api/me/profile', { website: { url: 'pas-un-lien' } })).status, 400);
  const profile = await call(b.token, 'PATCH', '/api/me/profile', { username: '@Kofi_B', pronouns: 'il', bio: 'Photographe', website: { label: 'Portfolio', url: 'https://kofi.test' } });
  assert.equal(profile.status, 200);
  assert.equal(profile.body.username, 'kofi_b');
  assert.equal(profile.body.website.url, 'https://kofi.test');
  assert.ok(a.id);
});

test('changement d’e-mail confirmé par lien', async () => {
  const outbox = captureMail();
  const a = await member();
  const asked = await call(a.token, 'POST', '/api/me/email', { email: 'nouvelle@exemple.test' });
  assert.equal(asked.status, 200);
  const token = outbox.at(-1).text.match(/token=([\w-]+)/)[1];
  assert.equal((await call(a.token, 'GET', '/api/me/personal')).body.pendingEmail, 'nouvelle@exemple.test');
  const confirmed = await call(null, 'POST', '/api/me/email/confirm', { token });
  assert.equal(confirmed.status, 200);
  assert.equal((await q('SELECT email FROM students WHERE id=$1', [a.id]))[0].email, 'nouvelle@exemple.test');
  assert.equal((await call(null, 'POST', '/api/me/email/confirm', { token })).status, 410);
});

test('sessions : liste, déconnexion des autres appareils, déconnexion', async () => {
  const id = await addStudent(db, {});
  const phone = await issueMemberToken(fakeReq('Mozilla/5.0 (Linux; Android 14) Chrome/120.0'), { id, email: 'x@x.test' });
  const laptop = await issueMemberToken(fakeReq(), { id, email: 'x@x.test' });
  const list = await call(laptop, 'GET', '/api/me/sessions');
  assert.equal(list.body.length, 2);
  assert.equal(list.body.filter((s) => s.current).length, 1);
  assert.ok(list.body.some((s) => s.device === 'Chrome · Android'));
  const current = list.body.find((s) => s.current);
  assert.equal((await call(laptop, 'DELETE', `/api/me/sessions/${current.id}`)).status, 400);

  assert.equal((await call(laptop, 'POST', '/api/me/sessions/revoke-others')).body.revoked, 1);
  assert.equal((await call(phone, 'GET', '/api/me/settings')).status, 403);
  assert.equal((await call(laptop, 'POST', '/api/auth/logout')).status, 200);
  assert.equal((await call(laptop, 'GET', '/api/me/settings')).status, 403);
});

test('mot de passe oublié : lien à usage unique, sessions révoquées', async () => {
  const outbox = captureMail();
  const email = `reset.${Date.now()}@exemple.test`;
  const id = await addStudent(db, { email });
  const token = await issueMemberToken(fakeReq(), { id, email });
  const unknown = await call(null, 'POST', '/api/auth/password/forgot', { email: 'inconnu@exemple.test' });
  assert.equal(unknown.status, 200);
  const before = outbox.length;
  assert.equal((await call(null, 'POST', '/api/auth/password/forgot', { email })).status, 200);
  assert.equal(outbox.length, before + 1);
  const reset = outbox.at(-1).text.match(/token=([\w-]+)/)[1];
  assert.equal((await call(null, 'GET', `/api/auth/password/reset/${reset}`)).body.valid, true);
  assert.equal((await call(null, 'POST', '/api/auth/password/reset', { token: reset, password: 'court' })).status, 400);
  assert.equal((await call(null, 'POST', '/api/auth/password/reset', { token: reset, password: 'nouveau-mot-2026' })).status, 200);
  assert.equal((await call(null, 'POST', '/api/auth/password/reset', { token: reset, password: 'nouveau-mot-2026' })).status, 410);
  assert.ok((await q('SELECT password_hash FROM students WHERE id=$1', [id]))[0].password_hash.startsWith('$2'));
  assert.equal((await call(token, 'GET', '/api/me/settings')).status, 403);
});

test('blocage : abonnements retirés, liste, relation, déblocage', async () => {
  const a = await member({ first: 'Ama' });
  const b = await member({ first: 'Kofi' });
  await q('INSERT INTO social_follows(follower_id, following_id) VALUES ($1,$2),($2,$1)', [a.id, b.id]);
  assert.equal((await call(a.token, 'POST', '/api/me/blocks', { userId: a.id })).status, 400);
  assert.equal((await call(a.token, 'POST', '/api/me/blocks', { userId: b.id })).status, 200);
  assert.equal((await q('SELECT count(*)::int n FROM social_follows WHERE follower_id IN ($1,$2)', [a.id, b.id]))[0].n, 0);
  const list = await call(a.token, 'GET', '/api/me/blocks?q=kof');
  assert.equal(list.body.length, 1);
  assert.equal(list.body[0].id, b.id);
  const rel = await call(b.token, 'GET', `/api/me/relationships/${a.id}`);
  assert.equal(rel.body.blockedMe, true);
  await assert.rejects(gateNewFollow(b.id, a.id), /suivre ce compte/);
  assert.equal((await call(a.token, 'DELETE', `/api/me/blocks/${b.id}`)).status, 200);
  assert.equal((await call(b.token, 'GET', `/api/me/relationships/${a.id}`)).body.blockedMe, false);
});

test('compte privé : demande d’abonnement, acceptation, refus, annulation', async () => {
  const fan = await member();
  const star = await member({ isPrivate: true });
  const first = await gateNewFollow(fan.id, star.id);
  assert.equal(first.status, 'requested');
  const received = await call(star.token, 'GET', '/api/me/follow-requests');
  assert.equal(received.body.length, 1);
  assert.equal((await call(fan.token, 'GET', `/api/me/relationships/${star.id}`)).body.requested, true);
  assert.equal((await call(fan.token, 'POST', `/api/me/follow-requests/${received.body[0].id}/accept`)).status, 404);
  assert.equal((await call(star.token, 'POST', `/api/me/follow-requests/${received.body[0].id}/accept`)).status, 200);
  assert.equal((await call(fan.token, 'GET', `/api/me/relationships/${star.id}`)).body.following, true);
  assert.equal((await call(star.token, 'POST', `/api/me/follow-requests/${received.body[0].id}/decline`)).status, 409);

  const other = await member();
  const req2 = await gateNewFollow(other.id, star.id);
  assert.equal((await call(other.token, 'DELETE', `/api/me/follow-requests/${req2.requestId}`)).status, 200);
  assert.equal((await gateNewFollow(other.id, star.id)).status, 'requested');
  assert.equal((await gateNewFollow(other.id, star.id)).status, 'cancelled');

  // Passer en public accepte les demandes en attente.
  const late = await member();
  await gateNewFollow(late.id, star.id);
  await call(star.token, 'PATCH', '/api/me/settings', { isPrivate: false });
  assert.equal((await call(late.token, 'GET', `/api/me/relationships/${star.id}`)).body.following, true);

  // Retirer un abonné.
  assert.equal((await call(star.token, 'DELETE', `/api/me/followers/${late.id}`)).status, 200);
  assert.equal((await call(late.token, 'GET', `/api/me/relationships/${star.id}`)).body.following, false);
});

test('« Qui peut vous suivre » : refus quand le réglage l’interdit', async () => {
  const a = await member();
  const b = await member();
  await call(b.token, 'PATCH', '/api/me/settings', { privacy: { follow: 'nobody' } });
  await assert.rejects(gateNewFollow(a.id, b.id), /nouveaux abonnés/);
});

test('fil : blocages, comptes privés, masquage, sourdine, publications en attente', async () => {
  const viewer = await member();
  const blocked = await member();
  const priv = await member({ isPrivate: true });
  const muted = await member();
  const friend = await member();
  await q('INSERT INTO member_blocks(member_id, blocked_id) VALUES ($1,$2)', [blocked.id, viewer.id]);
  await q("INSERT INTO member_account_prefs(member_id, target_id, mute_posts) VALUES ($1,$2,true)", [viewer.id, muted.id]);
  const posts = [
    { id: crypto.randomUUID(), author_id: blocked.id, media_type: 'text' },
    { id: crypto.randomUUID(), author_id: priv.id, media_type: 'text' },
    { id: crypto.randomUUID(), author_id: muted.id, media_type: 'text' },
    { id: crypto.randomUUID(), author_id: muted.id, media_type: 'moment' },
    { id: crypto.randomUUID(), author_id: friend.id, media_type: 'text' },
    { id: crypto.randomUUID(), author_id: friend.id, media_type: 'text', approval_status: 'pending' },
    { id: crypto.randomUUID(), author_id: viewer.id, media_type: 'text', approval_status: 'pending' },
  ];
  posts.push({ id: crypto.randomUUID(), author_id: friend.id, media_type: 'text', moderation_status: 'hidden' });
  posts.push({ id: crypto.randomUUID(), author_id: friend.id, media_type: 'text', moderation_status: 'visible' });
  await q('INSERT INTO member_hidden_posts(member_id, post_id) VALUES ($1,$2)', [viewer.id, posts[4].id]);
  const feed = await filterPostsForViewer(posts, viewer.id);
  assert.deepEqual(feed.map((p) => p.id), [posts[3].id, posts[6].id, posts[8].id]);
  const profile = await filterPostsForViewer(posts, viewer.id, { profileView: true });
  assert.ok(profile.some((p) => p.id === posts[2].id), 'la sourdine ne s’applique pas sur le profil');
  assert.ok(profile.some((p) => p.id === posts[4].id), 'une publication masquée reste visible en détail');
  await q('INSERT INTO social_follows(follower_id, following_id) VALUES ($1,$2)', [viewer.id, priv.id]);
  assert.ok((await filterPostsForViewer(posts, viewer.id)).some((p) => p.id === posts[1].id));
  const anonymous = await filterPostsForViewer(posts, null);
  assert.ok(!anonymous.some((p) => p.id === posts[1].id));
});

test('notifications : réglages du destinataire, blocages et sourdines', async () => {
  const a = await member();
  const b = await member();
  assert.equal(await shouldNotify(a.id, 'like', { actorId: b.id }), true);
  await call(a.token, 'PATCH', '/api/me/settings', { notifications: { likes: false } });
  assert.equal(await shouldNotify(a.id, 'like', { actorId: b.id }), false);
  assert.equal(await shouldNotify(a.id, 'comment', { actorId: b.id }), true);
  await call(a.token, 'PUT', '/api/me/mutes/conversation/c-1', {});
  assert.equal(await shouldNotify(a.id, 'direct_message', { conversationId: 'c-1' }), false);
  assert.equal((await call(a.token, 'GET', '/api/me/mutes')).body.length, 1);
  await call(a.token, 'DELETE', '/api/me/mutes/conversation/c-1');
  assert.equal(await shouldNotify(a.id, 'direct_message', { conversationId: 'c-1' }), true);
  await call(a.token, 'POST', '/api/me/blocks', { userId: b.id });
  assert.equal(await shouldNotify(a.id, 'comment', { actorId: b.id }), false);
});

test('réglages par compte, publications masquées et brouillons', async () => {
  const a = await member();
  const b = await member();
  const prefs = await call(a.token, 'PUT', `/api/me/accounts/${b.id}/prefs`, { muteMoments: true, notifyPosts: true });
  assert.deepEqual(prefs.body, { userId: b.id, mutePosts: false, muteMoments: true, notifyPosts: true });
  const postId = crypto.randomUUID();
  await call(a.token, 'PUT', `/api/me/hidden-posts/${postId}`);
  assert.equal((await call(a.token, 'GET', '/api/me/hidden-posts')).body[0].postId, postId);

  assert.equal((await call(a.token, 'POST', '/api/me/drafts', { kind: 'film' })).status, 400);
  const draft = await call(a.token, 'POST', '/api/me/drafts', { kind: 'post', title: 'Brouillon', payload: { text: 'Bonjour' } });
  assert.equal(draft.status, 201);
  assert.equal((await call(b.token, 'GET', `/api/me/drafts/${draft.body.id}`)).status, 404);
  assert.equal((await call(a.token, 'PATCH', `/api/me/drafts/${draft.body.id}`, { payload: { text: 'Bonsoir' } })).body.payload.text, 'Bonsoir');
  assert.equal((await call(a.token, 'GET', '/api/me/drafts?kind=post')).body.length, 1);
  assert.equal((await call(a.token, 'DELETE', `/api/me/drafts/${draft.body.id}`)).status, 200);
});

test('signalements : contenu, doublon, propre contenu, profil', async () => {
  const a = await member();
  const b = await member();
  const [post] = await q("INSERT INTO social_posts(author_id, content, media_type) VALUES ($1,'Bonjour','text') RETURNING id", [b.id]);
  assert.equal((await call(a.token, 'POST', '/api/reports', { targetType: 'post', targetId: post.id })).status, 400);
  const r = await call(a.token, 'POST', '/api/reports', { targetType: 'post', targetId: post.id, reason: 'Spam' });
  assert.equal(r.status, 201);
  assert.equal(r.body.metadata.excerpt, 'Bonjour');
  assert.equal((await call(a.token, 'POST', '/api/reports', { targetType: 'post', targetId: post.id, reason: 'Spam' })).body.duplicate, true);
  assert.equal((await call(b.token, 'POST', '/api/reports', { targetType: 'post', targetId: post.id, reason: 'Spam' })).status, 400);
  assert.equal((await call(a.token, 'POST', '/api/reports', { targetType: 'profile', targetId: b.id, reason: 'Menace de violence' })).body.priority, 'sensitive');
  assert.equal((await call(a.token, 'GET', '/api/reports/mine')).body.length, 2);
  assert.equal((await call(a.token, 'POST', '/api/reports', { targetType: 'post', targetId: crypto.randomUUID(), reason: 'Spam' })).status, 404);
});

test('groupes : adhésion sur demande, rôles, transfert, invitation, validation, archivage, suppression', async () => {
  const owner = await member();
  const mod = await member();
  const fan = await member();
  const [g] = await q("INSERT INTO organization_groups(name, type, creator_id) VALUES ('Regards du monde','public',$1) RETURNING id", [owner.id]);
  await q("INSERT INTO student_groups(student_id, group_id, role) VALUES ($1,$2,'owner')", [owner.id, g.id]);

  const set = await call(owner.token, 'PATCH', `/api/groups/${g.id}`, { joinPolicy: 'approval', postApproval: true, rules: ['1 · Respecter chaque regard', ''], handle: 'regards', category: 'Photo' });
  assert.equal(set.status, 200);
  assert.deepEqual(set.body.rules, ['1 · Respecter chaque regard']);
  assert.equal((await call(fan.token, 'PATCH', `/api/groups/${g.id}`, { name: 'X' })).status, 403);

  assert.equal((await call(mod.token, 'POST', `/api/groups/${g.id}/join`, { message: 'Bonjour' })).body.status, 'pending');
  const requests = await call(owner.token, 'GET', `/api/groups/${g.id}/requests`);
  assert.equal(requests.body[0].message, 'Bonjour');
  assert.equal((await call(owner.token, 'POST', `/api/groups/${g.id}/requests/${mod.id}/approve`)).status, 200);
  assert.equal((await call(owner.token, 'PATCH', `/api/groups/${g.id}/members/${mod.id}`, { role: 'moderator' })).status, 200);

  const link = await call(mod.token, 'POST', `/api/groups/${g.id}/invite-link`, { expiresInDays: 3 });
  assert.equal(link.status, 201);
  assert.equal((await call(null, 'GET', `/api/groups/invite/${link.body.link.token}`)).body.group.name, 'Regards du monde');
  assert.equal((await call(fan.token, 'POST', `/api/groups/invite/${link.body.link.token}/join`)).status, 200);
  assert.equal((await call(fan.token, 'GET', `/api/groups/${g.id}`)).body.myRole, 'member');

  const [pending] = await q("INSERT INTO social_posts(author_id, content, group_id, approval_status) VALUES ($1,'En attente',$2,'pending') RETURNING id", [fan.id, g.id]);
  assert.equal((await call(fan.token, 'GET', `/api/groups/${g.id}/pending-posts`)).status, 403);
  assert.equal((await call(mod.token, 'GET', `/api/groups/${g.id}/pending-posts`)).body.length, 1);
  assert.equal((await call(mod.token, 'POST', `/api/groups/${g.id}/pending-posts/${pending.id}/approve`)).body.status, 'approved');
  assert.equal((await call(fan.token, 'GET', `/api/groups/${g.id}/search?q=attente`)).body.length, 1);

  assert.equal((await call(mod.token, 'DELETE', `/api/groups/${g.id}/members/${owner.id}`)).status, 403);
  assert.equal((await call(owner.token, 'DELETE', `/api/groups/${g.id}/membership`)).status, 409);
  assert.equal((await call(owner.token, 'POST', `/api/groups/${g.id}/transfer`, { memberId: mod.id })).status, 200);
  assert.equal((await call(mod.token, 'GET', `/api/groups/${g.id}`)).body.myRole, 'owner');
  assert.equal((await call(owner.token, 'GET', `/api/groups/${g.id}`)).body.myRole, 'moderator');

  assert.equal((await call(mod.token, 'POST', `/api/groups/${g.id}/archive`)).body.archived, true);
  assert.equal((await call(fan.token, 'POST', `/api/groups/${g.id}/join`)).status, 409);
  assert.equal((await call(mod.token, 'DELETE', `/api/groups/${g.id}`, { confirmation: 'mauvais' })).status, 400);
  assert.equal((await call(mod.token, 'DELETE', `/api/groups/${g.id}`, { confirmation: 'Regards du monde' })).status, 200);
  assert.equal((await call(mod.token, 'GET', `/api/groups/${g.id}`)).status, 404);
});

test('messages : tout lire, lire une conversation, recherche, médias', async () => {
  const a = await member();
  const b = await member();
  const stranger = await member();
  const [c] = await q('INSERT INTO conversations DEFAULT VALUES RETURNING id');
  await q('INSERT INTO conversation_participants(conversation_id, user_id) VALUES ($1,$2),($1,$3)', [c.id, a.id, b.id]);
  await q("INSERT INTO direct_messages(conversation_id, sender_id, content) VALUES ($1,$2,'On se voit au Studio ?'),($1,$2,'Photo')", [c.id, b.id]);
  await q("INSERT INTO direct_messages(conversation_id, sender_id, content, media_type, media_url) VALUES ($1,$2,'','image','https://cdn.test/a.jpg')", [c.id, b.id]);
  assert.equal((await call(a.token, 'GET', '/api/messages/unread-count')).body.unread, 3);
  assert.equal((await call(a.token, 'GET', '/api/messages/search?q=studio')).body.length, 1);
  assert.equal((await call(a.token, 'GET', `/api/messages/conversations/${c.id}/media`)).body[0].mediaUrl, 'https://cdn.test/a.jpg');
  assert.equal((await call(stranger.token, 'GET', `/api/messages/conversations/${c.id}/media`)).status, 403);
  assert.equal((await call(a.token, 'POST', `/api/messages/conversations/${c.id}/read`)).body.updated, 3);
  assert.equal((await call(a.token, 'POST', '/api/messages/read-all')).body.updated, 0);
  const org = generateToken(crypto.randomUUID(), 'org@exemple.test', 'organization');
  assert.equal((await call(org, 'POST', '/api/messages/read-all')).status, 403);
});

test('Combiné : ajout, ordre, retrait et couverture', async () => {
  const a = await member();
  const b = await member();
  const [post] = await q("INSERT INTO social_posts(author_id, content, media_type) VALUES ($1,'Carnet','combined') RETURNING id", [a.id]);
  await q("INSERT INTO combined_parts(post_id, position, part_type, media_url) VALUES ($1,0,'image','https://cdn.test/1.jpg'),($1,1,'image','https://cdn.test/2.jpg')", [post.id]);
  assert.equal((await call(b.token, 'POST', `/api/social/combined/${post.id}/parts`, { part: { type: 'text', content: 'Intrus' } })).status, 403);
  assert.equal((await call(a.token, 'POST', `/api/social/combined/${post.id}/parts`, { part: { type: 'image' } })).status, 400);
  const added = await call(a.token, 'POST', `/api/social/combined/${post.id}/parts`, { part: { type: 'memo', content: 'Mémo' }, position: 0 });
  assert.deepEqual(added.body.parts.map((p) => p.type), ['memo', 'image', 'image']);
  const ids = added.body.parts.map((p) => p.id);
  const ordered = await call(a.token, 'PUT', `/api/social/combined/${post.id}/parts/order`, { partIds: [ids[2], ids[1], ids[0]] });
  assert.deepEqual(ordered.body.parts.map((p) => p.id), [ids[2], ids[1], ids[0]]);
  assert.equal((await call(a.token, 'PUT', `/api/social/combined/${post.id}/parts/order`, { partIds: [ids[0]] })).status, 400);
  const cover = await call(a.token, 'PATCH', `/api/social/combined/${post.id}`, { coverPartId: ids[1] });
  assert.equal(cover.body.coverUrl, 'https://cdn.test/1.jpg');
  await call(a.token, 'DELETE', `/api/social/combined/${post.id}/parts/${ids[0]}`);
  const last = await call(a.token, 'DELETE', `/api/social/combined/${post.id}/parts/${ids[1]}`);
  assert.deepEqual(last.body.parts.map((p) => p.position), [0]);
  assert.equal((await call(a.token, 'DELETE', `/api/social/combined/${post.id}/parts/${ids[2]}`)).status, 400);
});

test('suppression du compte : délai de grâce, annulation, purge à échéance', async () => {
  const a = await member();
  const other = await member();
  assert.equal((await call(a.token, 'POST', '/api/me/account/deletion', {})).status, 400);
  const asked = await call(a.token, 'POST', '/api/me/account/deletion', { confirmation: 'SUPPRIMER' });
  assert.equal(asked.status, 200);
  assert.equal((await call(a.token, 'POST', '/api/me/account/deletion', { confirmation: 'SUPPRIMER' })).status, 409);
  assert.equal((await call(a.token, 'DELETE', '/api/me/account/deletion')).body.pending, false);
  await call(a.token, 'POST', '/api/me/account/deletion', { confirmation: 'SUPPRIMER' });
  await q('INSERT INTO member_blocks(member_id, blocked_id) VALUES ($1,$2)', [other.id, a.id]);
  await q("UPDATE students SET deletion_scheduled_for = now() - interval '1 minute' WHERE id=$1", [a.id]);
  assert.ok((await purgeDueDeletions()) >= 1);
  assert.equal((await q('SELECT count(*)::int n FROM students WHERE id=$1', [a.id]))[0].n, 0);
  assert.equal((await q('SELECT count(*)::int n FROM member_blocks WHERE blocked_id=$1', [a.id]))[0].n, 0);
});

test('accès : token requis, organisation refusée sur /api/me', async () => {
  assert.equal((await call(null, 'GET', '/api/me/settings')).status, 401);
  const org = generateToken(crypto.randomUUID(), 'org@exemple.test', 'organization');
  assert.equal((await call(org, 'GET', '/api/me/settings')).status, 403);
});

test('« Qui peut… » : abonnés, comptes suivis, mutuels, réponse aux Moments', async () => {
  const { assertAudience } = await import('./policy.js');
  const { assertMomentReply } = await import('./messagesRoutes.js');
  const owner = await member();
  const fan = await member();
  const stranger = await member();
  await q('INSERT INTO social_follows(follower_id, following_id) VALUES ($1,$2)', [fan.id, owner.id]);
  await call(owner.token, 'PATCH', '/api/me/settings', { privacy: { comment: 'followers', message: 'mutuals', moment_reply: 'following' } });
  await assertAudience(owner.id, fan.id, 'comment');
  await assert.rejects(assertAudience(owner.id, stranger.id, 'comment'), /n’autorise pas/);
  await assert.rejects(assertAudience(owner.id, null, 'comment'));
  await assert.rejects(assertAudience(owner.id, fan.id, 'message'));
  await q('INSERT INTO social_follows(follower_id, following_id) VALUES ($1,$2)', [owner.id, fan.id]);
  await assertAudience(owner.id, fan.id, 'message');
  const [moment] = await q("INSERT INTO social_posts(author_id, media_type, content) VALUES ($1,'moment','') RETURNING id", [owner.id]);
  await assertMomentReply(moment.id, fan.id);
  await assert.rejects(assertMomentReply(moment.id, stranger.id), /Moments/);
});

test('Firebase : Google crée le compte, Apple se relie par e-mail vérifié, e-mails envoyés', async () => {
  const { setFirebaseVerifier } = await import('./identityRoutes.js');
  const outbox = captureMail();
  const email = `fb.${Date.now()}@exemple.test`;
  const tokens = {
    google: { uid: 'g-uid-1', email, email_verified: true, name: 'Afi Kodjo', picture: 'https://img.test/a.png', firebase: { sign_in_provider: 'google.com' } },
    apple: { uid: 'a-uid-1', email, email_verified: true, firebase: { sign_in_provider: 'apple.com' } },
    pwdUnverified: { uid: 'p-uid-1', email: `p.${Date.now()}@exemple.test`, email_verified: false, firebase: { sign_in_provider: 'password' } },
    stranger: { uid: 's-uid-1', email, email_verified: false, firebase: { sign_in_provider: 'github.com' } },
  };
  setFirebaseVerifier(async (t) => tokens[t] || null);
  try {
    assert.equal((await call(null, 'POST', '/api/auth/firebase', { idToken: 'inconnu' })).status, 401);
    const g = await call(null, 'POST', '/api/auth/firebase', { idToken: 'google' });
    assert.equal(g.status, 201);
    assert.equal(g.body.created, true);
    assert.equal(g.body.student.firstName, 'Afi');
    assert.ok(outbox.some((m) => m.tag === 'welcome' && m.to === email && m.html.includes('Bienvenue')));

    const again = await call(null, 'POST', '/api/auth/google', { idToken: 'google' });
    assert.equal(again.status, 200);
    assert.equal(again.body.student.id, g.body.student.id);

    const a = await call(null, 'POST', '/api/auth/firebase', { idToken: 'apple' });
    assert.equal(a.status, 200);
    assert.equal(a.body.linked, true);
    assert.ok(outbox.some((m) => m.tag === 'provider_linked'));

    assert.equal((await call(null, 'POST', '/api/auth/firebase', { idToken: 'stranger' })).body.code, 'ACCOUNT_EXISTS');
    assert.equal((await call(null, 'POST', '/api/auth/firebase', { idToken: 'pwdUnverified' })).body.code, 'EMAIL_NOT_VERIFIED');

    const ids = await call(a.body.token, 'GET', '/api/me/identities');
    assert.deepEqual(ids.body.map((i) => i.provider).sort(), ['apple.com', 'google.com']);
    assert.equal((await call(a.body.token, 'DELETE', '/api/me/identities/apple.com')).body.length, 1);
    assert.equal((await call(a.body.token, 'DELETE', '/api/me/identities/google.com')).status, 400);
  } finally {
    setFirebaseVerifier(null);
  }
});

test('Firebase mot de passe : reprise d’un ancien compte et préparation de la récupération', async () => {
  const { setFirebasePasswordBackend } = await import('../../platform/firebasePassword.js');
  const bcrypt = (await import('bcrypt')).default;
  const users = new Map();
  const fakeAuth = {
    async getUserByEmail(e) { const u = users.get(e); if (!u) { const err = new Error('absent'); err.code = 'auth/user-not-found'; throw err; } return u; },
    async createUser({ email, password, emailVerified }) { const u = { uid: `fb-${users.size + 1}`, email, password, emailVerified, providerData: [{ providerId: 'password' }] }; users.set(email, u); return u; },
    async updateUser(uid, patch) { for (const u of users.values()) if (u.uid === uid) { Object.assign(u, patch); if (patch.password && !u.providerData.some((p) => p.providerId === 'password')) u.providerData.push({ providerId: 'password' }); } },
  };
  setFirebasePasswordBackend({ isReady: () => true, auth: () => fakeAuth, check: async (e, pw) => (users.get(e)?.password === pw ? users.get(e).uid : null) });
  try {
    const email = `ancien.${Date.now()}@exemple.test`;
    const id = await addStudent(db, { email });
    await db.query('UPDATE students SET password_hash=$1 WHERE id=$2', [await bcrypt.hash('Ancien-mot-de-passe-1', 4), id]);

    assert.equal((await call(null, 'POST', '/api/auth/firebase/legacy', { email, password: 'faux' })).status, 401);
    assert.equal(users.size, 0);
    const ok = await call(null, 'POST', '/api/auth/firebase/legacy', { email: email.toUpperCase(), password: 'Ancien-mot-de-passe-1' });
    assert.equal(ok.status, 200);
    assert.equal(users.get(email).password, 'Ancien-mot-de-passe-1');
    assert.equal(users.get(email).emailVerified, true);
    // Firebase fait désormais foi : l'ancien chemin est refusé.
    assert.equal((await call(null, 'POST', '/api/auth/firebase/legacy', { email, password: 'Ancien-mot-de-passe-1' })).status, 401);

    const autre = `oubli.${Date.now()}@exemple.test`;
    await addStudent(db, { email: autre });
    assert.deepEqual((await call(null, 'POST', '/api/auth/firebase/prepare-reset', { email: autre })).body, { ok: true });
    assert.ok(users.get(autre));
    assert.deepEqual((await call(null, 'POST', '/api/auth/firebase/prepare-reset', { email: `inconnu.${Date.now()}@exemple.test` })).body, { ok: true });
  } finally {
    setFirebasePasswordBackend();
  }
});

test('vérification d’e-mail et alerte de nouvel appareil', async () => {
  const outbox = captureMail();
  const email = `verif.${Date.now()}@exemple.test`;
  const id = await addStudent(db, { email });
  const first = await issueMemberToken(fakeReq('Mozilla/5.0 (Windows NT 10.0) Chrome/120.0'), { id, email, first_name: 'Ama' });
  assert.ok(!outbox.some((m) => m.tag === 'new_login'), 'pas d’alerte à la première connexion');
  await issueMemberToken(fakeReq('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Safari/604.1'), { id, email, first_name: 'Ama' });
  assert.ok(outbox.some((m) => m.tag === 'new_login' && m.text.includes('Safari · iOS')));

  assert.equal((await call(first, 'POST', '/api/auth/email/verify/send')).status, 200);
  const token = outbox.filter((m) => m.tag === 'verify_email').at(-1).text.match(/token=([\w-]+)/)[1];
  assert.equal((await call(first, 'POST', '/api/auth/email/verify/send')).status, 429);
  assert.equal((await call(null, 'POST', '/api/auth/email/verify', { token })).body.verified, true);
  assert.equal((await call(null, 'POST', '/api/auth/email/verify', { token })).status, 410);
  assert.equal((await call(first, 'POST', '/api/auth/email/verify/send')).body.alreadyVerified, true);
});

test('gabarit e-mail : HTML échappé, version texte, lien d’action', async () => {
  const { layout } = await import('../../platform/emails.js');
  const { html, text } = layout({ title: 'Salut <b>toi</b>', paragraphs: ['Ligne 1'], action: { label: 'Ouvrir', url: 'https://x.test/?a=1&b=2' } });
  assert.ok(html.includes('Salut &lt;b&gt;toi&lt;/b&gt;'));
  assert.ok(html.includes('https://x.test/?a=1&amp;b=2'));
  assert.ok(text.includes('Ouvrir : https://x.test/?a=1&b=2'));
});
