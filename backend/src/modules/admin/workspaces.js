/**
 * Espaces de travail de la console : modération, gestion administrative (bureau)
 * et gestion de la plateforme. Chaque outil range ses fiches dans une collection
 * (ajout, modification, suppression, recherche, état), avec journal d'audit.
 * S'y ajoutent les fonctions réelles de la plateforme : badges attribués sans
 * paiement et annonces officielles affichées dans le fil.
 */
import { supabase } from '../../config/supabase.js';
import { adminService } from './service.js';
import { parsePagination } from './validation.js';
import { pushAnnonces } from '../../services/pushFanout.js';

const WORKSPACES = {
  moderation: { read: 'moderation.read', write: 'moderation.write' },
  office: { read: 'office.read', write: 'office.write' },
  platform: { read: 'platform.read', write: 'platform.write' },
};
const SLUG = /^[a-z][a-z0-9-]{1,40}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const fail = (status, message) => Object.assign(new Error(message), { status });
const must = ({ data, error }) => { if (error) throw error; return data; };
const now = () => new Date().toISOString();
const cleanData = (v) => {
  if (v == null) return {};
  if (typeof v !== 'object' || Array.isArray(v)) throw fail(400, 'data doit être un objet.');
  if (JSON.stringify(v).length > 100_000) throw fail(413, 'Fiche trop volumineuse.');
  return v;
};
const text = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function registerWorkspaceRoutes(router, { can, handler, permissionsOf }) {
  const space = (mode) => (req, res, next) => {
    const ws = WORKSPACES[req.params.ws];
    if (!ws || !SLUG.test(req.params.collection || '')) return res.status(404).json({ error: 'Espace inconnu.' });
    return can(ws[mode])(req, res, next);
  };
  const audit = (req, action, targetType, targetId, metadata = {}) => adminService.audit({ adminId: req.user.userId, action, targetType, targetId, metadata }).catch(() => null);

  /* ── Fiches génériques ─────────────────────────────────────────────── */
  router.get('/workspaces/:ws/summary', handler(async (req) => {
    const ws = WORKSPACES[req.params.ws];
    if (!ws) throw fail(404, 'Espace inconnu.');
    const perms = permissionsOf(req);
    if (!perms.includes('*') && !perms.includes(ws.read)) throw fail(403, 'Permission administrative insuffisante');
    const rows = must(await supabase.from('admin_records').select('collection, status').eq('workspace', req.params.ws).limit(5000)) || [];
    const counts = {};
    for (const r of rows) {
      const c = (counts[r.collection] ||= { total: 0, open: 0 });
      c.total += 1;
      if (!['done', 'closed', 'archived', 'resolved'].includes(r.status)) c.open += 1;
    }
    return { counts };
  }));

  router.get('/workspaces/:ws/:collection', space('read'), handler(async (req) => {
    const { limit, offset } = parsePagination({ ...req.query, limit: req.query.limit || 100 });
    let q = supabase.from('admin_records').select('*', { count: 'exact' }).eq('workspace', req.params.ws).eq('collection', req.params.collection);
    if (req.query.status) q = q.eq('status', String(req.query.status));
    const term = text(req.query.q, 80).replace(/[%,()]/g, ' ');
    if (term) q = q.ilike('title', `%${term}%`);
    const { data, count, error } = await q.order('updated_at', { ascending: false }).range(offset, offset + limit - 1);
    if (error) throw error;
    return { items: data || [], total: count ?? (data || []).length };
  }));

  router.post('/workspaces/:ws/:collection', space('write'), handler(async (req, res) => {
    const title = text(req.body?.title, 300);
    if (!title) throw fail(400, 'Le titre est requis.');
    const row = must(await supabase.from('admin_records').insert({
      workspace: req.params.ws, collection: req.params.collection, title,
      status: text(req.body?.status, 40) || 'open', data: cleanData(req.body?.data),
      created_by: req.user.userId, updated_by: req.user.userId,
    }).select('*').single());
    await audit(req, `${req.params.ws}.${req.params.collection}.create`, 'admin_record', row.id, { title });
    res.status(201);
    return row;
  }));

  router.patch('/workspaces/:ws/:collection/:id', space('write'), handler(async (req) => {
    if (!UUID.test(req.params.id)) throw fail(404, 'Fiche introuvable.');
    const patch = { updated_at: now(), updated_by: req.user.userId };
    if (req.body?.title !== undefined) { patch.title = text(req.body.title, 300); if (!patch.title) throw fail(400, 'Le titre est requis.'); }
    if (req.body?.status !== undefined) patch.status = text(req.body.status, 40) || 'open';
    if (req.body?.data !== undefined) patch.data = cleanData(req.body.data);
    const row = must(await supabase.from('admin_records').update(patch).eq('id', req.params.id).eq('workspace', req.params.ws).eq('collection', req.params.collection).select('*').maybeSingle());
    if (!row) throw fail(404, 'Fiche introuvable.');
    await audit(req, `${req.params.ws}.${req.params.collection}.update`, 'admin_record', row.id, { status: row.status });
    return row;
  }));

  router.delete('/workspaces/:ws/:collection/:id', space('write'), handler(async (req) => {
    if (!UUID.test(req.params.id)) throw fail(404, 'Fiche introuvable.');
    const rows = must(await supabase.from('admin_records').delete().eq('id', req.params.id).eq('workspace', req.params.ws).eq('collection', req.params.collection).select('id, title'));
    if (!rows?.length) throw fail(404, 'Fiche introuvable.');
    await audit(req, `${req.params.ws}.${req.params.collection}.delete`, 'admin_record', req.params.id, { title: rows[0].title });
    return { deleted: true };
  }));

  /* ── Campagnes de notifications : envoi réel aux membres ─────────────── */
  router.post('/platform/campaigns/:id/send', can('platform.write'), handler(async (req) => {
    if (!UUID.test(req.params.id)) throw fail(404, 'Campagne introuvable.');
    const c = must(await supabase.from('admin_records').select('*').eq('id', req.params.id).eq('workspace', 'platform').eq('collection', 'campagnes').maybeSingle());
    if (!c) throw fail(404, 'Campagne introuvable.');
    if (c.status === 'sent') throw fail(409, 'Cette campagne a déjà été envoyée.');
    const message = text(c.data?.message, 1000);
    if (!message) throw fail(400, 'Ajoutez un message avant l’envoi.');
    const audience = String(c.data?.audience || 'Tous les membres');
    let q = supabase.from('students').select('id, uid, created_at, is_premium').is('deleted_at', null).limit(50000);
    if (audience === 'Nouveaux membres') q = q.gte('created_at', new Date(Date.now() - 30 * 864e5).toISOString());
    if (audience === 'Membres avec badge') q = q.eq('is_premium', true);
    let members = must(await q) || [];
    if (audience === 'Membres inactifs') {
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const active = new Set((must(await supabase.from('social_posts').select('author_id').gte('created_at', since).limit(50000)) || []).map((r) => String(r.author_id)));
      members = members.filter((m) => !active.has(String(m.id)) && !active.has(String(m.uid)));
    }
    const media = text(c.data?.media, 2000) || null;
    const rows = members.map((m) => ({ student_id: m.uid || m.id, type: 'announcement', title: c.title, message, read: false, resource_id: media, resource_type: media ? 'campaign_media' : 'campaign' }));
    for (let i = 0; i < rows.length; i += 500) must(await supabase.from('student_notifications').insert(rows.slice(i, i + 500)).select('id'));
    pushAnnonces(rows);
    const row = must(await supabase.from('admin_records').update({ status: 'sent', data: { ...c.data, sentAt: now(), sentCount: rows.length }, updated_at: now(), updated_by: req.user.userId }).eq('id', c.id).select('*').single());
    await audit(req, 'platform.campaign.send', 'admin_record', c.id, { audience, recipients: rows.length });
    return { sent: rows.length, record: row };
  }));

  /* ── Badges attribués par l'administration ─────────────────────────── */
  const findMember = async (key) => {
    const k = text(key, 120);
    if (!k) throw fail(400, 'Membre requis.');
    let q = supabase.from('students').select('id, uid, first_name, last_name, email, avatar_url, is_premium, settings');
    q = UUID.test(k) ? q.or(`id.eq.${k},uid.eq.${k}`) : q.eq('uid', k);
    const m = must(await q.maybeSingle());
    if (!m) throw fail(404, 'Membre introuvable.');
    return m;
  };
  const memberOut = (m) => ({ id: m.id, uid: m.uid, name: `${m.first_name || ''} ${m.last_name || ''}`.trim() || m.email, email: m.email, username: m.settings?.username || null, avatar_url: m.avatar_url, is_premium: Boolean(m.is_premium) });

  // Fin automatique des badges attribués arrivés à échéance.
  const expireGrants = async () => {
    const due = must(await supabase.from('admin_badge_grants').select('id, member_id').is('revoked_at', null).not('expires_at', 'is', null).lt('expires_at', now())) || [];
    for (const g of due) {
      await supabase.from('admin_badge_grants').update({ revoked_at: now(), revoke_reason: 'Échéance atteinte' }).eq('id', g.id);
      const { data: other } = await supabase.from('admin_badge_grants').select('id').eq('member_id', g.member_id).is('revoked_at', null).limit(1);
      if (!other?.length) await supabase.from('students').update({ is_premium: false }).eq('id', g.member_id);
    }
  };

  // Consentements aux cookies : statistiques agrégées (aucune donnée personnelle).
  router.get('/platform/cookie-consents', can('platform.read'), handler(async (req) => {
    const days = Math.max(1, Math.min(395, Number.parseInt(req.query.days, 10) || 30));
    const since = new Date(Date.now() - days * 86400e3);
    since.setHours(0, 0, 0, 0);
    const { data, error } = await supabase.from('cookie_consents').select('consent_id, choices, method, gpc, member_id, created_at').gte('created_at', since.toISOString()).order('created_at', { ascending: false }).limit(50000);
    if (error) throw error;
    const rows = data || [];
    // Dernier choix de chaque visiteur (un identifiant de consentement = un navigateur).
    const latest = new Map();
    for (const r of rows) if (!latest.has(r.consent_id)) latest.set(r.consent_id, r);
    const people = [...latest.values()];
    const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);
    const methods = { accept_all: 0, reject_all: 0, custom: 0, dismiss: 0 };
    let preferences = 0; let analytics = 0; let gpc = 0; let members = 0;
    for (const r of people) {
      methods[r.method] = (methods[r.method] || 0) + 1;
      if (r.choices?.preferences) preferences += 1;
      if (r.choices?.analytics) analytics += 1;
      if (r.gpc) gpc += 1;
      if (r.member_id) members += 1;
    }
    const byDay = new Map();
    for (let d = 0; d < days; d += 1) byDay.set(new Date(since.getTime() + d * 86400e3).toISOString().slice(0, 10), { day: '', accept: 0, reject: 0, custom: 0 });
    for (const r of rows) {
      const k = String(r.created_at).slice(0, 10);
      const b = byDay.get(k);
      if (!b) continue;
      if (r.method === 'accept_all') b.accept += 1;
      else if (r.method === 'custom') b.custom += 1;
      else b.reject += 1;
    }
    const total = people.length;
    return {
      days,
      decisions: rows.length,
      visitors: total,
      members,
      methods,
      rates: {
        acceptAll: pct(methods.accept_all, total),
        rejectAll: pct(methods.reject_all + methods.dismiss, total),
        custom: pct(methods.custom, total),
        preferences: pct(preferences, total),
        analytics: pct(analytics, total),
        gpc: pct(gpc, total),
      },
      series: [...byDay.entries()].map(([day, v]) => ({ ...v, day })),
    };
  }));

  router.get('/platform/badges', can('platform.read'), handler(async (req) => {
    await expireGrants().catch(() => null);
    const grants = must(await supabase.from('admin_badge_grants').select('*').order('created_at', { ascending: false }).limit(300)) || [];
    const ids = [...new Set(grants.map((g) => g.member_id))];
    const members = ids.length ? must(await supabase.from('students').select('id, uid, first_name, last_name, email, avatar_url, is_premium, settings').in('id', ids)) || [] : [];
    const byId = new Map(members.map((m) => [String(m.id), memberOut(m)]));
    const term = text(req.query.q, 80).toLowerCase();
    const items = grants.map((g) => ({ ...g, active: !g.revoked_at, member: byId.get(String(g.member_id)) || null }))
      .filter((g) => !term || `${g.member?.name} ${g.member?.email} ${g.member?.username}`.toLowerCase().includes(term));
    const paid = must(await supabase.from('students').select('id', { count: 'exact', head: true }).eq('is_premium', true));
    return { items, activeGrants: items.filter((g) => g.active).length, badgeHolders: paid?.length ?? null };
  }));

  router.post('/platform/badges', can('platform.write'), handler(async (req, res) => {
    const m = await findMember(req.body?.memberId);
    const expiresAt = req.body?.expiresAt ? new Date(req.body.expiresAt) : null;
    if (expiresAt && (Number.isNaN(expiresAt.getTime()) || expiresAt < new Date())) throw fail(400, 'Date d’échéance invalide.');
    const reason = text(req.body?.reason, 500) || 'Attribution par l’administration';
    await supabase.from('admin_badge_grants').update({ revoked_at: now(), revoked_by: req.user.userId, revoke_reason: 'Remplacé par une nouvelle attribution' }).eq('member_id', m.id).is('revoked_at', null);
    const g = must(await supabase.from('admin_badge_grants').insert({ member_id: m.id, reason, granted_by: req.user.userId, expires_at: expiresAt ? expiresAt.toISOString() : null }).select('*').single());
    must(await supabase.from('students').update({ is_premium: true }).eq('id', m.id).select('id'));
    await supabase.from('student_notifications').insert({ student_id: m.uid || m.id, type: 'badge', title: 'Badge Yann', message: 'L’équipe Yann vous a attribué le badge.', read: false }).then(() => null, () => null);
    pushAnnonces([{ student_id: m.uid || m.id, type: 'badge', title: 'Badge Yann', message: 'L’équipe Yann vous a attribué le badge.' }]);
    await audit(req, 'platform.badge.grant', 'user', m.id, { reason, expiresAt: g.expires_at });
    res.status(201);
    return { ...g, active: true, member: memberOut({ ...m, is_premium: true }) };
  }));

  router.post('/platform/badges/:memberId/revoke', can('platform.write'), handler(async (req) => {
    const m = await findMember(req.params.memberId);
    const reason = text(req.body?.reason, 500) || 'Retrait par l’administration';
    await supabase.from('admin_badge_grants').update({ revoked_at: now(), revoked_by: req.user.userId, revoke_reason: reason }).eq('member_id', m.id).is('revoked_at', null);
    must(await supabase.from('students').update({ is_premium: false }).eq('id', m.id).select('id'));
    await audit(req, 'platform.badge.revoke', 'user', m.id, { reason });
    return { revoked: true, member: memberOut({ ...m, is_premium: false }) };
  }));

  /* ── Annonces officielles (« publicités » de Yann dans le fil) ──── */
  const annOut = (a) => ({ ...a, ctr: a.impressions ? Math.round((a.clicks / a.impressions) * 1000) / 10 : 0 });
  const annPatch = (b = {}) => {
    const p = {};
    if (b.title !== undefined) { p.title = text(b.title, 140); if (!p.title) throw fail(400, 'Le titre est requis.'); }
    if (b.body !== undefined) p.body = text(b.body, 2000);
    if (b.mediaUrl !== undefined) p.media_url = text(b.mediaUrl, 2000) || null;
    if (b.ctaLabel !== undefined) p.cta_label = text(b.ctaLabel, 40) || null;
    if (b.ctaUrl !== undefined) {
      const u = text(b.ctaUrl, 2000);
      if (u && !/^(https:\/\/|\/)/.test(u)) throw fail(400, 'Le lien doit commencer par https:// ou /.');
      p.cta_url = u || null;
    }
    if (b.status !== undefined) { if (!['draft', 'live', 'paused', 'ended'].includes(b.status)) throw fail(400, 'État : draft, live, paused ou ended.'); p.status = b.status; }
    if (b.startsAt !== undefined) p.starts_at = b.startsAt || null;
    if (b.endsAt !== undefined) p.ends_at = b.endsAt || null;
    if (b.frequency !== undefined) p.frequency = Math.min(30, Math.max(3, Number(b.frequency) || 8));
    return p;
  };
  router.get('/platform/announcements', can('platform.read'), handler(async () => ({
    items: (must(await supabase.from('official_announcements').select('*').order('created_at', { ascending: false }).limit(200)) || []).map(annOut),
  })));
  router.post('/platform/announcements', can('platform.write'), handler(async (req, res) => {
    const p = annPatch({ status: 'draft', ...req.body });
    if (!p.title) throw fail(400, 'Le titre est requis.');
    const a = must(await supabase.from('official_announcements').insert({ ...p, created_by: req.user.userId }).select('*').single());
    await audit(req, 'platform.announcement.create', 'announcement', a.id, { title: a.title, status: a.status });
    res.status(201);
    return annOut(a);
  }));
  router.patch('/platform/announcements/:id', can('platform.write'), handler(async (req) => {
    if (!UUID.test(req.params.id)) throw fail(404, 'Annonce introuvable.');
    const a = must(await supabase.from('official_announcements').update({ ...annPatch(req.body), updated_at: now() }).eq('id', req.params.id).select('*').maybeSingle());
    if (!a) throw fail(404, 'Annonce introuvable.');
    await audit(req, 'platform.announcement.update', 'announcement', a.id, { status: a.status });
    return annOut(a);
  }));
  router.delete('/platform/announcements/:id', can('platform.write'), handler(async (req) => {
    if (!UUID.test(req.params.id)) throw fail(404, 'Annonce introuvable.');
    must(await supabase.from('official_announcements').delete().eq('id', req.params.id).select('id'));
    await audit(req, 'platform.announcement.delete', 'announcement', req.params.id);
    return { deleted: true };
  }));
}

/** Annonces visibles par les membres (fil). */
export async function liveAnnouncements(placement = 'feed') {
  const t = now();
  const rows = must(await supabase.from('official_announcements').select('id, title, body, media_url, cta_label, cta_url, frequency, starts_at, ends_at')
    .eq('status', 'live').eq('placement', placement).order('created_at', { ascending: false }).limit(10)) || [];
  return rows.filter((a) => (!a.starts_at || a.starts_at <= t) && (!a.ends_at || a.ends_at > t));
}

export async function countAnnouncement(id, field) {
  if (!UUID.test(id) || !['impressions', 'clicks'].includes(field)) return;
  const { data } = await supabase.from('official_announcements').select(field).eq('id', id).maybeSingle();
  if (data) await supabase.from('official_announcements').update({ [field]: (data[field] || 0) + 1 }).eq('id', id);
}
