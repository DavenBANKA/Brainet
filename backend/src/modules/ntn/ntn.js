/**
 * NTN-Sync — fonctions pures (sans base ni réseau), testées seules.
 *
 * Vocabulaire repris du RFC-NTN (Livre II §26) :
 *  - NUID       : identifiant stable d'un objet (id du post, id du profil) ;
 *  - version    : révision du journal de sa dernière modification de NOYAU ;
 *  - annonce    : NEURON_ANNOUNCE (op 'A') — l'objet existe en telle version ;
 *  - retrait    : NEURON_RETRACT (op 'R') — l'objet doit quitter les caches ;
 *  - état vivant: compteurs et marques du lecteur, hors version (changent sans cesse).
 */

export const GENRE_COURT = Object.freeze({ post: 'p', profil: 'u' });

/** Champs qui ne font PAS partie du noyau d'un post : ils voyagent dans l'état vivant. */
export const CHAMPS_VIVANTS = Object.freeze([
  'likes_count', 'comments_count', 'shares_count', 'reposts_count', 'views_count',
  'is_liked', 'is_bookmarked', 'is_following', 'updated_at',
]);

/** Révision la plus récente de chaque NUID, à partir de lignes { nuid, rev }. */
export function versionsDepuis(lignes) {
  const versions = {};
  for (const { nuid, rev } of lignes || []) {
    const r = Number(rev);
    if (!nuid || !Number.isSafeInteger(r)) continue;
    if (!(versions[nuid] >= r)) versions[nuid] = r;
  }
  return versions;
}

/**
 * État vivant compact d'un post : [id, likes, commentaires, partages, republications, vues, marques].
 * marques : 1 = aimé par le lecteur, 2 = enregistré, 4 = auteur suivi.
 */
export function etatVivant(post) {
  const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const marques = (post.is_liked ? 1 : 0) | (post.is_bookmarked ? 2 : 0) | (post.is_following ? 4 : 0);
  return [
    String(post.id), n(post.likes_count), n(post.comments_count), n(post.shares_count),
    n(post.reposts_count), n(post.views_count), marques,
  ];
}

/** Réapplique un état vivant compact sur un noyau (côté client, et pour les tests). */
export function recomposer(noyau, etat) {
  const [, likes, comments, shares, reposts, views, marques] = etat;
  return {
    ...noyau,
    likes_count: likes, comments_count: comments, shares_count: shares,
    reposts_count: reposts, views_count: views,
    is_liked: Boolean(marques & 1), is_bookmarked: Boolean(marques & 2), is_following: Boolean(marques & 4),
  };
}

/**
 * Sépare des posts enrichis en noyaux sans auteur recopié + dictionnaire d'auteurs.
 * Un auteur présent dans 20 posts n'est envoyé qu'une fois.
 */
export function normaliser(posts, versions = {}) {
  const auteurs = {};
  const noyaux = [];
  for (const post of posts || []) {
    const noyau = { ...post };
    for (const champ of CHAMPS_VIVANTS) delete noyau[champ];
    if (post.author && typeof post.author === 'object') {
      const cle = String(post.author.id ?? post.author_id);
      auteurs[cle] = post.author;
      noyau.author = undefined;
      noyau.author_ref = cle;
    }
    noyau.v = versions[String(post.id)] ?? 0;
    noyaux.push(JSON.parse(JSON.stringify(noyau)));
  }
  return { posts: noyaux, auteurs };
}

/**
 * Forme « ntn » du fil : l'ordre (NUID + version) et l'état vivant, sans aucun noyau.
 * Le client ne demande ensuite (POST /api/ntn/demande) que les noyaux qu'il n'a pas.
 */
export function formeFil(posts, versions = {}, rev = 0) {
  return {
    rev,
    ordre: (posts || []).map((p) => [String(p.id), versions[String(p.id)] ?? 0]),
    etats: (posts || []).map(etatVivant),
  };
}

/**
 * Filtre et compacte des lignes du journal en annonces [rev, genre, nuid, op].
 * Les retraits passent toujours (un client peut avoir l'objet en cache) ;
 * les annonces ne concernent que les auteurs suivis (et soi-même).
 */
export function compacterAnnonces(lignes, auteursSuivis = null) {
  const suivis = auteursSuivis ? new Set([...auteursSuivis].map(String)) : null;
  const sortie = [];
  for (const l of lignes || []) {
    if (l.op !== 'R' && suivis && !suivis.has(String(l.auteur))) continue;
    sortie.push([Number(l.rev), GENRE_COURT[l.genre] || l.genre, String(l.nuid), l.op]);
  }
  return sortie;
}

/** Les ids reçus d'un client : chaînes courtes, uniques, au plus `max`. */
export function idsValides(valeur, max = 100) {
  const liste = Array.isArray(valeur) ? valeur : String(valeur || '').split(',');
  const vus = new Set();
  for (const brut of liste) {
    const id = String(brut ?? '').trim();
    if (/^[A-Za-z0-9_-]{1,64}$/.test(id)) vus.add(id);
    if (vus.size >= max) break;
  }
  return [...vus];
}

// ─── Médias ────────────────────────────────────────────────────────────────

export const LARGEURS = Object.freeze([320, 480, 720, 1080]);
export const HAUTEURS = Object.freeze([360, 480]);

/** Taille autorisée la plus proche (au-dessus) de la demande. */
export function tailleAutorisee(demande, permises) {
  const n = Number(demande);
  if (!Number.isFinite(n) || n <= 0) return null;
  return permises.find((t) => t >= n) ?? permises[permises.length - 1];
}

/** Seules nos propres URL de médias sont acceptées (pas de requête vers un hôte arbitraire). */
export function sourceAutorisee(src, baseR2 = process.env.CLOUDFLARE_R2_PUBLIC_URL) {
  const s = String(src || '').trim();
  if (!s || s.length > 600 || /[\s"'<>]/.test(s)) return false;
  if (/^\/uploads\/[^?#]+$/.test(s) && !s.includes('..')) return true;
  const base = String(baseR2 || '').replace(/\/$/, '');
  return Boolean(base) && s.startsWith(`${base}/`) && !s.includes('..');
}

export const estVideo = (url) => /\.(mp4|mov|webm|m4v|3gp|mkv)(\?|#|$)/i.test(String(url || ''));
export const estImage = (url) => /\.(webp|jpe?g|png|gif|avif)(\?|#|$)/i.test(String(url || ''));

/** Toutes les URL de médias d'un post (album JSON compris), sans doublon. */
export function urlsMedias(post) {
  const urls = new Set();
  const ajouter = (u) => { if (typeof u === 'string' && u.trim()) urls.add(u.trim()); };
  const brut = String(post?.media_url ?? '').trim();
  if (/^[[{]/.test(brut)) {
    try {
      const j = JSON.parse(brut);
      const liste = Array.isArray(j) ? j : (j.parts ?? [j]);
      for (const x of liste) ajouter(typeof x === 'string' ? x : (x?.url || x?.src));
    } catch { /* ignoré */ }
  } else {
    ajouter(brut);
  }
  ajouter(post?.cover_url);
  return [...urls];
}

/**
 * Regroupe des lignes ntn_media en { url: { b: blurhash, w: { 480: url }, h: { 360: url } } }.
 * Les images ont des largeurs, les vidéos des hauteurs.
 */
export function carteMedias(lignes) {
  const carte = {};
  for (const l of lignes || []) {
    const e = (carte[l.source] ??= {});
    if (Number(l.taille) === 0) {
      if (l.blurhash) e.b = l.blurhash;
      continue;
    }
    if (!l.url) continue;
    const sorte = estVideo(l.source) ? 'h' : 'w';
    (e[sorte] ??= {})[Number(l.taille)] = l.url;
  }
  return carte;
}
