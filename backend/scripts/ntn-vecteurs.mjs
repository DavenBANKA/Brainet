/**
 * Vecteurs de test communs serveur ↔ téléphone (canonique, signature, IBLT, dictionnaire).
 * Régénérer : node scripts/ntn-vecteurs.mjs  → mobile/test/fixtures/ntn_vecteurs.json
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import { canonique, messageNoyau, contenuSigne } from '../src/modules/ntn/algos/canon.js';
import { Iblt } from '../src/modules/ntn/algos/iblt.js';
import { compresserAvecDictionnaire } from '../src/modules/ntn/dictionnaire.js';

const graine = Buffer.alloc(32, 7); // clé de TEST uniquement, publique par construction
const privee = crypto.createPrivateKey({ key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), graine]), format: 'der', type: 'pkcs8' });
const publique = crypto.createPublicKey(privee).export({ format: 'der', type: 'spki' }).subarray(-32);

const noyau = {
  id: '3f2a9c1e-5b7d-4e2f-9a1b-0c8d7e6f5a4b', v: 42, author_ref: 'a1', content: 'Bonjour « Lomé » 🌍 \n"guillemets" \\ fin',
  media_type: 'image', media_url: 'https://pub-x.r2.dev/images/ab/ab.webp', extra: { memo: true, hashtags: ['yann', 'ntn'], note: 2.5, vide: null },
  is_pinned: false, ntn_media: { ignore: true },
};
const message = messageNoyau(noyau);
const ids = ['3f2a9c1e-5b7d-4e2f-9a1b-0c8d7e6f5a4b', '11111111-2222-4333-8444-555555555555', '9e1c2b3a-4d5e-4f60-8172-a3b4c5d6e7f8', '00000000-0000-4000-8000-000000000001', 'ffffffff-ffff-4fff-bfff-ffffffffffff'];
const a = new Iblt(15); ids.forEach((id, i) => a.ajouter(id, i + 1));
const b = new Iblt(15); b.ajouter(ids[0], 1); b.ajouter(ids[1], 2); b.ajouter(ids[2], 99);
const json = JSON.stringify({ rev: 1234, ordre: [[ids[0], 42]], etats: [[ids[0], 4, 1, 0, 0, 30, 1]] });

const vecteurs = {
  canonique: canonique(contenuSigne(noyau)),
  noyau,
  message,
  cle_publique: publique.toString('base64'),
  signature: crypto.sign(null, Buffer.from(message, 'utf8'), privee).toString('base64'),
  iblt: { m: a.m, elements: ids.map((id, i) => [id, i + 1]), a: a.enBase64(), b: b.enBase64(), difference: a.moins(b).decoder() },
  dictionnaire: { json, deflate: compresserAvecDictionnaire(json).toString('base64') },
};
fs.writeFileSync(new URL('../../mobile/test/fixtures/ntn_vecteurs.json', import.meta.url), `${JSON.stringify(vecteurs, null, 2)}\n`);
console.log('vecteurs écrits', vecteurs.iblt.difference);
