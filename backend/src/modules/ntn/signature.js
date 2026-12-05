/**
 * Signatures Ed25519 des noyaux NTN : un téléphone peut transmettre un post à un autre
 * (partage hors ligne) et le receveur vérifie qu'il vient bien du serveur, sans réseau.
 *
 * Clé privée (jamais dans le code ni dans le dépôt), par ordre de priorité :
 *   1. variable NTN_ED25519_PEM (PKCS#8 PEM) ;
 *   2. fichier /run/brainet/ntn_ed25519.pem (volume de secrets du serveur) ;
 *   3. à défaut, clé éphémère générée au démarrage (avertissement : les signatures
 *      émises avant un redémarrage ne seront plus vérifiables).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import { messageNoyau } from './algos/canon.js';

let cle = null;

function charger() {
  if (cle) return cle;
  let privee = null;
  const pem = process.env.NTN_ED25519_PEM || (fs.existsSync('/run/brainet/ntn_ed25519.pem') ? fs.readFileSync('/run/brainet/ntn_ed25519.pem', 'utf8') : null);
  if (pem) {
    try { privee = crypto.createPrivateKey(pem); } catch { privee = null; }
  }
  let ephemere = false;
  if (!privee || privee.asymmetricKeyType !== 'ed25519') {
    privee = crypto.generateKeyPairSync('ed25519').privateKey;
    ephemere = true;
    console.warn('[ntn] clé Ed25519 éphémère : déposez /run/brainet/ntn_ed25519.pem pour des signatures durables.');
  }
  const publique = crypto.createPublicKey(privee).export({ format: 'der', type: 'spki' }).subarray(-32);
  const kid = crypto.createHash('sha256').update(publique).digest('hex').slice(0, 16);
  cle = { privee, publique, kid, ephemere };
  return cle;
}

/** Clé publique brute (32 octets, base64) et son identifiant. */
export function clePublique() {
  const { publique, kid, ephemere } = charger();
  return { alg: 'Ed25519', kid, cle: publique.toString('base64'), ephemere };
}

/** Signature d'un noyau : « kid.signatureBase64 ». */
export function signerNoyau(noyau) {
  const { privee, kid } = charger();
  return `${kid}.${crypto.sign(null, Buffer.from(messageNoyau(noyau), 'utf8'), privee).toString('base64')}`;
}

export function verifierNoyau(noyau, sig, clePubliqueBase64) {
  const [, s] = String(sig || '').split('.');
  if (!s) return false;
  const der = Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(clePubliqueBase64, 'base64')]);
  const publique = crypto.createPublicKey({ key: der, format: 'der', type: 'spki' });
  return crypto.verify(null, Buffer.from(messageNoyau(noyau), 'utf8'), publique, Buffer.from(s, 'base64'));
}
