/**
 * Appels audio / vidéo (tête-à-tête et groupe) et lives — signalisation WebRTC.
 *
 * Les médias passent directement entre les appareils (WebRTC, maillage pair à
 * pair : jusqu'à 8 personnes en appel, 60 spectateurs par live) ; le serveur ne
 * fait que la mise en relation : sonnerie, acceptation, échange des offres SDP et
 * des candidats ICE par le flux temps réel (événements call:* et live:*).
 *
 * État en mémoire (une instance d'API) : un appel ou un live disparaît au
 * redémarrage, les clients le détectent (call:ended / live:ended).
 *
 *   GET  /api/rtc/ice                       serveurs STUN/TURN
 *   POST /api/rtc/calls                     { conversationId | groupId, kind } → sonne
 *   POST /api/rtc/calls/:id/accept|decline|leave
 *   POST /api/rtc/calls/:id/invite          { memberId } → fait sonner un abonné mutuel
 *   GET  /api/rtc/mutuals                   mes abonnés mutuels (invitations)
 *   POST /api/rtc/signal                    { callId | liveId, to, data }
 *   GET  /api/rtc/lives                     lives en cours (comptes suivis d'abord)
 *   POST /api/rtc/lives                     { title } → démarre un live
 *   POST /api/rtc/lives/:id/join|leave|end|comment|react
 *   GET  /api/rtc/lives/:id/comments        commentaires du live (200 derniers)
 *   POST /api/rtc/lives/:id/request         un spectateur demande à monter sur le live
 *   POST /api/rtc/lives/:id/guests/:mid     { accept: true|false } l'animateur répond
 *   POST /api/rtc/lives/:id/guests/:mid/leave  l'invité redescend (ou l'animateur le retire)
 *
 * Appeler quelqu'un en tête-à-tête, ou l'inviter dans un appel, demande un
 * abonnement mutuel (chacun suit l'autre).
 */
import express from 'express';
import { createHmac, randomUUID } from 'node:crypto';
import { authenticateToken } from '../../middleware/auth.js';
import { resolveCallerIds } from '../../platform/identity.js';
import { publish } from '../../platform/realtime.js';
import { db } from '../member/db.js';
import { findStudent, keysOf } from '../member/context.js';
import { assertNotBlocked, blockedPeers, follows } from '../member/policy.js';
import { notifyStudentPush } from '../../services/pushNotificationService.js';
import { notifierLive } from '../../services/pushFanout.js';
import { socialService } from '../../services/socialService.js';

const router = express.Router();
router.use(authenticateToken);

export const MAX_APPEL = 8;
export const MAX_SPECTATEURS = 60;
export const MAX_INVITES_LIVE = 3;
const MAX_COMMENTAIRES = 200;
const SONNERIE_MS = 45_000;

/** Appels et lives en cours (mémoire). */
export const appels = new Map();
export const lives = new Map();

const erreur = (status, message) => Object.assign(new Error(message), { status });
const h = (f) => async (req, res) => {
  try {
    res.json(await f(req, res));
  } catch (e) {
    res.status(e.status || 500).json({
      error: e.message,
      ...(e.code ? { code: e.code } : {}),
    });
  }
};

async function profil(id) {
  try {
    const { data } = await db().from('students').select('id, uid, first_name, last_name, avatar_url, settings').or(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id)) ? `id.eq.${id},uid.eq.${id}` : `uid.eq.${id}`).limit(1);
    const s = data?.[0];
    if (!s) return { id: String(id), name: 'Membre' };
    return { id: String(id), name: [s.first_name, s.last_name].filter(Boolean).join(' ') || s.settings?.username || 'Membre', username: s.settings?.username || null, avatar_url: s.avatar_url || null };
  } catch {
    return { id: String(id), name: 'Membre' };
  }
}

/** Chacun suit-il l'autre ? */
export async function mutuels(aAny, bAny) {
  const [a, b] = await Promise.all([findStudent(aAny), findStudent(bAny)]);
  if (!a || !b) return false;
  const [ab, ba] = await Promise.all([follows(keysOf(a), keysOf(b)), follows(keysOf(b), keysOf(a))]);
  return ab && ba;
}

const PAS_MUTUEL = 'Pour appeler ce membre, vous devez vous suivre mutuellement.';

/** Mon identifiant tel qu'il figure dans la liste (conversation, groupe). */
const moiDans = (keys, liste) => liste.find((x) => keys.has(String(x))) || null;

/**
 * Serveurs ICE : STUN public, puis le relais TURN de Yann.
 * Identifiants TURN éphémères (schéma « TURN REST » de coturn) : nom
 * « expiration:membre », mot de passe = HMAC-SHA1(secret partagé, nom). Le secret
 * est généré sur le serveur (volume des secrets) et n'est jamais transmis.
 */
export function iceServers(membre = 'invite') {
  const servers = [
    {
      urls: [
        'stun:stun.l.google.com:19302',
        'stun:stun1.l.google.com:19302',
        'stun:stun2.l.google.com:19302',
        'stun:stun.cloudflare.com:3478',
      ],
    },
  ];
  // Le relais écoute sur l'adresse publique du VPS (Cloudflare ne relaie pas l'UDP).
  const hote = process.env.TURN_HOST || (process.env.TURN_SECRET ? '93.188.165.202' : '');
  const defaut = hote ? `turn:${hote}:3478?transport=udp,turn:${hote}:3478?transport=tcp` : '';
  const urls = (process.env.TURN_URL || defaut).split(',').map((u) => u.trim()).filter(Boolean);
  if (!urls.length) return servers;
  if (process.env.TURN_SECRET) {
    const username = `${Math.floor(Date.now() / 1000) + 12 * 3600}:${String(membre).replace(/:/g, '')}`;
    const credential = createHmac('sha1', process.env.TURN_SECRET).update(username).digest('base64');
    servers.push({ urls, username, credential });
  } else if (process.env.TURN_USERNAME) {
    servers.push({ urls, username: process.env.TURN_USERNAME, credential: process.env.TURN_CREDENTIAL || '' });
  }
  return servers;
}

router.get('/ice', h(async (req) => ({ iceServers: iceServers([...(await resolveCallerIds(req))][0]) })));

/** Vérifie si l'appelant peut appeler un membre (non bloqué + suivi mutuel obligatoire). */
router.get('/can-call/:memberId', h(async (req) => {
  const keys = [...(await resolveCallerIds(req))];
  const moi = keys[0];
  const cible = String(req.params.memberId || '').trim();
  if (!moi || !cible) throw erreur(400, 'Membre requis.');
  try {
    await assertNotBlocked(moi, cible, 'Vous ne pouvez pas appeler ce membre.');
  } catch (e) {
    return { allowed: false, mutual: false, blocked: true, reason: e.message };
  }
  const ok = await mutuels(moi, cible);
  return { allowed: ok, mutual: ok, blocked: false, reason: ok ? null : PAS_MUTUEL };
}));

/** Vue publique d'un appel. */
const vueAppel = (a) => ({ id: a.id, kind: a.kind, group: a.group, from: a.from, participants: a.participants, joined: [...a.joined], startedAt: a.startedAt, invited: a.invites ? [...a.invites.keys()] : [] });

function finir(a, raison) {
  if (!appels.has(a.id)) return;
  appels.delete(a.id);
  clearTimeout(a.minuterie);
  publish({ type: 'call:ended', to: a.participants, data: { callId: a.id, reason: raison } });
  // Trace dans la conversation : « Appel vidéo · 3 min » ou « Appel manqué ».
  if (a.conversationId) {
    const duree = a.connectedAt ? Math.round((Date.now() - a.connectedAt) / 1000) : 0;
    const texte = duree ? `${a.kind === 'video' ? 'Appel vidéo' : 'Appel audio'} · ${duree >= 60 ? `${Math.round(duree / 60)} min` : `${duree} s`}` : `${a.kind === 'video' ? 'Appel vidéo' : 'Appel audio'} manqué`;
    db().from('direct_messages').insert({ conversation_id: a.conversationId, sender_id: a.from.id, sender_type: 'student', content: texte, media_type: 'call' }).then(() => {
      publish({ type: 'message:new', to: a.participants, data: { conversationId: a.conversationId } });
    }, () => null);
  }
}

router.post('/calls', h(async (req) => {
  const keys = await resolveCallerIds(req);
  const kind = req.body?.kind === 'video' ? 'video' : 'audio';
  let participants = [];
  let group = null;
  let conversationId = null;
  if (req.body?.conversationId) {
    conversationId = String(req.body.conversationId);
    const { data } = await db().from('conversation_participants').select('user_id').eq('conversation_id', conversationId);
    participants = (data || []).map((p) => String(p.user_id));
  } else if (req.body?.groupId) {
    const { data: g } = await db().from('organization_groups').select('id, name, avatar_url').eq('id', req.body.groupId).maybeSingle();
    if (!g) throw erreur(404, 'Espace introuvable.');
    const { data } = await db().from('student_groups').select('student_id').eq('group_id', g.id).eq('status', 'active').limit(200);
    participants = (data || []).map((p) => String(p.student_id));
    group = { id: String(g.id), name: g.name, avatar_url: g.avatar_url || null };
  } else {
    throw erreur(400, 'Conversation ou espace requis.');
  }
  const moi = moiDans(keys, participants);
  if (!moi) throw erreur(403, 'Vous ne faites pas partie de cette conversation.');
  const autres = participants.filter((p) => p !== moi);
  if (!autres.length) throw erreur(400, 'Personne à appeler.');
  if (!group) {
    for (const o of autres) {
      await assertNotBlocked(moi, o, 'Vous ne pouvez pas appeler ce membre.');
      if (autres.length === 1 && !(await mutuels(moi, o))) throw Object.assign(erreur(403, PAS_MUTUEL), { code: 'NOT_MUTUAL' });
    }
  }
  // Déjà en appel dans cette conversation : on rejoint l'appel existant.
  const existant = [...appels.values()].find((a) => (conversationId && a.conversationId === conversationId) || (group && a.group?.id === group.id));
  if (existant) return { call: vueAppel(existant), me: moi, iceServers: iceServers(moi), existing: true };
  const a = {
    id: randomUUID(),
    kind,
    conversationId,
    group,
    from: await profil(moi),
    participants,
    joined: new Set([moi]),
    startedAt: new Date().toISOString(),
    connectedAt: null,
  };
  a.minuterie = setTimeout(() => { if (a.joined.size < 2) finir(a, 'no-answer'); }, SONNERIE_MS);
  appels.set(a.id, a);
  publish({ type: 'call:incoming', to: autres, data: { call: vueAppel(a) } });
  // Téléphone verrouillé ou app fermée : notification d'appel (canal « Appels »).
  const titre = a.group ? `${a.from.name} · ${a.group.name}` : a.from.name;
  for (const o of autres) {
    notifyStudentPush({ recipientId: o, title: titre, body: kind === 'video' ? 'Appel vidéo entrant' : 'Appel vocal entrant', data: { type: 'call', kind: a.kind, resource_id: a.id, resource_type: 'call', conversation_id: conversationId || '', group_id: a.group?.id || '' } }).catch(() => undefined);
  }
  return { call: vueAppel(a), me: moi, iceServers: iceServers(moi) };
}));

function appelDe(id) {
  const a = appels.get(String(id));
  if (!a) throw erreur(404, 'Cet appel est terminé.');
  return a;
}

// Ouverture depuis une notification : l'appel sonne-t-il encore ?
router.get('/calls/:id', h(async (req) => {
  const keys = await resolveCallerIds(req);
  const a = appelDe(req.params.id);
  if (!moiDans(keys, a.participants)) throw erreur(403, 'Vous n’êtes pas invité à cet appel.');
  return { call: vueAppel(a) };
}));

router.post('/calls/:id/accept', h(async (req) => {
  const keys = await resolveCallerIds(req);
  const a = appelDe(req.params.id);
  const moi = moiDans(keys, a.participants);
  if (!moi) throw erreur(403, 'Vous n’êtes pas invité à cet appel.');
  if (a.joined.size >= MAX_APPEL && !a.joined.has(moi)) throw erreur(409, `Cet appel est complet (${MAX_APPEL} personnes).`);
  const deja = [...a.joined].filter((p) => p !== moi);
  a.invites?.delete(moi);
  a.joined.add(moi);
  a.connectedAt ??= Date.now();
  publish({ type: 'call:joined', to: a.participants, data: { callId: a.id, member: await profil(moi) } });
  // Le nouveau venu enverra une offre à chacun des présents.
  return { call: vueAppel(a), me: moi, peers: await Promise.all(deja.map(profil)), iceServers: iceServers(moi) };
}));

router.post('/calls/:id/decline', h(async (req) => {
  const keys = await resolveCallerIds(req);
  const a = appelDe(req.params.id);
  const moi = moiDans(keys, a.participants);
  if (!moi) throw erreur(403, 'Vous n’êtes pas invité à cet appel.');
  const invite = a.invites?.delete(moi);
  publish({ type: 'call:declined', to: a.participants, data: { callId: a.id, memberId: moi } });
  // Tête-à-tête refusé : l'appel s'arrête (pas un invité qui décline en cours d'appel).
  if (!a.group && !invite && a.joined.size < 2) finir(a, 'declined');
  return { ok: true };
}));

router.post('/calls/:id/leave', h(async (req) => {
  const keys = await resolveCallerIds(req);
  const a = appels.get(String(req.params.id));
  if (!a) return { ok: true };
  const moi = moiDans(keys, a.participants);
  if (!moi) throw erreur(403, 'Vous n’êtes pas dans cet appel.');
  a.joined.delete(moi);
  publish({ type: 'call:left', to: a.participants, data: { callId: a.id, memberId: moi } });
  if (a.joined.size < 2 && (!a.group || a.joined.size === 0)) finir(a, 'hangup');
  return { ok: true };
}));

/** Mes abonnés mutuels (pour inviter dans un appel). */
router.get('/mutuals', h(async (req) => {
  const keys = [...(await resolveCallerIds(req))];
  const suivis = (await db().from('social_follows').select('following_id').in('follower_id', keys).limit(3000)).data || [];
  const ids = [...new Set(suivis.map((r) => String(r.following_id)))];
  if (!ids.length) return [];
  const retour = (await db().from('social_follows').select('follower_id').in('follower_id', ids).in('following_id', keys).limit(3000)).data || [];
  const mutuelsIds = [...new Set(retour.map((r) => String(r.follower_id)))];
  const moi = await findStudent(keys[0]);
  const bloques = moi ? await blockedPeers(String(moi.id)) : new Set();
  const q = String(req.query.q || '').trim().toLowerCase();
  const profils = (await Promise.all(mutuelsIds.slice(0, 300).map(profil))).filter((p) => !bloques.has(p.id) && !keys.includes(p.id));
  const vus = new Set();
  return profils
    .filter((p) => !vus.has(p.id) && vus.add(p.id))
    .filter((p) => !q || p.name.toLowerCase().includes(q) || String(p.username || '').toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}));

/** Inviter un abonné mutuel dans un appel en cours : il reçoit la sonnerie. */
router.post('/calls/:id/invite', h(async (req) => {
  const keys = await resolveCallerIds(req);
  const a = appelDe(req.params.id);
  const moi = moiDans(keys, [...a.joined]);
  if (!moi) throw erreur(403, 'Rejoignez l’appel pour inviter quelqu’un.');
  const cible = await findStudent(req.body?.memberId);
  if (!cible) throw erreur(404, 'Membre introuvable.');
  const id = String(cible.id);
  if (a.joined.has(id) || keysOf(cible).some((k) => a.joined.has(k))) throw erreur(409, 'Cette personne est déjà dans l’appel.');
  if (a.joined.size + (a.invites?.size || 0) >= MAX_APPEL) throw erreur(409, `Un appel compte au plus ${MAX_APPEL} personnes.`);
  await assertNotBlocked(moi, id, 'Vous ne pouvez pas inviter ce membre.');
  if (!(await mutuels(moi, id))) throw Object.assign(erreur(403, 'Vous ne pouvez inviter que vos abonnés mutuels.'), { code: 'NOT_MUTUAL' });
  if (!a.participants.includes(id)) a.participants.push(id);
  a.invites ??= new Map();
  const hote = await profil(moi);
  a.invites.set(id, hote);
  // L'invitation expire si personne ne répond.
  setTimeout(() => { if (a.invites?.get(id) === hote && !a.joined.has(id)) { a.invites.delete(id); publish({ type: 'call:invite-expired', to: [...a.joined], data: { callId: a.id, memberId: id } }); } }, SONNERIE_MS).unref?.();
  publish({ type: 'call:incoming', to: [id], data: { call: vueAppel(a), invitedBy: hote } });
  publish({ type: 'call:invited', to: [...a.joined], data: { callId: a.id, member: await profil(id), by: hote } });
  notifyStudentPush({ recipientId: id, title: hote.name, body: `${hote.name} vous invite à un ${a.kind === 'video' ? 'appel vidéo' : 'appel vocal'}`, data: { type: 'call', kind: a.kind, resource_id: a.id, resource_type: 'call', conversation_id: '', group_id: a.group?.id || '' } }).catch(() => undefined);
  return { ok: true, call: vueAppel(a) };
}));

/** Relais des offres / réponses / candidats ICE vers un participant précis. */
router.post('/signal', h(async (req) => {
  const keys = await resolveCallerIds(req);
  const to = String(req.body?.to || '');
  const data = req.body?.data;
  if (!to || !data || JSON.stringify(data).length > 60_000) throw erreur(400, 'Signal invalide.');
  if (req.body?.callId) {
    const a = appelDe(req.body.callId);
    const moi = moiDans(keys, [...a.joined]);
    if (!moi || !a.participants.includes(to)) throw erreur(403, 'Signal refusé.');
    publish({ type: 'call:signal', to: [to], data: { callId: a.id, from: moi, data } });
  } else if (req.body?.liveId) {
    const l = liveDe(req.body.liveId);
    const membres = [l.host.id, ...l.viewers.keys()];
    const moi = moiDans(keys, membres);
    if (!moi || !membres.includes(to)) throw erreur(403, 'Signal refusé.');
    publish({ type: 'live:signal', to: [to], data: { liveId: l.id, from: moi, data } });
  } else {
    throw erreur(400, 'Appel ou live requis.');
  }
  return { ok: true };
}));

/* ───────────────────────── Lives ───────────────────────── */

const vueLive = (l) => ({ id: l.id, title: l.title, host: l.host, viewers: l.viewers.size, startedAt: l.startedAt, likes: l.likes, guests: [...(l.guests?.values() || [])] });
const membresLive = (l) => [l.host.id, ...l.viewers.keys()];

function liveDe(id) {
  const l = lives.get(String(id));
  if (!l) throw erreur(404, 'Ce live est terminé.');
  return l;
}

function finirLive(l) {
  if (!lives.has(l.id)) return;
  lives.delete(l.id);
  publish({ type: 'live:ended', audience: 'all', data: { liveId: l.id } });
}

router.get('/lives', h(async (req) => {
  const keys = [...(await resolveCallerIds(req))];
  let suivis = new Set();
  try {
    const { data } = await db().from('social_follows').select('following_id').in('follower_id', keys).limit(3000);
    suivis = new Set((data || []).map((r) => String(r.following_id)));
  } catch { /* liste sans tri social */ }
  return [...lives.values()]
    .map((l) => ({ ...vueLive(l), following: suivis.has(l.host.id) }))
    .sort((a, b) => Number(b.following) - Number(a.following) || b.viewers - a.viewers);
}));

router.post('/lives', h(async (req) => {
  const keys = await resolveCallerIds(req);
  const moi = String(req.user.userId);
  const deja = [...lives.values()].find((l) => keys.has(l.host.id));
  if (deja) finirLive(deja);
  const l = {
    id: randomUUID(),
    title: String(req.body?.title || '').trim().slice(0, 120) || 'Live',
    host: await profil(moi),
    viewers: new Map(),
    guests: new Map(),
    requests: new Map(),
    comments: [],
    likes: 0,
    startedAt: new Date().toISOString(),
    vuA: Date.now(),
  };
  lives.set(l.id, l);
  publish({ type: 'live:started', followersOf: moi, data: { live: vueLive(l) } });
  publish({ type: 'live:list', audience: 'all', data: { liveId: l.id } });
  notifierLive(socialService, moi, l.id, l.title);
  return { live: vueLive(l), me: moi, iceServers: iceServers(moi) };
}));

router.post('/lives/:id/join', h(async (req) => {
  const keys = await resolveCallerIds(req);
  const l = liveDe(req.params.id);
  if (keys.has(l.host.id)) throw erreur(400, 'Vous animez ce live.');
  if (l.viewers.size >= MAX_SPECTATEURS) throw erreur(409, 'Ce live est complet pour le moment.');
  const moi = String(req.user.userId);
  await assertNotBlocked(moi, l.host.id, 'Ce live n’est pas accessible.');
  const p = await profil(moi);
  l.viewers.set(moi, p);
  // L'animateur et les invités sur scène envoient leur flux au nouveau spectateur (offres WebRTC).
  publish({ type: 'live:viewer', to: [l.host.id, ...l.guests.keys()], data: { liveId: l.id, viewer: p, viewers: l.viewers.size } });
  publish({ type: 'live:count', to: membresLive(l), data: { liveId: l.id, viewers: l.viewers.size } });
  return { live: vueLive(l), me: moi, iceServers: iceServers(moi), comments: l.comments.slice(-50) };
}));

router.post('/lives/:id/leave', h(async (req) => {
  const l = lives.get(String(req.params.id));
  if (!l) return { ok: true };
  const moi = String(req.user.userId);
  if (l.viewers.delete(moi)) {
    l.requests.delete(moi);
    if (l.guests.delete(moi)) publish({ type: 'live:guest-left', to: membresLive(l), data: { liveId: l.id, memberId: moi, guests: [...l.guests.values()] } });
    publish({ type: 'live:left', to: [l.host.id, ...l.guests.keys()], data: { liveId: l.id, viewerId: moi } });
    publish({ type: 'live:count', to: [l.host.id, ...l.viewers.keys()], data: { liveId: l.id, viewers: l.viewers.size } });
  }
  return { ok: true };
}));

// L'animateur signale sa présence toutes les 20 s ; sans signe depuis 60 s, le live s'arrête.
router.post('/lives/:id/ping', h(async (req) => {
  const keys = await resolveCallerIds(req);
  const l = liveDe(req.params.id);
  if (keys.has(l.host.id)) l.vuA = Date.now();
  return { viewers: l.viewers.size, likes: l.likes };
}));
setInterval(() => {
  for (const l of lives.values()) if (Date.now() - (l.vuA || Date.parse(l.startedAt)) > 60_000) finirLive(l);
}, 15_000).unref?.();

router.post('/lives/:id/end', h(async (req) => {
  const keys = await resolveCallerIds(req);
  const l = liveDe(req.params.id);
  if (!keys.has(l.host.id)) throw erreur(403, 'Seul l’animateur peut terminer ce live.');
  finirLive(l);
  return { ok: true, viewers: l.viewers.size, likes: l.likes };
}));

router.post('/lives/:id/comment', h(async (req) => {
  const l = liveDe(req.params.id);
  const text = String(req.body?.text || '').trim().slice(0, 300);
  if (!text) throw erreur(400, 'Commentaire vide.');
  const moi = String(req.user.userId);
  const auteur = l.viewers.get(moi) || (moi === l.host.id ? l.host : await profil(moi));
  const comment = { id: randomUUID(), text, author: auteur, at: new Date().toISOString() };
  l.comments.push(comment);
  if (l.comments.length > MAX_COMMENTAIRES) l.comments.splice(0, l.comments.length - MAX_COMMENTAIRES);
  publish({ type: 'live:comment', to: membresLive(l), data: { liveId: l.id, comment } });
  return { ok: true, comment };
}));

router.post('/lives/:id/react', h(async (req) => {
  const l = liveDe(req.params.id);
  l.likes += 1;
  publish({ type: 'live:react', to: membresLive(l), data: { liveId: l.id, likes: l.likes, emoji: ['❤️', '🔥', '👏', '😂'].includes(req.body?.emoji) ? req.body.emoji : '❤️' } });
  return { likes: l.likes };
}));

router.get('/lives/:id/comments', h(async (req) => {
  const l = liveDe(req.params.id);
  const keys = await resolveCallerIds(req);
  if (!moiDans(keys, membresLive(l))) throw erreur(403, 'Rejoignez le live pour voir les commentaires.');
  return l.comments;
}));

/** Un spectateur demande à monter sur le live (écran partagé). */
router.post('/lives/:id/request', h(async (req) => {
  const l = liveDe(req.params.id);
  const keys = await resolveCallerIds(req);
  const moi = moiDans(keys, [...l.viewers.keys()]);
  if (!moi) throw erreur(403, 'Rejoignez le live pour demander à y participer.');
  if (l.guests.has(moi)) throw erreur(409, 'Vous êtes déjà sur le live.');
  if (l.guests.size >= MAX_INVITES_LIVE) throw erreur(409, `Le live compte déjà ${MAX_INVITES_LIVE} invités.`);
  const p = l.viewers.get(moi);
  l.requests.set(moi, p);
  publish({ type: 'live:request', to: [l.host.id], data: { liveId: l.id, member: p, requests: [...l.requests.values()] } });
  return { ok: true };
}));

/** L'animateur accepte ou refuse une demande. */
router.post('/lives/:id/guests/:mid', h(async (req) => {
  const l = liveDe(req.params.id);
  const keys = await resolveCallerIds(req);
  if (!keys.has(l.host.id)) throw erreur(403, 'Seul l’animateur peut répondre.');
  const mid = String(req.params.mid);
  const p = l.requests.get(mid) || l.viewers.get(mid);
  if (!p || !l.viewers.has(mid)) throw erreur(404, 'Ce spectateur a quitté le live.');
  l.requests.delete(mid);
  if (req.body?.accept === false) {
    publish({ type: 'live:request-declined', to: [mid], data: { liveId: l.id } });
    return { ok: true, requests: [...l.requests.values()] };
  }
  if (l.guests.size >= MAX_INVITES_LIVE && !l.guests.has(mid)) throw erreur(409, `Le live compte déjà ${MAX_INVITES_LIVE} invités.`);
  l.guests.set(mid, p);
  // L'invité envoie maintenant son flux à tout le monde ; chacun l'affiche à côté de l'animateur.
  publish({ type: 'live:guest', to: membresLive(l), data: { liveId: l.id, member: p, guests: [...l.guests.values()], members: membresLive(l) } });
  return { ok: true, requests: [...l.requests.values()], guests: [...l.guests.values()] };
}));

/** L'invité quitte la scène (ou l'animateur le retire) : il redevient spectateur. */
router.post('/lives/:id/guests/:mid/leave', h(async (req) => {
  const l = liveDe(req.params.id);
  const keys = await resolveCallerIds(req);
  const mid = String(req.params.mid);
  if (!keys.has(l.host.id) && !keys.has(mid)) throw erreur(403, 'Action réservée à l’animateur ou à l’invité.');
  if (l.guests.delete(mid)) publish({ type: 'live:guest-left', to: membresLive(l), data: { liveId: l.id, memberId: mid, guests: [...l.guests.values()] } });
  return { ok: true, guests: [...l.guests.values()] };
}));

export default router;
