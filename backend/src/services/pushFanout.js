/**
 * Notifications téléphone « de tout » : messages de groupe privé et de communauté,
 * lives lancés, publications des abonnés mutuels, annonces de l'équipe.
 * Toujours en arrière-plan : un échec ne bloque jamais l'action d'origine.
 */
import { supabase } from '../config/supabase.js';
import { findStudent, keysOf } from '../modules/member/context.js';
import { shouldNotify } from '../modules/member/policy.js';
import { notifyStudentPush } from './pushNotificationService.js';

const MAX_DESTINATAIRES = 500;
const nomDe = (s) => [s?.first_name, s?.last_name].filter(Boolean).join(' ').trim() || 'Un membre';
const extrait = (t, n = 80) => {
  const s = String(t || '').replace(/\s+/g, ' ').trim();
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
};

/** Exécute `fn` pour chaque élément, par lots, sans jamais lever. */
async function parLots(items, fn, taille = 20) {
  for (let i = 0; i < items.length; i += taille) {
    await Promise.allSettled(items.slice(i, i + taille).map(fn));
  }
}

/** Message dans un groupe privé ou une communauté : tous les membres sauf l'auteur. */
export async function pushMessageGroupe(groupId, auteurId, contenu) {
  try {
    const [{ data: g }, { data: membres }, auteur] = await Promise.all([
      supabase.from('organization_groups').select('id, name, type').eq('id', groupId).maybeSingle(),
      supabase.from('student_groups').select('student_id').eq('group_id', groupId).eq('status', 'active').limit(MAX_DESTINATAIRES),
      findStudent(auteurId),
    ]);
    const exclus = new Set(keysOf(auteur).map(String).concat(String(auteurId)));
    const communaute = g?.type === 'public';
    const type = communaute ? 'community_message' : 'group_message';
    const titre = g?.name || (communaute ? 'Communauté' : 'Groupe');
    const corps = `${nomDe(auteur)} : ${extrait(contenu)}`;
    const ids = [...new Set((membres || []).map((m) => String(m.student_id)))].filter((id) => !exclus.has(id));
    await parLots(ids, async (id) => {
      if (!(await shouldNotify(id, communaute ? 'community_post' : 'group_post', { actorId: auteurId, groupId }))) return;
      await notifyStudentPush({ recipientId: id, title: titre, body: corps, data: { type, resource_id: String(groupId), resource_type: 'group' } });
    });
  } catch (e) {
    console.warn('[push] message de groupe :', e.message);
  }
}

/** Abonnés (clés de l'auteur) — optionnellement seulement les mutuels. */
async function abonnes(auteur, { mutuels = false } = {}) {
  const cles = keysOf(auteur).map(String);
  if (!cles.length) return [];
  const { data: f } = await supabase.from('social_follows').select('follower_id').in('following_id', cles).limit(5000);
  let ids = [...new Set((f || []).map((r) => String(r.follower_id)))].filter((id) => !cles.includes(id));
  if (mutuels && ids.length) {
    const { data: s } = await supabase.from('social_follows').select('following_id').in('follower_id', cles).in('following_id', ids).limit(5000);
    const suivis = new Set((s || []).map((r) => String(r.following_id)));
    ids = ids.filter((id) => suivis.has(id));
  }
  return ids.slice(0, MAX_DESTINATAIRES);
}

/** Live lancé : notification (liste + téléphone) à tous les abonnés de l'animateur. */
export async function notifierLive(socialService, hoteId, liveId, titre) {
  try {
    const hote = await findStudent(hoteId);
    if (!hote) return;
    const ids = await abonnes(hote);
    const message = `${nomDe(hote)} est en direct${titre && titre !== 'Live' ? ` : ${extrait(titre, 60)}` : ''}. Rejoignez le live !`;
    await parLots(ids, (id) => socialService._createNotification(id, 'live_started', 'En direct maintenant', message, String(hote.id), String(liveId), 'live'));
  } catch (e) {
    console.warn('[push] live :', e.message);
  }
}

/** Nouvelle publication : abonnés mutuels (ceux déjà alertés par la cloche sont exclus). */
export async function notifierPublicationMutuels(socialService, auteurId, postId, mediaType, dejaAlertes = []) {
  try {
    const auteur = await findStudent(auteurId);
    if (!auteur) return;
    const exclus = new Set(dejaAlertes.map(String));
    const ids = (await abonnes(auteur, { mutuels: true })).filter((id) => !exclus.has(id));
    const label = mediaType === 'reel' ? 'un Reel' : mediaType === 'moment' ? 'un Moment' : mediaType === 'combined' ? 'un Combiné' : 'une publication';
    const type = mediaType === 'reel' ? 'reel' : mediaType === 'moment' ? 'moment' : 'new_post';
    await parLots(ids, (id) => socialService._createNotification(id, type, 'Nouvelle publication', `${nomDe(auteur)} a partagé ${label}.`, String(auteur.id), String(postId), 'post'));
  } catch (e) {
    console.warn('[push] publication :', e.message);
  }
}

/** Annonces de l'équipe (lignes déjà enregistrées dans student_notifications). */
export async function pushAnnonces(lignes) {
  await parLots(lignes || [], (l) =>
    notifyStudentPush({ recipientId: l.student_id, title: l.title || 'Yann', body: l.message || '', data: { type: l.type || 'announcement', resource_id: l.resource_id ? String(l.resource_id) : '', resource_type: l.resource_type || '' } }),
  ).catch(() => undefined);
}
