/**
 * Temps réel de Yann : flux d'événements serveur (Server-Sent Events).
 *
 * - Un client ouvre GET /api/realtime/stream (membre) ou /api/admin/realtime/stream
 *   (console) avec son jeton ; il reçoit des événements JSON `event: <type>`.
 * - `publish()` diffuse un événement à des membres précis (`to`), aux abonnés d'un
 *   auteur (`followersOf`), à tous (`all`) ou aux administrateurs (`admins`).
 * - Plusieurs instances de l'API : les événements passent par Postgres
 *   LISTEN/NOTIFY (canal yann_events) quand DATABASE_URL est défini ; sinon,
 *   diffusion locale (une seule instance).
 * - Charge utile courte (< 7 ko) : le client relit le détail par l'API si besoin.
 */
import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';
import { getPgPool } from '../config/dbPool.js';
import { supabase } from '../config/supabase.js';

const CANAL = 'yann_events';
const local = new EventEmitter();
local.setMaxListeners(0);
const connexions = new Set();
/** Dernière présence connue par identifiant (accusés « distribué » de la messagerie). */
const derniereVue = new Map();
function marquerVu(keys) {
  const t = Date.now();
  for (const k of keys) derniereVue.set(String(k), t);
  if (derniereVue.size > 50000) derniereVue.clear();
}
let ecoute = null; // client pg dédié au LISTEN
let instance = randomUUID();

async function demarrerEcoute() {
  const pool = getPgPool();
  if (!pool || ecoute) return;
  try {
    const client = await pool.connect();
    ecoute = client;
    client.on('notification', (n) => {
      if (n.channel !== CANAL) return;
      try { distribuer(JSON.parse(n.payload)); } catch { /* charge illisible : ignorée */ }
    });
    client.on('error', () => {
      ecoute = null;
      setTimeout(demarrerEcoute, 5000).unref?.();
    });
    await client.query(`LISTEN ${CANAL}`);
  } catch (err) {
    ecoute = null;
    console.warn('[realtime] LISTEN indisponible, diffusion locale :', err.message);
  }
}

function distribuer(evt) {
  local.emit('evt', evt);
  for (const c of connexions) {
    if (!destinataire(c, evt)) continue;
    envoyer(c.res, evt.type, evt.data, evt.id);
  }
}

function destinataire(c, evt) {
  if (evt.audience === 'admins') return c.admin;
  if (c.admin && evt.audience !== 'all') return false;
  if (evt.audience === 'all') return true;
  if (evt.exclude?.some((k) => c.keys.has(String(k)))) return false;
  if (evt.to?.some((k) => c.keys.has(String(k)))) return true;
  if (evt.followersOf && c.followed.has(String(evt.followersOf))) return true;
  return false;
}

function envoyer(res, type, data, id) {
  try {
    res.write(`${id ? `id: ${id}\n` : ''}event: ${type}\ndata: ${JSON.stringify(data ?? {})}\n\n`);
  } catch { /* connexion fermée */ }
}

/**
 * Publie un événement.
 * @param {{type: string, data?: object, to?: string[], followersOf?: string, exclude?: string[], audience?: 'all'|'admins'}} evt
 */
export function publish(evt) {
  const e = { ...evt, id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, from: instance };
  const pool = getPgPool();
  const charge = JSON.stringify(e);
  if (pool && ecoute && charge.length < 7000) {
    pool.query('SELECT pg_notify($1, $2)', [CANAL, charge]).catch(() => distribuer(e));
  } else {
    distribuer(e);
  }
}

/** Abonnés suivis par un membre (pour les événements `followersOf`). */
async function suivis(keys) {
  try {
    const { data } = await supabase.from('social_follows').select('following_id').in('follower_id', [...keys]).limit(5000);
    return new Set((data || []).map((r) => String(r.following_id)));
  } catch {
    return new Set();
  }
}

/**
 * Ouvre le flux pour la requête authentifiée.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {{keys: Iterable<string>, admin?: boolean}} qui
 */
export async function ouvrirFlux(req, res, { keys, admin = false }) {
  demarrerEcoute();
  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders?.();
  res.write('retry: 3000\n\n');
  const c = { res, keys: new Set([...keys].map(String)), admin, followed: admin ? new Set() : await suivis(keys) };
  connexions.add(c);
  if (!admin) {
    marquerVu(c.keys);
  }
  envoyer(res, 'ready', { at: new Date().toISOString() });
  const battement = setInterval(() => {
    try { res.write(': ping\n\n'); } catch { /* fermé */ }
    if (!admin) marquerVu(c.keys);
  }, 25_000);
  battement.unref?.();
  // Rafraîchit la liste des comptes suivis quand ce membre suit / ne suit plus quelqu'un.
  const majSuivis = (evt) => {
    if (evt.type === 'follow:changed' && evt.to?.some((k) => c.keys.has(String(k)))) suivis(c.keys).then((s) => { c.followed = s; });
  };
  local.on('evt', majSuivis);
  req.on('close', () => {
    clearInterval(battement);
    local.off('evt', majSuivis);
    connexions.delete(c);
    if (!admin) marquerVu(c.keys);
  });
}

/**
 * Présence des membres : en ligne maintenant (flux ouvert sur cette instance)
 * et dernière présence connue (horodatage ms), pour les accusés de la messagerie.
 */
export function presence(ids) {
  const sortie = {};
  for (const id of ids) {
    const k = String(id);
    const online = [...connexions].some((c) => !c.admin && c.keys.has(k));
    sortie[k] = { online, lastSeen: online ? Date.now() : (derniereVue.get(k) || null) };
  }
  return sortie;
}

/** Nombre de connexions ouvertes (supervision). */
export function connexionsOuvertes() {
  return { membres: [...connexions].filter((c) => !c.admin).length, admins: [...connexions].filter((c) => c.admin).length };
}

/** Pour les tests : branche un écouteur local et renvoie de quoi le retirer. */
export function _ecouterLocal(f) {
  local.on('evt', f);
  return () => local.off('evt', f);
}
