/**
 * Modération NTN :
 *  - MinHash/LSH des textes : un même texte (à quelques mots près) publié par plusieurs
 *    comptes en 24 h → signalement automatique « spam coordonné » pour l'équipe de modération ;
 *  - pHash des images : une image proche (Hamming ≤ 6) d'une empreinte interdite est refusée.
 * Rien n'est supprimé automatiquement : la décision reste humaine (sauf images interdites).
 */
import { supabase } from '../../config/supabase.js';
import { mediaServiceClient } from '../../services/mediaServiceClient.js';
import { signature, bandes, jaccardEstime } from './algos/minhash.js';
import { distanceHamming } from './algos/phash.js';

export { distanceHamming };

export const SEUIL_SIMILARITE = 0.8;
export const COMPTES_MIN = 3;

export async function surveillerTexte(post) {
  const sig = signature(post.content);
  if (!sig) return null;
  const auteur = String(post.author_id || '');
  const mesBandes = bandes(sig);
  await supabase.from('ntn_textes').upsert({ post_id: String(post.id), auteur, bandes: mesBandes, signature: sig }, { onConflict: 'post_id' });
  const depuis = new Date(Date.now() - 86400000).toISOString();
  const { data } = await supabase
    .from('ntn_textes').select('post_id, auteur, signature').overlaps('bandes', mesBandes).gte('cree_le', depuis).neq('post_id', String(post.id)).limit(200);
  const proches = (data || []).filter((t) => jaccardEstime(sig, t.signature.map(Number)) >= SEUIL_SIMILARITE);
  const comptes = new Set(proches.map((t) => t.auteur).filter((a) => a !== auteur));
  if (comptes.size + 1 < COMPTES_MIN) return { proches: proches.length, signale: false };
  await supabase.from('moderation_reports').insert({
    reporter_id: null,
    target_type: 'post',
    target_id: String(post.id),
    reason: 'spam_coordonne',
    description: `Texte quasi identique publié par ${comptes.size + 1} comptes en 24 h (MinHash ≥ ${SEUIL_SIMILARITE}).`,
    priority: 'high',
    metadata: { ntn: 'minhash', posts_proches: proches.map((t) => t.post_id).slice(0, 50), comptes: [...comptes].slice(0, 50) },
  });
  return { proches: proches.length, signale: true };
}


/** Vérifie une image avant stockage. Renvoie son pHash, ou lève une erreur 422 si elle est interdite. */
export async function controlerImage(octets) {
  let phash = null;
  try {
    phash = await mediaServiceClient.phash(octets);
  } catch {
    return null; // service indisponible : on ne bloque pas les envois
  }
  const { data } = await supabase.from('ntn_empreintes_bannies').select('phash, raison');
  const interdite = (data || []).find((e) => distanceHamming(e.phash, phash) <= 6);
  if (interdite) {
    const e = new Error('Cette image ne peut pas être publiée sur Yann.');
    e.status = 422;
    throw e;
  }
  return phash;
}
