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
 *   POST /api/rtc/signal                    { callId | liveId, to, data }
 *   GET  /api/rtc/lives                     lives en cours (comptes suivis d'abord)
 *   POST /api/rtc/lives                     { title } → démarre un live
 *   POST /api/rtc/lives/:id/join|leave|end|comment|react
 */
import express from 'express';
import { createHmac, randomUUID } from 'node:crypto';
import { authenticateToken } from '../../middleware/auth.js';
import { resolveCallerIds } from '../../platform/identity.js';
import { publish } from '../../platform/realtime.js';
import { supabase } from '../../config/supabase.js';
import { assertNotBlocked } from '../member/policy.js';
import { notifyStudentPush } from '../../services/pushNotificationService.js';

const router = express.Router();
router.use(authenticateToken);

export const MAX_APPEL = 8;
export const MAX_SPECTATEURS = 60;
const SONNERIE_MS = 45_000;

/** Appels et lives en cours (mémoire). */
export const appels = new Map();
export const lives = new Map();

const erreur = (status, message) => Object.assign(new Error(message), { status });
const h = (f) => async (req, res) => {
  try { res.json(await f(req, res)); } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
};

async function profil(id) {
  try {
    const { data } = await supabase.from('students').select('id, uid, first_name, last_name, avatar_url, settings').or(`id.eq.${id},uid.eq.${id}`).limit(1);
    const s = data?.[0];
    if (!s) return { id: String(id), name: 'Membre' };
    return { id: String(id), name: [s.first_name, s.last_name].filter(Boolean).join(' ') || s.settings?.username || 'Membre', username: s.settings?.username || null, avatar_url: s.avatar_url || null };
  } catch {
    return { id: String(id), name: 'Membre' };
  }
}

/** Mon identifiant tel qu'il figure dans la liste (conversation, groupe). */
const moiDans = (keys, liste) => liste.find((x) => keys.has(String(x))) || null;

/**
 * Serveurs ICE : STUN public, puis le relais TURN de Yann.
 * Identifiants TURN éphémères (schéma « TURN REST » de coturn) : nom
 * « expiration:membre », mot de passe = HMAC-SHA1(secret partagé, nom). Le secret
 * est généré sur le serveur (volume des secrets) et n'est jamais transmis.
 */
export function iceServers(membre = 'invite') {
  const servers = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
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

/** Vue publique d'un appel. */
const vueAppel = (a) => ({ id: a.id, kind: a.kind, group: a.group, from: a.from, participants: a.participants, joined: [...a.joined], startedAt: a.startedAt });

function finir(a, raison) {
  if (!appels.has(a.id)) return;
  appels.delete(a.id);
  clearTimeout(a.minuterie);
  publish({ type: 'call:ended', to: a.participants, data: { callId: a.id, reason: raison } });
  // Trace dans la conversation : « Appel vidéo · 3 min » ou « Appel manqué ».
  if (a.conversationId) {
    const duree = a.connectedAt ? Math.round((Date.now() - a.connectedAt) / 1000) : 0;
    const texte = duree ? `${a.kind === 'video' ? 'Appel vidéo' : 'Appel audio'} · ${duree >= 60 ? `${Math.round(duree / 60)} min` : `${duree} s`}` : `${a.kind === 'video' ? 'Appel vidéo' : 'Appel audio'} manqué`;
    supabase.from('direct_messages').insert({ conversation_id: a.conversationId, sender_id: a.from.id, sender_type: 'student', content: texte, media_type: 'call' }).then(() => {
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
    const { data } = await supabase.from('conversation_participants').select('user_id').eq('conversation_id', conversationId);
    participants = (data || []).map((p) => String(p.user_id));
  } else if (req.body?.groupId) {
    const { data: g } = await supabase.from('organization_groups').select('id, name, avatar_url').eq('id', req.body.groupId).maybeSingle();
    if (!g) throw erreur(404, 'Espace introuvable.');
    const { data } = await supabase.from('student_groups').select('student_id').eq('group_id', g.id).eq('status', 'active').limit(200);
    participants = (data || []).map((p) => String(p.student_id));
    group = { id: String(g.id), name: g.name, avatar_url: g.avatar_url || null };
  } else {
    throw erreur(400, 'Conversation ou espace requis.');
  }
  const moi = moiDans(keys, participants);
  if (!moi) throw erreur(403, 'Vous ne faites pas partie de cette conversation.');
  const autres = participants.filter((p) => p !== moi);
  if (!autres.length) throw erreur(400, 'Personne à appeler.');
  if (!group) for (const o of autres) await assertNotBlocked(moi, o, 'Vous ne pouvez pas appeler ce membre.');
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
    notifyStudentPush({ recipientId: o, title: titre, body: kind === 'video' ? 'Appel vidéo entrant' : 'Appel vocal entrant', data: { type: 'call', resource_id: a.id, resource_type: 'call', conversation_id: conversationId || '', group_id: a.group?.id || '' } }).catch(() => undefined);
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
  publish({ type: 'call:declined', to: a.participants, data: { callId: a.id, memberId: moi } });
  // Tête-à-tête refusé : l'appel s'arrête.
  if (!a.group && a.joined.size < 2) finir(a, 'declined');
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

const vueLive = (l) => ({ id: l.id, title: l.title, host: l.host, viewers: l.viewers.size, startedAt: l.startedAt, likes: l.likes });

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
    const { data } = await supabase.from('social_follows').select('following_id').in('follower_id', keys).limit(3000);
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
    likes: 0,
    startedAt: new Date().toISOString(),
    vuA: Date.now(),
  };
  lives.set(l.id, l);
  publish({ type: 'live:started', followersOf: moi, data: { live: vueLive(l) } });
  publish({ type: 'live:list', audience: 'all', data: { liveId: l.id } });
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
  // L'animateur envoie son flux au nouveau spectateur (offre WebRTC).
  publish({ type: 'live:viewer', to: [l.host.id], data: { liveId: l.id, viewer: p, viewers: l.viewers.size } });
  publish({ type: 'live:count', to: [l.host.id, ...l.viewers.keys()], data: { liveId: l.id, viewers: l.viewers.size } });
  return { live: vueLive(l), me: moi, iceServers: iceServers(moi) };
}));

router.post('/lives/:id/leave', h(async (req) => {
  const l = lives.get(String(req.params.id));
  if (!l) return { ok: true };
  const moi = String(req.user.userId);
  if (l.viewers.delete(moi)) {
    publish({ type: 'live:left', to: [l.host.id], data: { liveId: l.id, viewerId: moi } });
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
  publish({ type: 'live:comment', to: [l.host.id, ...l.viewers.keys()], data: { liveId: l.id, comment: { id: randomUUID(), text, author: auteur, at: new Date().toISOString() } } });
  return { ok: true };
}));

router.post('/lives/:id/react', h(async (req) => {
  const l = liveDe(req.params.id);
  l.likes += 1;
  publish({ type: 'live:react', to: [l.host.id, ...l.viewers.keys()], data: { liveId: l.id, likes: l.likes, emoji: ['❤️', '🔥', '👏', '😂'].includes(req.body?.emoji) ? req.body.emoji : '❤️' } });
  return { likes: l.likes };
}));

export default router;
