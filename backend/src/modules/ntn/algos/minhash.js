/**
 * MinHash + LSH : repérer les textes quasi identiques (spam copié-collé, campagnes coordonnées)
 * sans comparer chaque post à tous les autres. 64 permutations, 16 bandes de 4 lignes :
 * deux textes à similarité de Jaccard 0,8 partagent au moins une bande avec probabilité ≈ 0,9996.
 */
const NB = 64, BANDES = 16, LIGNES = 4;

export function normaliserTexte(t) {
  return String(t || '')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** murmur3 32 bits, graine variable. */
function murmur(str, graine) {
  let h = graine >>> 0;
  for (let i = 0; i < str.length; i++) {
    let k = str.charCodeAt(i);
    k = Math.imul(k, 0xcc9e2d51); k = (k << 15) | (k >>> 17); k = Math.imul(k, 0x1b873593);
    h ^= k; h = (h << 13) | (h >>> 19); h = (Math.imul(h, 5) + 0xe6546b64) >>> 0;
  }
  h ^= str.length;
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}

/** Signature MinHash (64 entiers) ; null si le texte est trop court pour être comparé. */
export function signature(texte, k = 5) {
  const t = normaliserTexte(texte);
  if (t.length < 30) return null;
  const sig = new Array(NB).fill(0xffffffff);
  for (let i = 0; i + k <= t.length; i++) {
    const g = t.slice(i, i + k);
    for (let j = 0; j < NB; j++) { const h = murmur(g, j * 0x9e3779b1); if (h < sig[j]) sig[j] = h; }
  }
  return sig;
}

/** Clés de bandes LSH (texte court par bande). */
export function bandes(sig) {
  if (!sig) return [];
  const sortie = [];
  for (let b = 0; b < BANDES; b++) {
    const part = sig.slice(b * LIGNES, (b + 1) * LIGNES).join('.');
    sortie.push(`${b}:${murmur(part, 0x5bd1e995).toString(36)}`);
  }
  return sortie;
}

export function jaccardEstime(s1, s2) {
  if (!s1 || !s2) return 0;
  let egaux = 0;
  for (let i = 0; i < NB; i++) if (s1[i] === s2[i]) egaux++;
  return egaux / NB;
}
