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

export const ntnRouter = express.Router();
export const mediaRouter = express.Router();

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
    const presents = new Set(sortie.posts.map((p) => String(p.id)));
    // Absent = supprimé ou invisible pour ce lecteur : le client l'oublie (retrait).
    sortie.absents = ids.filter((id) => !presents.has(id));
    sortie.etats = posts.map(etatVivant);
    res.json(sortie);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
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
