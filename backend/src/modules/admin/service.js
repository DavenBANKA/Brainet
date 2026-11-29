import { supabase } from '../../config/supabase.js';
import { emails } from '../../platform/emails.js';
import { revokeSessions, deviceLabel } from '../member/sessions.js';
import { parsePeriod } from './validation.js';

function fail(error) {
  if (error) throw error;
}

async function count(table, configure = (query) => query) {
  const result = await configure(supabase.from(table).select('*', { count: 'exact', head: true }));
  fail(result.error);
  return result.count || 0;
}

async function page(table, { limit, offset }, configure = (query) => query, select = '*') {
  let query = supabase
    .from(table)
    .select(select, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  query = configure(query);
  const { data, error, count: total } = await query;
  fail(error);
  return { items: data || [], total: total || 0, limit, offset };
}

/** Retire les caractères qui changeraient la structure d'un filtre PostgREST `.or()`. */
function cleanSearch(value) {
  return String(value || '').replace(/[,()*%\\"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

async function audit({ adminId, action, targetType, targetId = null, reason = null, result = 'success', metadata = {} }) {
  const { data, error } = await supabase
    .from('admin_audit_log')
    .insert({ admin_id: adminId, action, target_type: targetType, target_id: targetId, reason, result, metadata })
    .select()
    .single();
  fail(error);
  return data;
}

const CONTENT_TYPES = new Set(['post', 'comment', 'reel', 'moment', 'combined', 'profile', 'community']);
const DECISIONS = new Set(['keep', 'hide_temporarily', 'remove', 'warn', 'restrict', 'suspend']);

export const adminService = {
  audit,

  async dashboard() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const month = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const thirty = new Date(now.getTime() - 30 * 86400000).toISOString();
    const previousSixty = new Date(now.getTime() - 60 * 86400000).toISOString();
    const [members, newToday, postsToday, newMonth, postsMonth, recent30, prior30, presence] = await Promise.all([
      count('students'),
      count('students', (q) => q.gte('created_at', today)),
      count('social_posts', (q) => q.gte('created_at', today).is('deleted_at', null)),
      count('students', (q) => q.gte('created_at', month)),
      count('social_posts', (q) => q.gte('created_at', month).is('deleted_at', null)),
      count('students', (q) => q.gte('created_at', thirty)),
      count('students', (q) => q.gte('created_at', previousSixty).lt('created_at', thirty)),
      count('admin_member_presence', (q) => q.gte('seen_at', new Date(now.getTime() - 15 * 60000).toISOString())),
    ]);
    const average = recent30 / 30;
    const priorAverage = prior30 / 30;
    return {
      updatedAt: now.toISOString(),
      members: { total: members, newToday },
      presence: { recent: presence, windowMinutes: 15 },
      accounts: {
        dailyAverage30d: Number(average.toFixed(2)),
        changeVsPrevious30d: priorAverage ? Number((((average - priorAverage) / priorAverage) * 100).toFixed(2)) : null,
        newThisMonth: newMonth,
      },
      publications: { today: postsToday, thisMonth: postsMonth },
    };
  },

  /**
   * Détail d'un indicateur de l'accueil (écrans A026–A031).
   * `mode` : 'day' | 'month' pour les créations de comptes (A028 / A029).
   * Les séries sont complètes (zéros inclus) pour que le graphique garde ses repères.
   */
  async dashboardMetric(metric, mode = 'day') {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const rows = async (table, field, from, configure = (q) => q) => {
      const { data, error } = await configure(supabase.from(table).select(field).gte(field, from.toISOString()).lte(field, now.toISOString()));
      fail(error);
      return (data || []).map((row) => new Date(row[field]));
    };
    const byHour = (dates) => Array.from({ length: 25 }, (_, hour) => ({ label: `${String(hour).padStart(2, '0')}h`, value: dates.filter((d) => d.getHours() < hour).length }));
    const byDay = (dates, from, days) => Array.from({ length: days }, (_, i) => {
      const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
      const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
      return { label: String(i + 1), value: dates.filter((d) => d >= day && d < next).length };
    });
    if (metric === 'health') return { metric, ...(await this.health()) };
    if (metric === 'members') {
      const from = new Date(startOfDay.getTime() - 29 * 86400000);
      const [total, created] = await Promise.all([count('students'), rows('students', 'created_at', from)]);
      const before = total - created.length;
      let running = before;
      const series = byDay(created, from, 30).map((point) => ({ ...point, value: (running += point.value) }));
      const today = created.filter((d) => d >= startOfDay).length;
      return { metric, value: total, change: today, series, updatedAt: now.toISOString() };
    }
    if (metric === 'presence') {
      const from = new Date(now.getTime() - 15 * 60000);
      const seen = await rows('admin_member_presence', 'seen_at', from);
      const series = Array.from({ length: 16 }, (_, i) => ({ label: String(i - 15), value: seen.filter((d) => d <= new Date(from.getTime() + i * 60000)).length }));
      return { metric, value: seen.length, series, windowMinutes: 15, updatedAt: now.toISOString() };
    }
    if (metric === 'account_creations') {
      if (mode === 'month') {
        const created = await rows('students', 'created_at', startOfMonth);
        const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const prevSame = new Date(prevStart.getTime() + (now - startOfMonth));
        const previous = await count('students', (q) => q.gte('created_at', prevStart.toISOString()).lt('created_at', prevSame.toISOString()));
        let running = 0;
        const series = byDay(created, startOfMonth, now.getDate()).map((point) => ({ ...point, value: (running += point.value) }));
        return { metric, mode, value: created.length, changePercent: previous ? Number((((created.length - previous) / previous) * 100).toFixed(1)) : null, series, updatedAt: now.toISOString() };
      }
      const created = await rows('students', 'created_at', startOfDay);
      const yesterdayStart = new Date(startOfDay.getTime() - 86400000);
      const yesterdaySame = new Date(yesterdayStart.getTime() + (now - startOfDay));
      const previous = await count('students', (q) => q.gte('created_at', yesterdayStart.toISOString()).lt('created_at', yesterdaySame.toISOString()));
      return { metric, mode: 'day', value: created.length, changePercent: previous ? Number((((created.length - previous) / previous) * 100).toFixed(1)) : null, series: byHour(created), updatedAt: now.toISOString() };
    }
    if (metric === 'publications') {
      const created = await rows('social_posts', 'created_at', startOfDay, (q) => q.is('deleted_at', null));
      const month = await count('social_posts', (q) => q.gte('created_at', startOfMonth.toISOString()).is('deleted_at', null));
      return { metric, value: created.length, month, series: byHour(created), updatedAt: now.toISOString() };
    }
    const error = new Error('Indicateur inconnu');
    error.status = 404;
    throw error;
  },

  /** Contenus publics du flux (A036–A051), avec l'auteur public. */
  async liveFeed({ pagination, type }) {
    // Tous les contenus publics, chacun avec son type : publications, Reels, Moments, Mémos, Combinés.
    const MEDIA = { publications: ['image', 'video', 'pdf', 'audio'], reels: ['reel'], moments: ['moment'], memos: ['text', 'memo'], combined: ['combined'] };
    if (type && type !== 'all' && !MEDIA[type]) return { items: [], total: 0, ...pagination };
    const result = await page('social_posts', pagination, (query) => {
      const q = query.is('deleted_at', null).neq('media_type', 'repost').is('group_id', null);
      return type && MEDIA[type] ? q.in('media_type', MEDIA[type]) : q;
    }, 'id,author_id,author_type,content,media_type,media_url,cover_url,extra,created_at,likes_count,comments_count,views_count');
    const ids = [...new Set(result.items.map((item) => String(item.author_id || '')).filter(Boolean))];
    const uuids = ids.filter((x) => /^[0-9a-f-]{36}$/i.test(x));
    const rows = [];
    if (ids.length) {
      const { data: byUid } = await supabase.from('students').select('id,uid,first_name,last_name,avatar_url,settings,is_premium').in('uid', ids);
      rows.push(...(byUid || []));
      if (uuids.length) { const { data: byId } = await supabase.from('students').select('id,uid,first_name,last_name,avatar_url,settings,is_premium').in('id', uuids); rows.push(...(byId || [])); }
    }
    const byKey = new Map();
    for (const a of rows) { byKey.set(String(a.id), a); if (a.uid) byKey.set(String(a.uid), a); }
    const firstUrl = (raw) => {
      let url = raw || null;
      if (url && /^\s*[[{]/.test(url)) {
        try { const v = JSON.parse(url); const f = Array.isArray(v) ? v[0] : v; url = typeof f === 'string' ? f : f?.url || null; } catch { /* tel quel */ }
      }
      return url;
    };
    result.items = result.items.map((item) => {
      const author = byKey.get(String(item.author_id));
      let extra = item.extra;
      if (typeof extra === 'string') { try { extra = JSON.parse(extra); } catch { extra = null; } }
      const url = firstUrl(item.media_url);
      const isVideo = /\.(mp4|mov|webm|m4v|mkv)(\?|#|$)/i.test(url || '') || ['video', 'reel'].includes(item.media_type);
      return {
        ...item,
        extra: undefined,
        media_url: url,
        media_kind: url ? (isVideo ? 'video' : 'image') : null,
        title: item.media_type === 'combined' ? extra?.title || null : null,
        parts: item.media_type === 'combined' && Array.isArray(extra?.parts) ? extra.parts.length : null,
        expires_at: item.media_type === 'moment' ? extra?.expiresAt || null : null,
        author: author ? { id: author.id, name: [author.first_name, author.last_name].filter(Boolean).join(' ').trim() || 'Membre', avatarUrl: author.avatar_url || null, handle: author.settings?.username || null, verified: Boolean(author.is_premium) } : null,
      };
    });
    return result;
  },

  /** A047 : informations publiques de l’auteur (aucune donnée privée). */
  async liveAuthor(id) {
    const { data: author, error } = await supabase.from('students').select('id,first_name,last_name,avatar_url,bio,settings,is_premium').eq('id', id).maybeSingle();
    if (error) throw error;
    if (!author) { const e = new Error('Auteur introuvable'); e.status = 404; throw e; }
    const tally = async (query) => { const { count: c, error: e } = await query; return e ? null : c ?? 0; };
    const [publications, followers, following] = await Promise.all([
      tally(supabase.from('social_posts').select('id', { count: 'exact', head: true }).eq('author_id', id).is('deleted_at', null)),
      tally(supabase.from('social_follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', id)),
      tally(supabase.from('social_follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', id)),
    ]);
    return {
      id: author.id, name: [author.first_name, author.last_name].filter(Boolean).join(' ').trim() || 'Membre',
      avatarUrl: author.avatar_url || null, handle: author.settings?.username || null, bio: author.bio || null, verified: Boolean(author.is_premium),
      counts: { publications, followers, following },
    };
  },

  liveEvents({ pagination, type }) {
    const EVENTS = { publications: 'publication', reels: 'reel', moments: 'moment', memos: 'memo', combined: 'combined', communities: 'community', reports: 'report' };
    return page('admin_live_events', pagination, (query) => (type && type !== 'all' ? query.eq('event_type', EVENTS[type] || type) : query));
  },

  /** `endAt` permet la comparaison : la période comparée se termine où commence la période principale. */
  async analytics(domain, period = '30d', endAt = new Date()) {
    const supported = new Set([
      'global', 'growth', 'users', 'engagement', 'retention', 'publications', 'reels-moments',
      'combined', 'messaging', 'private-groups', 'communities', 'paid-badge', 'referrals', 'reports', 'performance',
    ]);
    if (!supported.has(domain)) {
      const error = new Error('Analyse inconnue');
      error.status = 404;
      throw error;
    }
    const window = parsePeriod(period, endAt);
    const { data, error } = await supabase.rpc('get_brainet_admin_analytics', {
      p_domain: domain,
      p_start: window.start,
      p_end: window.end,
    });
    fail(error);
    return { domain, period, start: window.start, end: window.end, updatedAt: new Date().toISOString(), data: data || {} };
  },

  async moderationSummary(adminId) {
    const [priority, recent, assigned, pendingDecisions] = await Promise.all([
      count('moderation_reports', (q) => q.eq('priority', 'high').in('status', ['pending', 'reviewing'])),
      count('moderation_reports', (q) => q.gte('created_at', new Date(Date.now() - 86400000).toISOString())),
      count('moderation_reports', (q) => q.eq('assigned_to', adminId).in('status', ['pending', 'reviewing'])),
      count('moderation_reports', (q) => q.eq('status', 'decision_pending')),
    ]);
    return { priority, recent, assigned, pendingDecisions, updatedAt: new Date().toISOString() };
  },

  reports(filters, pagination) {
    return page('moderation_reports', pagination, (query) => {
      let q = query;
      for (const [key, value] of Object.entries(filters)) if (value) q = q.eq(key, value);
      return q;
    });
  },

  async report(id) {
    const { data, error } = await supabase.from('moderation_reports').select('*, moderation_evidence(*), moderation_notes(*), moderation_decisions(*)').eq('id', id).maybeSingle();
    fail(error);
    if (!data) {
      const notFound = new Error('Signalement introuvable');
      notFound.status = 404;
      throw notFound;
    }
    return data;
  },

  async assignReport({ id, assigneeId, adminId }) {
    const { data, error } = await supabase.from('moderation_reports').update({ assigned_to: assigneeId, status: 'reviewing', updated_at: new Date().toISOString() }).eq('id', id).select().single();
    fail(error);
    await audit({ adminId, action: 'moderation.assign', targetType: 'report', targetId: id, metadata: { assigneeId } });
    return data;
  },

  async addNote({ id, note, adminId }) {
    const { data, error } = await supabase.from('moderation_notes').insert({ report_id: id, admin_id: adminId, note }).select().single();
    fail(error);
    await audit({ adminId, action: 'moderation.note.add', targetType: 'report', targetId: id });
    return data;
  },

  async decide({ id, decision, reason, note, durationHours, scope, confirmed, adminId }) {
    if (!DECISIONS.has(decision)) {
      const error = new Error('Décision invalide');
      error.status = 400;
      throw error;
    }
    if (decision !== 'keep' && confirmed !== true) {
      const error = new Error('Confirmation explicite requise');
      error.status = 400;
      throw error;
    }
    if (decision === 'hide_temporarily' && !durationHours) {
      const error = new Error('Durée requise pour un masquage temporaire');
      error.status = 400;
      throw error;
    }
    const { data, error } = await supabase.rpc('apply_brainet_moderation_decision', {
      p_report_id: id,
      p_admin_id: adminId,
      p_decision: decision,
      p_reason: reason,
      p_note: note || null,
      p_duration_hours: durationHours,
      p_scope: scope || 'target',
    });
    fail(error);
    return data;
  },

  appeals(pagination, status) {
    return page('moderation_appeals', pagination, (q) => status ? q.eq('status', status) : q);
  },

  async resolveAppeal({ id, outcome, reason, note, adminId }) {
    const allowed = new Set(['confirm', 'modify', 'cancel']);
    if (!allowed.has(outcome)) {
      const error = new Error('Issue de contestation invalide');
      error.status = 400;
      throw error;
    }
    const { data, error } = await supabase.from('moderation_appeals').update({ status: 'resolved', outcome, resolution_reason: reason, internal_note: note || null, resolved_by: adminId, resolved_at: new Date().toISOString() }).eq('id', id).select().single();
    fail(error);
    await audit({ adminId, action: 'moderation.appeal.resolve', targetType: 'appeal', targetId: id, reason, metadata: { outcome } });
    return data;
  },

  async search(query, pagination) {
    const term = cleanSearch(query);
    if (!term) return { items: [], total: 0, ...pagination };
    const pattern = `%${term.replaceAll('%', '\\%').replaceAll('_', '\\_')}%`;
    const [users, communities, reports] = await Promise.all([
      supabase.from('students').select('id,first_name,last_name,email,status,created_at').or(`email.ilike.${pattern},first_name.ilike.${pattern},last_name.ilike.${pattern}`).limit(pagination.limit),
      supabase.from('organization_groups').select('id,name,type,created_at').eq('type', 'public').ilike('name', pattern).limit(pagination.limit),
      supabase.from('moderation_reports').select('id,target_type,status,reason,created_at').ilike('reason', pattern).limit(pagination.limit),
    ]);
    fail(users.error || communities.error || reports.error);
    const items = [
      ...(users.data || []).map((item) => ({ type: 'user', ...item })),
      ...(communities.data || []).map((item) => ({ type: 'community', ...item })),
      ...(reports.data || []).map((item) => ({ type: 'report', ...item })),
    ];
    return { items: items.slice(pagination.offset, pagination.offset + pagination.limit), total: items.length, ...pagination };
  },

  users(filters, pagination) {
    return page('students', pagination, (q) => {
      let query = q;
      if (filters.status) query = query.eq('status', filters.status);
      const term = cleanSearch(filters.q);
      if (term) query = query.or(`email.ilike.%${term}%,first_name.ilike.%${term}%,last_name.ilike.%${term}%`);
      return query;
    }, 'id,first_name,last_name,email,status,avatar_url,created_at,is_premium');
  },

  async user(id) {
    const { data, error } = await supabase.from('students').select('id,first_name,last_name,email,status,avatar_url,created_at,is_premium,settings').eq('id', id).maybeSingle();
    fail(error);
    if (!data) {
      const notFound = new Error('Utilisateur introuvable');
      notFound.status = 404;
      throw notFound;
    }
    return data;
  },

  async userPublicContent(id, pagination) {
    return page('social_posts', pagination, (q) => q.eq('author_id', id).is('deleted_at', null));
  },

  async userRelationships(id) {
    const [referrals, rewards, subscriptions, payments] = await Promise.all([
      supabase.from('referrals').select('*').or(`referrer_id.eq.${id},referred_id.eq.${id}`).order('created_at', { ascending: false }),
      supabase.from('referral_rewards').select('*').eq('owner_id', id).order('created_at', { ascending: false }),
      supabase.from('badge_subscriptions').select('*').eq('member_id', id).order('created_at', { ascending: false }),
      supabase.from('payments').select('*').eq('member_id', id).order('created_at', { ascending: false }),
    ]);
    fail(referrals.error || rewards.error || subscriptions.error || payments.error);
    return { referrals: referrals.data || [], rewards: rewards.data || [], subscriptions: subscriptions.data || [], payments: payments.data || [] };
  },

  async changeUserStatus({ id, status, reason, durationHours, adminId }) {
    const allowed = new Set(['active', 'restricted', 'suspended']);
    if (!allowed.has(status)) {
      const error = new Error('État de compte invalide');
      error.status = 400;
      throw error;
    }
    const until = durationHours ? new Date(Date.now() + durationHours * 3600000).toISOString() : null;
    const { data, error } = await supabase.from('students').update({ status, restriction_until: until }).eq('id', id).select('id,status,restriction_until').single();
    fail(error);
    await audit({ adminId, action: `user.${status}`, targetType: 'user', targetId: id, reason, metadata: { durationHours } });
    // Compte suspendu : tous ses appareils sont déconnectés.
    if (status === 'suspended') await revokeSessions(id, { reason: 'admin_suspension' }).catch(() => 0);
    return data;
  },

  /** Sécurité et relations d'un membre (vue support / modération). */
  async userSafety(id) {
    const count = async (table, column, value, extra = (q) => q) => {
      const { count: n, error } = await extra(supabase.from(table).select('*', { count: 'exact', head: true }).eq(column, value));
      return error ? null : n || 0;
    };
    const { data: student, error } = await supabase.from('students').select('id, is_private, deletion_requested_at, deletion_scheduled_for').eq('id', id).maybeSingle();
    fail(error);
    if (!student) { const e = new Error('Membre introuvable'); e.status = 404; throw e; }
    const { data: sessions } = await supabase.from('member_sessions').select('id, user_agent, ip, created_at, last_seen_at').eq('member_id', id).is('revoked_at', null).order('last_seen_at', { ascending: false });
    return {
      isPrivate: Boolean(student.is_private),
      deletion: student.deletion_scheduled_for ? { requestedAt: student.deletion_requested_at, scheduledFor: student.deletion_scheduled_for } : null,
      sessions: (sessions || []).map((s) => ({ id: s.id, device: deviceLabel(s.user_agent), ip: s.ip, createdAt: s.created_at, lastSeenAt: s.last_seen_at })),
      blocksMade: await count('member_blocks', 'member_id', id),
      blockedBy: await count('member_blocks', 'blocked_id', id),
      reportsMade: await count('moderation_reports', 'reporter_id', id),
      reportsReceived: await count('moderation_reports', 'target_id', id, (q) => q.eq('target_type', 'profile')),
      pendingFollowRequests: await count('social_follow_requests', 'target_id', id, (q) => q.eq('status', 'pending')),
    };
  },

  /** Déconnecte tous les appareils d'un membre. */
  async revokeUserSessions({ id, reason, adminId }) {
    const revoked = await revokeSessions(id, { reason: 'admin' });
    await audit({ adminId, action: 'user.sessions.revoke', targetType: 'user', targetId: id, reason, metadata: { revoked } });
    return { revoked };
  },

  groups(pagination) { return page('organization_groups', pagination, (q) => q.in('type', ['private', 'closed'])); },
  communities(pagination) { return page('organization_groups', pagination, (q) => q.eq('type', 'public')); },
  subscriptions(pagination) { return page('badge_subscriptions', pagination); },
  payments(pagination) { return page('payments', pagination); },
  referrals(pagination, state) { return page('referral_rewards', pagination, (q) => state ? q.eq('state', state) : q); },
  supportTickets(pagination, status) { return page('admin_support_tickets', pagination, (q) => status ? q.eq('status', status) : q); },
  admins(pagination) { return page('super_admins', pagination, (q) => q, 'id,email,name,role,status,last_login_at,created_at'); },
  auditLog(pagination, filters = {}) { return page('admin_audit_log', pagination, (q) => {
    let query = q;
    if (filters.adminId) query = query.eq('admin_id', filters.adminId);
    if (filters.action) query = query.eq('action', filters.action);
    if (filters.actionPrefix) query = query.like('action', `${filters.actionPrefix.replaceAll('_', '\\_')}%`);
    if (filters.result) query = query.eq('result', filters.result);
    return query;
  }); },
  incidents(pagination, status) { return page('platform_incidents', pagination, (q) => status ? q.eq('status', status) : q); },

  async detail(table, id, select = '*') {
    const { data, error } = await supabase.from(table).select(select).eq('id', id).maybeSingle();
    fail(error);
    if (!data) {
      const notFound = new Error('Ressource introuvable');
      notFound.status = 404;
      throw notFound;
    }
    return data;
  },

  async assignSupport({ id, assigneeId, adminId }) {
    const { data, error } = await supabase.from('admin_support_tickets').update({ assigned_to: assigneeId, status: 'assigned', updated_at: new Date().toISOString() }).eq('id', id).select().single();
    fail(error);
    await audit({ adminId, action: 'support.assign', targetType: 'support_ticket', targetId: id, metadata: { assigneeId } });
    return data;
  },

  async replySupport({ id, body, adminId }) {
    const { data, error } = await supabase.from('admin_support_messages').insert({ ticket_id: id, sender_type: 'admin', sender_id: adminId, body }).select().single();
    fail(error);
    await supabase.from('admin_support_tickets').update({ status: 'waiting_member', updated_at: new Date().toISOString() }).eq('id', id);
    await audit({ adminId, action: 'support.reply', targetType: 'support_ticket', targetId: id });
    // Prévenir le membre par e-mail.
    const { data: ticket } = await supabase.from('admin_support_tickets').select('subject, member_id').eq('id', id).maybeSingle();
    if (ticket?.member_id) {
      const { data: member } = await supabase.from('students').select('email, first_name').or(`id.eq.${/^[0-9a-f-]{36}$/i.test(ticket.member_id) ? ticket.member_id : '00000000-0000-0000-0000-000000000000'},uid.eq.${ticket.member_id}`).maybeSingle();
      if (member?.email) emails.supportReply({ to: member.email, firstName: member.first_name, subject: ticket.subject || 'Votre demande' }).catch(() => {});
    }
    return data;
  },

  async setSupportStatus({ id, status, adminId }) {
    if (!['open', 'closed'].includes(status)) {
      const error = new Error('État de demande invalide');
      error.status = 400;
      throw error;
    }
    const { data, error } = await supabase.from('admin_support_tickets').update({ status, closed_at: status === 'closed' ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq('id', id).select().single();
    fail(error);
    await audit({ adminId, action: `support.${status}`, targetType: 'support_ticket', targetId: id });
    return data;
  },

  async cancelReferralReward({ id, reason, adminId }) {
    const { data, error } = await supabase.from('referral_rewards').update({ state: 'cancelled', cancelled_at: new Date().toISOString(), cancellation_reason: reason }).eq('id', id).in('state', ['available', 'reserved']).select().maybeSingle();
    fail(error);
    if (!data) {
      const conflict = new Error('Cette remise ne peut plus être annulée');
      conflict.status = 409;
      throw conflict;
    }
    await audit({ adminId, action: 'referral.reward.cancel', targetType: 'referral_reward', targetId: id, reason });
    return data;
  },

  async createRefundRequest({ paymentId, reason, adminId }) {
    const { data, error } = await supabase.from('admin_refund_requests').insert({ payment_id: paymentId, reason, requested_by: adminId }).select().single();
    fail(error);
    await audit({ adminId, action: 'payment.refund.request', targetType: 'payment', targetId: paymentId, reason, metadata: { refundRequestId: data.id } });
    return data;
  },

  async confirmRefund({ id, reason, adminId }) {
    const { data, error } = await supabase.rpc('confirm_brainet_admin_refund', { p_request_id: id, p_admin_id: adminId, p_reason: reason });
    fail(error);
    return data;
  },

  async health() {
    const started = performance.now();
    const { error } = await supabase.from('admin_audit_log').select('id', { head: true }).limit(1);
    const latencyMs = Math.round(performance.now() - started);
    return {
      updatedAt: new Date().toISOString(),
      api: { status: 'available' },
      database: { status: error ? 'unavailable' : 'available', latencyMs },
    };
  },
};

export { CONTENT_TYPES, DECISIONS };
