/**
 * NTN-Sync — routes HTTP.
 *
 *   GET  /api/ntn/annonces?depuis=REV&userId=…   annonces et retraits depuis un curseur
 *   POST /api/ntn/demande { ids, userId }          noyaux des posts manquants (auteurs dédoublonnés)
 *   GET  /api/ntn/etats?ids=a,b&userId=…           états vivants (compteurs, marques du lecteur)
 *   GET  /api/media/v?src=URL&w=480 | &h=360       variante de diffusion (redirection vers R2)
 *
 * Lectures publiques, comme le reste de l'API sociale.
 */
import express from 'express';
import { supabase } from '../../config/supabase.js';
import { socialService } from '../../services/socialService.js';
import {
  compacterAnnonces, etatVivant, normaliser, versionsDepuis, idsValides,
  tailleAutorisee, sourceAutorisee, LARGEURS, HAUTEURS, estVideo,
} from './ntn.js';
import { decorerMedias, renduVideo, varianteImage } from './medias.js';
import { avecDictionnaire } from './dictionnaire.js';
import { clePublique, signerNoyau } from './signature.js';
import { Iblt } from './algos/iblt.js';
import { hodgeRank, depuisClassements } from './algos/hodgerank.js';

export const ntnRouter = express.Router();
export const mediaRouter = express.Router();

// Compression à dictionnaire pour les clients qui l'annoncent (en plus de Brotli/gzip).
ntnRouter.use(avecDictionnaire);

const SELECTION_POST = `
  *,
  original_post: social_posts!original_post_id (
    id, content, media_type, media_url, author_id, author_type, created_at, group_id, views_count, likes_count, comments_count
  )`;

/** Révision la plus récente de chaque post demandé (0 si l'objet n'a jamais été journalisé). */
export async function versionsPosts(ids) {
  if (!ids.length) return {};
  const { data, error } = await supabase
    .from('ntn_journal').select('nuid, rev').eq('genre', 'post').in('nuid', ids).order('rev', { ascending: false });
  if (error) return {};
  return versionsDepuis(data);
}

export async function revisionCourante() {
  const { data } = await supabase.from('ntn_journal').select('rev').order('rev', { ascending: false }).limit(1);
  return Number(data?.[0]?.rev || 0);
}

async function auteursSuivis(userId, userType) {
  if (!userId) return null;
  const moi = await socialService._resolveIdentityKeys(userId, userType || null);
  const { data } = await supabase.from('social_follows').select('following_id').in('follower_id', moi);
  const tous = new Set(moi.map(String));
  for (const f of data || []) {
    for (const k of await socialService._resolveIdentityKeys(String(f.following_id), null)) tous.add(String(k));
  }
  return tous;
}

async function chargerPosts(ids, userId, userType) {
  const { data, error } = await supabase.from('social_posts').select(SELECTION_POST).in('id', ids).is('deleted_at', null);
  if (error) throw new Error(error.message);
  return socialService._enrichPosts(data || [], userId || null, userType || 'student', {});
}

ntnRouter.get('/annonces', async (req, res) => {
  try {
    const depuis = Math.max(0, Number.parseInt(req.query.depuis, 10) || 0);
    if (depuis === 0) {
      // Premier contact : le client part de « maintenant », il n'a rien à rattraper.
      return res.json({ rev: await revisionCourante(), a: [] });
    }
    const LIMITE = 1000;
    const { data, error } = await supabase
      .from('ntn_journal').select('rev, genre, nuid, auteur, op').gt('rev', depuis).order('rev', { ascending: true }).limit(LIMITE + 1);
    if (error) throw new Error(error.message);
    if ((data || []).length > LIMITE) {
      // Trop de retard : le client vide ses versions et repart de la révision courante.
      return res.json({ rev: await revisionCourante(), a: [], reinit: true });
    }
    const suivis = await auteursSuivis(req.query.userId, req.query.userType);
    const rev = data?.length ? Number(data[data.length - 1].rev) : depuis;
    res.json({ rev, a: compacterAnnonces(data, suivis) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

ntnRouter.post('/demande', async (req, res) => {
  try {
    const ids = idsValides(req.body?.ids, 50);
    if (!ids.length) return res.json({ posts: [], auteurs: {}, absents: [] });
    const { userId, userType } = req.body || {};
    const [posts, versions] = await Promise.all([chargerPosts(ids, userId, userType), versionsPosts(ids)]);
    await decorerMedias(posts);
    const sortie = normaliser(posts, versions);
    // Signature Ed25519 de chaque noyau : transmissible de téléphone à téléphone, vérifiable hors ligne.
    for (const p of sortie.posts) p.sig = signerNoyau(p);
    const presents = new Set(sortie.posts.map((p) => String(p.id)));
    // Absent = supprimé ou invisible pour ce lecteur : le client l'oublie (retrait).
    sortie.absents = ids.filter((id) => !presents.has(id));
    sortie.etats = posts.map(etatVivant);
    res.json(sortie);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/** Clé publique de signature (les téléphones la gardent pour vérifier les noyaux reçus hors ligne). */
ntnRouter.get('/cle', (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.json(clePublique());
});

/**
 * Réconciliation IBLT : le téléphone envoie le résumé de ses (NUID, version) créés depuis `depuis` ;
 * le serveur répond seulement les différences (manquants à récupérer, périmés à oublier).
 * Le coût ne dépend que du nombre de différences. Résumé trop petit : { complet: false }.
 */
ntnRouter.post('/reconcilier', async (req, res) => {
  try {
    const client = Iblt.depuisBase64(req.body?.iblt);
    const depuis = new Date(req.body?.depuis || Date.now() - 7 * 86400000);
    if (Number.isNaN(depuis.getTime())) return res.status(400).json({ error: 'Date « depuis » invalide.' });
    const { userId, userType } = req.body || {};
    const { data, error } = await supabase
      .from('social_posts').select('id').is('deleted_at', null).gte('created_at', depuis.toISOString())
      .order('created_at', { ascending: false }).limit(500);
    if (error) throw new Error(error.message);
    const ids = (data || []).map((p) => String(p.id));
    const visibles = ids.length ? await chargerPosts(ids, userId, userType) : [];
    const versions = await versionsPosts(visibles.map((p) => String(p.id)));
    const serveur = new Iblt(client.m);
    for (const p of visibles) serveur.ajouter(String(p.id), versions[String(p.id)] ?? 0);
    const { plus, moins, complet } = serveur.moins(client).decoder();
    if (!complet) return res.json({ complet: false });
    res.json({ complet: true, manquants: plus, perimes: moins });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

/**
 * HodgeRank : classement robuste à partir de comparaisons ou de classements individuels
 * (votes de l'Africa Social Award, préférences…). Calcul pur, aucune donnée lue.
 */
ntnRouter.post('/hodgerank', (req, res) => {
  const { comparaisons, classements } = req.body || {};
  const liste = Array.isArray(comparaisons) ? comparaisons : depuisClassements(Array.isArray(classements) ? classements : []);
  if (liste.length > 20000) return res.status(413).json({ error: 'Au plus 20 000 comparaisons.' });
  res.json(hodgeRank(liste));
});

ntnRouter.get('/etats', async (req, res) => {
  try {
    const ids = idsValides(req.query.ids, 100);
    if (!ids.length) return res.json({ etats: [] });
    const posts = await chargerPosts(ids, req.query.userId, req.query.userType);
    res.json({ etats: posts.map(etatVivant) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

mediaRouter.get('/v', async (req, res) => {
  const src = String(req.query.src || '');
  if (!sourceAutorisee(src)) return res.status(400).json({ error: 'Source de média non autorisée.' });
  const rediriger = (url, duree) => {
    res.setHeader('Cache-Control', `public, max-age=${duree}`);
    res.redirect(302, url);
  };
  try {
    if (req.query.h !== undefined || estVideo(src)) {
      const hauteur = tailleAutorisee(req.query.h ?? 360, HAUTEURS);
      if (!hauteur) return rediriger(src, 300);
      const url = await renduVideo(src, hauteur);
      // Pas encore prêt : l'original tout de suite, le rendu léger au prochain passage.
      return url ? rediriger(url, 86400) : rediriger(src, 300);
    }
    const largeur = tailleAutorisee(req.query.w, LARGEURS);
    if (!largeur) return rediriger(src, 300);
    rediriger(await varianteImage(src, largeur), 86400);
  } catch (e) {
    console.warn('[ntn] variante', src, e.message);
    rediriger(src, 60);
  }
});
