import test from 'node:test';
import assert from 'node:assert/strict';
process.env.SUPABASE_URL ||= 'http://localhost:54321';
process.env.SUPABASE_KEY ||= 'cle-de-test';
const { rankFeed, scoreAccount, scoreCommunity, scorePost, textRelevance } = await import('./discovery.js');

const now = Date.parse('2026-11-29T12:00:00Z');
const post = (id, author, heures, extra = {}) => ({ id, author_id: author, created_at: new Date(now - heures * 36e5).toISOString(), likes_count: 0, comments_count: 0, ...extra });

test('le fil privilégie les comptes suivis et les affinités', () => {
  const ctx = { now, mine: new Set(['moi']), followed: new Set(['ami']), affinity: new Map([['aime', 6]]), formats: new Map(), groupPeers: new Set() };
  assert.ok(scorePost(post(1, 'ami', 3), ctx) > scorePost(post(2, 'inconnu', 3), ctx));
  assert.ok(scorePost(post(3, 'aime', 3), ctx) > scorePost(post(4, 'inconnu', 3), ctx));
  assert.ok(scorePost(post(5, 'moi', 3, { likes_count: 50 }), ctx) < scorePost(post(6, 'ami', 3, { likes_count: 50 }), ctx));
});

test('le fil amortit l’âge et récompense l’engagement', () => {
  const ctx = { now, followed: new Set(['a']) };
  assert.ok(scorePost(post(1, 'a', 1), ctx) > scorePost(post(2, 'a', 48), ctx));
  assert.ok(scorePost(post(3, 'a', 10, { comments_count: 10 }), ctx) > scorePost(post(4, 'a', 10), ctx));
});

test('jamais plus de deux publications d’un même auteur à la suite, découverte régulière', () => {
  const ctx = { now, followed: new Set(['a', 'b']) };
  const posts = [post(1, 'a', 1, { likes_count: 90 }), post(2, 'a', 1, { likes_count: 80 }), post(3, 'a', 1, { likes_count: 70 }), post(4, 'b', 1, { likes_count: 1 }),
    post(5, 'b', 1, { likes_count: 60 }), post(6, 'x', 1, { likes_count: 9 })];
  const ordre = rankFeed(posts, ctx).map((p) => p.author_id);
  for (let i = 2; i < ordre.length; i++) assert.ok(!(ordre[i] === ordre[i - 1] && ordre[i] === ordre[i - 2]), ordre.join());
  assert.ok(ordre.indexOf('x') <= 4, ordre.join());
});

test('raisons des comptes suggérés', () => {
  assert.equal(scoreAccount({ followsMe: true }).reason, 'Vous suit');
  assert.equal(scoreAccount({ mutuals: 3, mutualName: 'Léo Dubois' }).reason, 'Suivi par Léo Dubois et 2 autres');
  assert.equal(scoreAccount({ mutuals: 1, mutualName: 'Léo' }).reason, 'Suivi par Léo');
  assert.ok(scoreAccount({ mutuals: 5 }).score > scoreAccount({ followers: 50 }).score);
});

test('communautés : les amis membres passent devant la taille', () => {
  const a = scoreCommunity({ friends: 3, members: 40 });
  const b = scoreCommunity({ members: 900 });
  assert.ok(a.score > b.score);
  assert.equal(a.reason, '3 personnes que vous suivez en sont membres');
  assert.equal(scoreCommunity({ categoryMatch: true, category: 'Photographie' }).reason, 'Pour vous : Photographie');
});

test('pertinence de recherche : exact, début, mot, contenu, accents', () => {
  assert.equal(textRelevance('leo', ['Léo']), 10);
  assert.equal(textRelevance('cer', ['Céramique du Douro']), 7);
  assert.equal(textRelevance('dou', ['Céramique du Douro']), 5);
  assert.equal(textRelevance('ramiq', ['Céramique']), 2);
  assert.equal(textRelevance('@leo.v', ['Léo Dubois', 'leo.vagabond']), 7);
  assert.equal(textRelevance('zz', ['Léo']), 0);
});
