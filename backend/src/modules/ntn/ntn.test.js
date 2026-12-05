import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import {
  versionsDepuis, etatVivant, recomposer, normaliser, formeFil, compacterAnnonces,
  idsValides, tailleAutorisee, sourceAutorisee, urlsMedias, carteMedias, LARGEURS, HAUTEURS,
} from './ntn.js';

const post = (id, extra = {}) => ({
  id, author_id: 'a1', content: `texte ${id}`, media_url: null,
  likes_count: 3, comments_count: 1, shares_count: 0, reposts_count: 0, views_count: 40,
  is_liked: true, is_bookmarked: false, is_following: true,
  author: { id: 'a1', first_name: 'Ama', avatar_url: 'https://r2.test/a.webp' }, ...extra,
});

test('versions : la révision la plus haute de chaque NUID', () => {
  assert.deepEqual(versionsDepuis([{ nuid: 'p1', rev: 3 }, { nuid: 'p1', rev: '9' }, { nuid: 'p2', rev: 4 }]), { p1: 9, p2: 4 });
});

test('état vivant : aller-retour sans perte des compteurs et des marques', () => {
  const p = post('p1');
  const e = etatVivant(p);
  assert.deepEqual(e, ['p1', 3, 1, 0, 0, 40, 5]);
  const { posts } = normaliser([p]);
  const r = recomposer(posts[0], e);
  assert.equal(r.likes_count, 3);
  assert.equal(r.is_liked, true);
  assert.equal(r.is_bookmarked, false);
  assert.equal(r.is_following, true);
});

test('normaliser : l’auteur n’est envoyé qu’une fois et les compteurs quittent le noyau', () => {
  const { posts, auteurs } = normaliser([post('p1'), post('p2'), post('p3')], { p2: 12 });
  assert.equal(Object.keys(auteurs).length, 1);
  assert.equal(posts[0].author_ref, 'a1');
  assert.equal('author' in posts[0], false);
  assert.equal('likes_count' in posts[0], false);
  assert.deepEqual(posts.map((p) => p.v), [0, 12, 0]);
  // Le gain annoncé : 3 posts du même auteur pèsent moins une fois normalisés.
  const avant = JSON.stringify([post('p1'), post('p2'), post('p3')]).length;
  const apres = JSON.stringify({ posts, auteurs }).length;
  assert.ok(apres < avant, `${apres} < ${avant}`);
});

test('forme du fil : uniquement ordre + états', () => {
  const f = formeFil([post('p1'), post('p2')], { p1: 7 }, 99);
  assert.deepEqual(f.ordre, [['p1', 7], ['p2', 0]]);
  assert.equal(f.rev, 99);
  assert.equal(f.etats.length, 2);
  assert.ok(JSON.stringify(f).length < 120);
});

test('annonces : retraits pour tous, annonces seulement des auteurs suivis', () => {
  const lignes = [
    { rev: 1, genre: 'post', nuid: 'p1', auteur: 'a1', op: 'A' },
    { rev: 2, genre: 'post', nuid: 'p2', auteur: 'zz', op: 'A' },
    { rev: 3, genre: 'post', nuid: 'p3', auteur: 'zz', op: 'R' },
    { rev: 4, genre: 'profil', nuid: 'a1', auteur: 'a1', op: 'A' },
  ];
  assert.deepEqual(compacterAnnonces(lignes, new Set(['a1'])), [[1, 'p', 'p1', 'A'], [3, 'p', 'p3', 'R'], [4, 'u', 'a1', 'A']]);
  assert.equal(compacterAnnonces(lignes, null).length, 4);
});

test('ids : nettoyés, uniques, bornés', () => {
  assert.deepEqual(idsValides('a,b,a, ,c;drop', 10), ['a', 'b']);
  assert.equal(idsValides(Array.from({ length: 300 }, (_, i) => `x${i}`), 50).length, 50);
});

test('médias : tailles permises, sources autorisées, album et carte des variantes', () => {
  assert.equal(tailleAutorisee(400, LARGEURS), 480);
  assert.equal(tailleAutorisee(5000, LARGEURS), 1080);
  assert.equal(tailleAutorisee('x', HAUTEURS), null);
  assert.ok(sourceAutorisee('https://r2.test/images/ab/ab.webp', 'https://r2.test'));
  assert.ok(sourceAutorisee('/uploads/photo.webp', 'https://r2.test'));
  assert.ok(!sourceAutorisee('https://evil.test/x.webp', 'https://r2.test'));
  assert.ok(!sourceAutorisee('/uploads/../.env', 'https://r2.test'));
  assert.ok(!sourceAutorisee('https://r2.test.evil.com/x.webp', 'https://r2.test'));
  const album = { media_url: JSON.stringify([{ url: 'https://r2.test/v.mp4' }, 'https://r2.test/i.webp']), cover_url: 'https://r2.test/c.webp' };
  assert.deepEqual(urlsMedias(album), ['https://r2.test/v.mp4', 'https://r2.test/i.webp', 'https://r2.test/c.webp']);
  const carte = carteMedias([
    { source: 'https://r2.test/i.webp', taille: 0, url: null, blurhash: 'LKO2' },
    { source: 'https://r2.test/i.webp', taille: 480, url: 'https://r2.test/i480.webp' },
    { source: 'https://r2.test/v.mp4', taille: 360, url: 'https://r2.test/v360.mp4' },
  ]);
  assert.deepEqual(carte, {
    'https://r2.test/i.webp': { b: 'LKO2', w: { 480: 'https://r2.test/i480.webp' } },
    'https://r2.test/v.mp4': { h: { 360: 'https://r2.test/v360.mp4' } },
  });
});

test('SQL : le journal ignore les compteurs, versionne le noyau et journalise les retraits', async () => {
  const db = new PGlite();
  await db.exec(`
    CREATE TABLE students(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), first_name text, avatar_url text,
      followers_count integer DEFAULT 0, deleted_at timestamptz, updated_at timestamptz);
    CREATE TABLE social_posts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), author_id text, content text,
      status text DEFAULT 'published', moderation_status text, approval_status text,
      likes_count integer DEFAULT 0, views_count integer DEFAULT 0, updated_at timestamptz, deleted_at timestamptz);
    CREATE TABLE direct_messages(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conversation_id uuid, content text);
  `);
  const sql = (await readFile(new URL('../../../../infra/db/init/50_ntn.sql', import.meta.url), 'utf8'));
  await db.exec(sql);
  await db.exec(sql); // idempotent
  const { rows: [p] } = await db.query(`INSERT INTO social_posts(author_id, content) VALUES ('a1', 'bonjour') RETURNING id`);
  await db.query(`UPDATE social_posts SET likes_count = 5, views_count = 90, updated_at = now() WHERE id = $1`, [p.id]);
  await db.query(`UPDATE social_posts SET content = 'bonjour !' WHERE id = $1`, [p.id]);
  await db.query(`UPDATE social_posts SET deleted_at = now() WHERE id = $1`, [p.id]);
  const { rows: [s] } = await db.query(`INSERT INTO students(first_name) VALUES ('Ama') RETURNING id`);
  await db.query(`UPDATE students SET followers_count = 10 WHERE id = $1`, [s.id]);
  await db.query(`UPDATE students SET avatar_url = 'x' WHERE id = $1`, [s.id]);
  await db.query(`DELETE FROM students WHERE id = $1`, [s.id]);
  const { rows } = await db.query(`SELECT genre, op, auteur FROM ntn_journal ORDER BY rev`);
  assert.deepEqual(rows.map((r) => `${r.genre}:${r.op}`), ['post:A', 'post:A', 'post:R', 'profil:A', 'profil:A', 'profil:R']);
  assert.equal(rows[0].auteur, 'a1');
  await db.query(`INSERT INTO ntn_media(source, taille, url) VALUES ('s', 480, 'u') ON CONFLICT (source, taille) DO UPDATE SET url = 'u2'`);
  // Messagerie hors ligne : un même client_id dans une conversation ne passe qu'une fois.
  const conv = '00000000-0000-4000-8000-000000000001';
  await db.query(`INSERT INTO direct_messages(conversation_id, content, client_id) VALUES ($1, 'a', 'tel-123456')`, [conv]);
  await assert.rejects(db.query(`INSERT INTO direct_messages(conversation_id, content, client_id) VALUES ($1, 'a', 'tel-123456')`, [conv]));
  await db.query(`INSERT INTO direct_messages(conversation_id, content) VALUES ($1, 'b'), ($1, 'c')`, [conv]);
  await assert.rejects(db.query(`INSERT INTO ntn_empreintes_bannies(phash, raison) VALUES ('xyz', 'mauvais format')`));
  await db.close();
});
