/**
 * JSON canonique NTN : clés triées récursivement, aucun espace. Reproduit à l'identique
 * en Dart (mobile/lib/core/ntn_algos.dart) pour vérifier une signature reçue d'un autre téléphone.
 */
import crypto from 'node:crypto';

export function canonique(valeur) {
  if (valeur === null || typeof valeur !== 'object') return JSON.stringify(valeur ?? null);
  if (Array.isArray(valeur)) return `[${valeur.map((v) => (v === undefined ? 'null' : canonique(v))).join(',')}]`;
  const cles = Object.keys(valeur).filter((k) => valeur[k] !== undefined).sort();
  return `{${cles.map((k) => `${JSON.stringify(k)}:${canonique(valeur[k])}`).join(',')}}`;
}

/** Champs de décoration ou de transport, jamais signés. */
export const HORS_SIGNATURE = Object.freeze(['ntn_media', 'v', 'sig']);

export function contenuSigne(noyau) {
  const propre = { ...noyau };
  for (const k of HORS_SIGNATURE) delete propre[k];
  return propre;
}

/** Message signé pour un noyau de post : « ntn1|post|id|version|sha256(JSON canonique) ». */
export function messageNoyau(noyau) {
  const empreinte = crypto.createHash('sha256').update(canonique(contenuSigne(noyau)), 'utf8').digest('hex');
  return `ntn1|post|${noyau.id}|${Number(noyau.v) || 0}|${empreinte}`;
}
