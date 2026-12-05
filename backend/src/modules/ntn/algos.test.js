import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { canonique, messageNoyau } from './algos/canon.js';
import { Iblt } from './algos/iblt.js';
import { hodgeRank, depuisClassements } from './algos/hodgerank.js';
import { courburesForman, communautes, grappesSuspectes, ecartSpectral, topologieRamanujan } from './algos/topologie.js';
import { signature, bandes, jaccardEstime, normaliserTexte } from './algos/minhash.js';
import { compresserAvecDictionnaire, decompresserAvecDictionnaire } from './dictionnaire.js';
import { signerNoyau, verifierNoyau, clePublique } from './signature.js';
import { distanceHamming } from './algos/phash.js';

// Identifiants déterministes (tests reproductibles) au format UUID.
let compteur = 0;
const uuid = () => crypto.createHash('sha256').update(`ntn-${compteur++}`).digest('hex').slice(0, 32).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');

test('canonique : clés triées, imbrication, unicode intact, undefined ignoré', () => {
  assert.equal(canonique({ b: 1, a: { d: [1, null, 'é'], c: true }, z: undefined }), '{"a":{"c":true,"d":[1,null,"é"]},"b":1}');
  assert.equal(messageNoyau({ id: 'x', v: 3, b: 1, a: 2 }), messageNoyau({ a: 2, b: 1, v: 3, id: 'x', ntn_media: { y: 1 } }));
});

test('Ed25519 : signature d’un noyau vérifiable, altération détectée', () => {
  const noyau = { id: uuid(), v: 7, content: 'bonjour' };
  const sig = signerNoyau(noyau);
  const { cle, kid } = clePublique();
  assert.ok(sig.startsWith(`${kid}.`));
  assert.ok(verifierNoyau(noyau, sig, cle));
  assert.ok(!verifierNoyau({ ...noyau, content: 'bonjour !' }, sig, cle));
  assert.ok(!verifierNoyau({ ...noyau, v: 8 }, sig, cle));
});

test('IBLT : 1 000 éléments en commun, 12 différences décodées avec un résumé de 48 cellules', () => {
  const communs = Array.from({ length: 1000 }, (_, i) => [uuid(), 1 + ((i * 7919) % 1000000)]);
  const a = Iblt.pour(12), b = Iblt.pour(12);
  for (const [id, v] of communs) { a.ajouter(id, v); b.ajouter(id, v); }
  const seulsA = Array.from({ length: 8 }, () => [uuid(), 5]);
  const seulsB = Array.from({ length: 4 }, () => [uuid(), 9]);
  seulsA.forEach(([id, v]) => a.ajouter(id, v));
  seulsB.forEach(([id, v]) => b.ajouter(id, v));
  const transfert = Iblt.depuisBase64(b.enBase64());
  const { plus, moins, complet } = a.moins(transfert).decoder();
  assert.ok(complet);
  assert.deepEqual(new Set(plus.map((x) => x.join())), new Set(seulsA.map((x) => x.join())));
  assert.deepEqual(new Set(moins.map((x) => x.join())), new Set(seulsB.map((x) => x.join())));
  // Le résumé pèse ~2 Ko en base64, contre ~40 Ko pour 1 000 identifiants en clair.
  assert.ok(b.enBase64().length < 2100);
  assert.throws(() => Iblt.depuisBase64('!!!'));
});

test('IBLT : trop de différences → incomplet (repli sur le fil normal)', () => {
  const a = Iblt.pour(2), b = Iblt.pour(2);
  for (let i = 0; i < 60; i++) a.ajouter(uuid(), i);
  assert.equal(a.moins(b).decoder().complet, false);
});

test('HodgeRank : classement cohérent retrouvé, cycles et incohérence mesurés', () => {
  const r = hodgeRank(depuisClassements([['A', 'B', 'C', 'D'], ['A', 'C', 'B', 'D'], ['A', 'B', 'D', 'C']]));
  assert.deepEqual(r.scores.map((s) => s.id).slice(0, 2), ['A', 'B']);
  assert.equal(r.scores.at(-1).id, 'D');
  assert.ok(r.incoherence < 0.3);
  // Bourrage en cycle : A > B, B > C, C > A avec la même force → aucun classement, incohérence totale.
  const cycle = hodgeRank([{ a: 'A', b: 'B', y: 1 }, { a: 'B', b: 'C', y: 1 }, { a: 'C', b: 'A', y: 1 }]);
  assert.ok(cycle.incoherence > 0.99);
  assert.equal(cycle.cycles.length, 1);
  assert.ok(Math.abs(cycle.scores[0].score) < 1e-6);
});

test('Forman, communautés, grappes suspectes', () => {
  const clique = (p, n) => { const e = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) e.push([`${p}${i}`, `${p}${j}`]); return e; };
  const aretes = [...clique('a', 6), ...clique('b', 6), ['a0', 'b0']];
  const pont = courburesForman(aretes).find((e) => (e.a === 'a0' && e.b === 'b0') || (e.a === 'b0' && e.b === 'a0'));
  assert.ok(pont.courbure < 0);
  const groupes = communautes(aretes, 0);
  assert.deepEqual(groupes.map((g) => g.length), [6, 6]);
  assert.equal(grappesSuspectes(aretes, { tailleMin: 5 }).length, 2);
});

test('écart spectral : clique ≫ cycle ; topologie aléatoire 4-régulière proche de Ramanujan', () => {
  const clique = []; for (let i = 0; i < 20; i++) for (let j = i + 1; j < 20; j++) clique.push([`n${i}`, `n${j}`]);
  const cycle = Array.from({ length: 20 }, (_, i) => [`n${i}`, `n${(i + 1) % 20}`]);
  assert.ok(ecartSpectral(clique).ecart > 0.9);
  assert.ok(ecartSpectral(cycle).ecart < 0.1);
  const t = topologieRamanujan(Array.from({ length: 200 }, (_, i) => `p${i}`), 4, 11);
  assert.equal(t.degre, 4);
  assert.ok(t.lambda2 <= t.borne + 0.08, `λ₂ ${t.lambda2} vs borne ${t.borne}`);
});

test('MinHash : textes recopiés proches, textes différents éloignés', () => {
  const s1 = signature('Gagnez 500 000 FCFA aujourd’hui ! Cliquez sur ce lien pour réclamer votre prix https://x.y');
  const s2 = signature('GAGNEZ 500 000 fcfa aujourd’hui !!! cliquez sur ce lien pour réclamer votre prix');
  const s3 = signature('Le match de ce soir à Lomé était magnifique, bravo à toute l’équipe du quartier');
  assert.ok(jaccardEstime(s1, s2) >= 0.8);
  assert.ok(jaccardEstime(s1, s3) < 0.2);
  assert.ok(bandes(s1).some((b) => bandes(s2).includes(b)));
  assert.equal(signature('trop court'), null);
  assert.equal(normaliserTexte('Éléphant  À Lomé'), 'elephant a lome');
});

test('dictionnaire : aller-retour et gain mesuré sur une réponse type', () => {
  const json = JSON.stringify({ rev: 1234, ordre: Array.from({ length: 10 }, () => [uuid(), 1234]), etats: Array.from({ length: 10 }, () => [uuid(), 4, 1, 0, 0, 30, 1]) });
  const avec = compresserAvecDictionnaire(json);
  assert.equal(decompresserAvecDictionnaire(avec), json);
  const petit = JSON.stringify({ posts: [{ id: uuid(), author_ref: 'a1', content: 'Bonjour Yann', media_type: 'image', media_url: 'https://pub-13c89ef678914d929bc2329478dd3849.r2.dev/images/ab/ab.webp', status: 'published', author_type: 'student', is_pinned: false, created_at: '2026-12-05T10:00:00.000Z', v: 12 }], auteurs: {}, absents: [] });
  assert.ok(compresserAvecDictionnaire(petit).length < zlib.gzipSync(petit).length * 0.8, 'le dictionnaire doit battre gzip sur une petite réponse');
});

test('Hamming des pHash', () => {
  assert.equal(distanceHamming('ffffffffffffffff', 'fffffffffffffff0'), 4);
  assert.equal(distanceHamming('0123456789abcdef', '0123456789abcdef'), 0);
});
