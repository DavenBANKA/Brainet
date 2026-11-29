import { ouvrirFlux, connexionsOuvertes } from '../../platform/realtime.js';
import express from 'express';
import bcrypt from 'bcrypt';
import { supabase } from '../../config/supabase.js';
import { createAdminAuthRouter, registerSessionRoutes, requireAdminSession } from './auth.js';
import { forgetSessionsOf, store } from './security.js';
import { adminService } from './service.js';
import { parseDuration, parsePagination, parsePeriod, requireText } from './validation.js';
import { registerWorkspaceRoutes } from './workspaces.js';
import { adminMediaUpload } from '../../routes/uploadRoutes.js';
import { ROLE_CATALOG, ROLE_PERMISSIONS, SENSITIVE_ACCESS_ACTIONS, assertProvisionalPassword, isAdminRole } from './roles.js';

const router = express.Router();

function csvCell(value) {
  const text = value == null ? '' : String(value);
  return /[",\n;]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Aplatit la réponse d'analyse en lignes clé/valeur lisibles dans un tableur. */
export function analyticsToCsv(result) {
  const rows = [['indicateur', 'valeur']];
  const walk = (value, path) => {
    if (value == null) return;
    if (Array.isArray(value)) value.forEach((item, index) => walk(item, `${path}[${index}]`));
    else if (typeof value === 'object') Object.entries(value).forEach(([key, item]) => walk(item, path ? `${path}.${key}` : key));
    else rows.push([path, value]);
  };
  rows.push(['domaine', result.domain], ['période', result.period], ['début', result.start], ['fin', result.end]);
  walk(result.data, '');
  return rows.map((row) => row.map(csvCell).join(',')).join('\n') + '\n';
}

const can = (permission) => (req, res, next) => {
  const permissions = ROLE_PERMISSIONS[req.user?.role] || [];
  if (!permissions.includes('*') && !permissions.includes(permission)) {
    return res.status(403).json({ error: 'Permission administrative insuffisante', permission });
  }
  next();
};

function handler(fn) {
  return async (req, res, next) => {
    try {
      const value = await fn(req, res);
      if (!res.headersSent) res.json(value);
    } catch (error) {
      next(error);
    }
  };
}

function requireRecentReauth(req, res, next) {
  const reauthAt = Number(req.user?.reauthAt || 0);
  if (!reauthAt || Date.now() - reauthAt > 5 * 60 * 1000) {
    return res.status(428).json({ error: 'Réauthentification récente requise', code: 'ADMIN_REAUTH_REQUIRED' });
  }
  next();
}

router.use(createAdminAuthRouter());
router.use(requireAdminSession);

// Flux temps réel de la console (signalements, inscriptions, demandes, activité).
router.get('/realtime/stream', (req, res) => ouvrirFlux(req, res, { keys: [String(req.user.userId)], admin: true }));
router.get('/realtime/status', (req, res) => res.json(connexionsOuvertes()));
registerSessionRoutes(router, { audit: (entry) => adminService.audit(entry) });

router.get('/me', handler(async (req) => {
  const { data, error } = await supabase.from('super_admins').select('id,email,name,role,status,preferences,last_login_at,created_at').eq('id', req.user.userId).single();
  if (error) throw error;
  const { data: extra } = await supabase.from('super_admins').select('rules_accepted_at').eq('id', req.user.userId).maybeSingle();
  return { admin: { ...data, rulesAcceptedAt: extra?.rules_accepted_at || null }, permissions: ROLE_PERMISSIONS[data.role] || [] };
}));

router.get('/access/roles', handler(() => ({
  roles: ROLE_CATALOG,
  sensitiveActions: SENSITIVE_ACCESS_ACTIONS,
})));

router.post('/uploads', can('platform.write'), ...adminMediaUpload);
registerWorkspaceRoutes(router, { can, handler, permissionsOf: (req) => ROLE_PERMISSIONS[req.user?.role] || [] });

router.get('/search', can('users.read'), handler((req) => adminService.search(req.query.q || '', parsePagination(req.query))));

router.get('/dashboard', can('dashboard.read'), handler(() => adminService.dashboard()));
router.get('/dashboard/:metric', can('dashboard.read'), handler((req) => adminService.dashboardMetric(req.params.metric, req.query.mode === 'month' ? 'month' : 'day')));

router.get('/live/contents', can('live.read'), handler((req) => adminService.liveFeed({ pagination: parsePagination(req.query), type: req.query.type })));
router.get('/live/authors/:id', can('live.read'), handler((req) => adminService.liveAuthor(req.params.id)));
router.get('/live/events', can('live.read'), handler((req) => adminService.liveEvents({ pagination: parsePagination(req.query), type: req.query.type })));

router.get('/analytics/:domain', can('analytics.read'), handler((req) => adminService.analytics(req.params.domain, req.query.period || '30d')));
router.get('/analytics/:domain/compare', can('analytics.read'), handler(async (req) => {
  const main = parsePeriod(req.query.period || '30d');
  parsePeriod(req.query.compare || req.query.period || '30d');
  // Période comparée : celle qui précède immédiatement la période principale.
  const [current, comparison] = await Promise.all([
    adminService.analytics(req.params.domain, main.key),
    adminService.analytics(req.params.domain, req.query.compare || main.key, main.start),
  ]);
  return { current, comparison };
}));
router.get('/analytics/:domain/export', can('analytics.export'), handler(async (req, res) => {
  const format = req.query.format || 'json';
  if (!['json', 'csv'].includes(format)) return res.status(400).json({ error: 'Format disponible : json ou csv' });
  const result = await adminService.analytics(req.params.domain, req.query.period || '30d');
  if (format === 'json') return result;
  const body = analyticsToCsv(result);
  res.type('text/csv').attachment(`${result.domain}-${result.period}.csv`).send(body);
}));

router.get('/moderation/summary', can('moderation.read'), handler((req) => adminService.moderationSummary(req.user.userId)));
router.get('/moderation/reports', can('moderation.read'), handler((req) => adminService.reports({
  target_type: req.query.type,
  status: req.query.status,
  priority: req.query.priority,
  assigned_to: req.query.assignedTo,
}, parsePagination(req.query))));
router.get('/moderation/reports/:id', can('moderation.read'), handler((req) => adminService.report(req.params.id)));
router.post('/moderation/reports/:id/assign', can('moderation.write'), handler((req) => adminService.assignReport({ id: req.params.id, assigneeId: requireText(req.body.assigneeId, 'Modérateur'), adminId: req.user.userId })));
router.post('/moderation/reports/:id/notes', can('moderation.write'), handler((req) => adminService.addNote({ id: req.params.id, note: requireText(req.body.note, 'Note interne', 5000), adminId: req.user.userId })));
router.post('/moderation/reports/:id/decisions', can('moderation.write'), handler((req) => adminService.decide({
  id: req.params.id,
  decision: req.body.decision,
  reason: requireText(req.body.reason, 'Motif', 2000),
  note: typeof req.body.note === 'string' ? req.body.note.trim().slice(0, 5000) : null,
  durationHours: parseDuration(req.body.durationHours),
  scope: req.body.scope,
  confirmed: req.body.confirmed,
  adminId: req.user.userId,
})));
router.get('/moderation/appeals', can('moderation.read'), handler((req) => adminService.appeals(parsePagination(req.query), req.query.status)));
router.post('/moderation/appeals/:id/resolve', can('moderation.write'), handler((req) => adminService.resolveAppeal({ id: req.params.id, outcome: req.body.outcome, reason: requireText(req.body.reason, 'Motif'), note: req.body.note, adminId: req.user.userId })));

router.get('/management/users', can('users.read'), handler((req) => adminService.users({ q: req.query.q, status: req.query.status }, parsePagination(req.query))));
router.get('/management/users/:id', can('users.read'), handler((req) => adminService.user(req.params.id)));
router.get('/management/users/:id/public-content', can('users.read'), handler((req) => adminService.userPublicContent(req.params.id, parsePagination(req.query))));
router.get('/management/users/:id/relationships', can('users.read'), handler((req) => adminService.userRelationships(req.params.id)));
router.get('/management/users/:id/safety', can('users.read'), handler((req) => adminService.userSafety(req.params.id)));
router.post('/management/users/:id/sessions/revoke', can('moderation.write'), requireRecentReauth, handler((req) => adminService.revokeUserSessions({ id: req.params.id, reason: requireText(req.body.reason, 'Motif'), adminId: req.user.userId })));
router.post('/management/users/:id/status', can('moderation.write'), requireRecentReauth, handler((req) => adminService.changeUserStatus({ id: req.params.id, status: req.body.status, reason: requireText(req.body.reason, 'Motif'), durationHours: parseDuration(req.body.durationHours), adminId: req.user.userId })));
router.get('/management/private-groups', can('users.read'), handler((req) => adminService.groups(parsePagination(req.query))));
router.get('/management/private-groups/:id', can('users.read'), handler((req) => adminService.detail('organization_groups', req.params.id)));
router.get('/management/communities', can('users.read'), handler((req) => adminService.communities(parsePagination(req.query))));
router.get('/management/communities/:id', can('users.read'), handler((req) => adminService.detail('organization_groups', req.params.id)));
router.get('/management/subscriptions', can('payments.read'), handler((req) => adminService.subscriptions(parsePagination(req.query))));
router.get('/management/subscriptions/:id', can('payments.read'), handler((req) => adminService.detail('badge_subscriptions', req.params.id)));
router.get('/management/payments', can('payments.read'), handler((req) => adminService.payments(parsePagination(req.query))));
router.get('/management/payments/:id', can('payments.read'), handler((req) => adminService.detail('payments', req.params.id)));
router.post('/management/payments/:id/refunds', can('payments.write'), requireRecentReauth, handler((req) => adminService.createRefundRequest({ paymentId: req.params.id, reason: requireText(req.body.reason, 'Motif'), adminId: req.user.userId })));
router.post('/management/refunds/:id/confirm', can('payments.write'), requireRecentReauth, handler((req) => adminService.confirmRefund({ id: req.params.id, reason: requireText(req.body.reason, 'Motif'), adminId: req.user.userId })));
router.get('/management/referrals', can('referrals.read'), handler((req) => adminService.referrals(parsePagination(req.query), req.query.state)));
router.get('/management/referrals/:id', can('referrals.read'), handler((req) => adminService.detail('referral_rewards', req.params.id)));
router.post('/management/referrals/:id/cancel', can('payments.write'), requireRecentReauth, handler((req) => adminService.cancelReferralReward({ id: req.params.id, reason: requireText(req.body.reason, 'Justification'), adminId: req.user.userId })));
router.get('/management/support', can('support.read'), handler((req) => adminService.supportTickets(parsePagination(req.query), req.query.status)));
router.get('/management/support/:id', can('support.read'), handler(async (req) => ({ ticket: await adminService.detail('admin_support_tickets', req.params.id), messages: (await supabase.from('admin_support_messages').select('*').eq('ticket_id', req.params.id).order('created_at')).data || [] })));
router.post('/management/support/:id/assign', can('support.write'), handler((req) => adminService.assignSupport({ id: req.params.id, assigneeId: requireText(req.body.assigneeId, 'Responsable'), adminId: req.user.userId })));
router.post('/management/support/:id/replies', can('support.write'), handler((req) => adminService.replySupport({ id: req.params.id, body: requireText(req.body.body, 'Réponse', 10000), adminId: req.user.userId })));
router.post('/management/support/:id/close', can('support.write'), handler((req) => adminService.setSupportStatus({ id: req.params.id, status: 'closed', adminId: req.user.userId })));
router.post('/management/support/:id/reopen', can('support.write'), handler((req) => adminService.setSupportStatus({ id: req.params.id, status: 'open', adminId: req.user.userId })));
const superAdminOnly = (req, res, next) => (req.user.role === 'super_admin' ? next() : res.status(403).json({ error: 'Accès réservé au super administrateur' }));
const ADMIN_STATUSES = ['active', 'suspended', 'disabled', 'review'];

function actionPrefix(value) {
  if (value == null || value === '') return undefined;
  if (typeof value !== 'string' || !/^[a-z][a-z0-9._]{0,40}$/.test(value)) {
    const error = new Error('Préfixe d’action invalide');
    error.status = 400;
    throw error;
  }
  return value;
}

async function assertAccessChangeAllowed({ actorId, target, updates }) {
  if (actorId === target.id && updates.status && updates.status !== 'active') {
    const error = new Error('Vous ne pouvez pas suspendre ou désactiver votre propre accès.');
    error.status = 409;
    throw error;
  }
  const removesLastSuper = (target.role || 'super_admin') === 'super_admin'
    && (target.status || 'active') === 'active'
    && ((updates.role && updates.role !== 'super_admin') || (updates.status && updates.status !== 'active'));
  if (!removesLastSuper) return;
  const { count, error } = await supabase.from('super_admins').select('id', { count: 'exact', head: true }).eq('role', 'super_admin').eq('status', 'active');
  if (error) throw error;
  if ((count || 0) <= 1) {
    const locked = new Error('Le dernier super administrateur actif ne peut pas être retiré.');
    locked.status = 409;
    throw locked;
  }
}

router.get('/management/admins', superAdminOnly, handler((req) => adminService.admins(parsePagination(req.query))));
router.get('/management/admins/:id', superAdminOnly, handler((req) => adminService.detail('super_admins', req.params.id, 'id,email,name,role,status,last_login_at,created_at,updated_at')));
// Intégrations : compte de service Firebase (notifications push), chiffré en base.
router.get('/integrations/firebase', superAdminOnly, handler(async () => {
  const { hasServiceAccount } = await import('../../platform/firebaseAdmin.js');
  const { lireSecret } = await import('../../platform/secretStore.js');
  const s = await lireSecret('firebase_service_account').catch(() => null);
  const c = s ? JSON.parse(s.valeur) : null;
  return {
    pushActif: hasServiceAccount(),
    source: process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim() ? 'environnement' : (c ? 'console' : null),
    compte: c ? { projectId: c.project_id, clientEmail: c.client_email, majLe: s.majLe } : null,
  };
}));
router.put('/integrations/firebase', superAdminOnly, handler(async (req) => {
  const { validerCompteService, utiliserCompteService } = await import('../../platform/firebaseAdmin.js');
  const { ecrireSecret } = await import('../../platform/secretStore.js');
  const cred = validerCompteService(req.body?.serviceAccount);
  if (cred.project_id !== 'brainet-de5f7') throw Object.assign(new Error(`Ce compte appartient au projet ${cred.project_id}, pas à brainet-de5f7.`), { status: 400 });
  await ecrireSecret('firebase_service_account', JSON.stringify(cred), req.user.userId);
  const ok = await utiliserCompteService(cred);
  await adminService.audit({ adminId: req.user.userId, action: 'integration.firebase', targetType: 'integration', targetId: 'firebase', reason: 'Compte de service mis à jour', metadata: { clientEmail: cred.client_email } });
  return { pushActif: ok, compte: { projectId: cred.project_id, clientEmail: cred.client_email } };
}));

router.post('/management/admins', requireRecentReauth, superAdminOnly, handler(async (req) => {
  const role = req.body.role;
  if (!isAdminRole(role)) {
    const error = new Error('Rôle administratif invalide');
    error.status = 400;
    throw error;
  }
  const password = assertProvisionalPassword(requireText(req.body.password, 'Mot de passe provisoire', 500));
  const reason = requireText(req.body.reason, 'Motif');
  const payload = { email: requireText(req.body.email, 'E-mail', 320).toLowerCase(), name: requireText(req.body.name, 'Nom', 120), role, status: 'active', password_hash: await bcrypt.hash(password, 12) };
  const { data, error } = await supabase.from('super_admins').insert(payload).select('id,email,name,role,status,created_at').single();
  if (error) throw error;
  await adminService.audit({ adminId: req.user.userId, action: 'admin.create', targetType: 'admin', targetId: data.id, reason, metadata: { role } });
  return data;
}));
router.patch('/management/admins/:id', requireRecentReauth, superAdminOnly, handler(async (req) => {
  const updates = {};
  if (req.body.role) {
    if (!isAdminRole(req.body.role)) {
      const error = new Error('Rôle administratif invalide');
      error.status = 400;
      throw error;
    }
    updates.role = req.body.role;
  }
  if (req.body.status) {
    if (!ADMIN_STATUSES.includes(req.body.status)) {
      const error = new Error('État administratif invalide');
      error.status = 400;
      throw error;
    }
    updates.status = req.body.status;
  }
  if (!updates.role && !updates.status) {
    const error = new Error('Aucune modification d’accès');
    error.status = 400;
    throw error;
  }
  const reason = requireText(req.body.reason, 'Motif');
  const current = await adminService.detail('super_admins', req.params.id, 'id,role,status');
  await assertAccessChangeAllowed({ actorId: req.user.userId, target: current, updates });
  const { data, error } = await supabase.from('super_admins').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', req.params.id).select('id,email,name,role,status').single();
  if (error) throw error;
  if (updates.status && updates.status !== 'active') await store.revokeAdminSessions(req.params.id);
  forgetSessionsOf();
  await adminService.audit({ adminId: req.user.userId, action: 'admin.update_access', targetType: 'admin', targetId: req.params.id, reason, metadata: updates });
  return data;
}));
router.get('/audit', can('audit.read'), handler((req) => adminService.auditLog(parsePagination(req.query), {
  adminId: req.query.adminId,
  action: req.query.action,
  actionPrefix: actionPrefix(req.query.actionPrefix),
  result: req.query.result,
})));
router.get('/health', can('health.read'), handler(() => adminService.health()));
router.get('/health/incidents', can('health.read'), handler((req) => adminService.incidents(parsePagination(req.query), req.query.status)));
router.get('/health/incidents/:id', can('health.read'), handler((req) => adminService.detail('platform_incidents', req.params.id)));

router.patch('/settings/profile', handler(async (req) => {
  const name = requireText(req.body.name, 'Nom', 120);
  const { data, error } = await supabase.from('super_admins').update({ name, updated_at: new Date().toISOString() }).eq('id', req.user.userId).select('id,email,name,role,status').single();
  if (error) throw error;
  await adminService.audit({ adminId: req.user.userId, action: 'admin.profile.update', targetType: 'admin', targetId: req.user.userId });
  return data;
}));
router.patch('/settings/preferences', handler(async (req) => {
  const allowed = ['language', 'reducedMotion', 'interfaceScale', 'dataDensity', 'notifications'];
  const preferences = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => allowed.includes(key)));
  const { data, error } = await supabase.from('super_admins').update({ preferences, updated_at: new Date().toISOString() }).eq('id', req.user.userId).select('preferences').single();
  if (error) throw error;
  return data;
}));
router.delete('/settings/sessions', requireRecentReauth, handler(async (req) => {
  await store.revokeAdminSessions(req.user.userId, req.user.sessionId);
  forgetSessionsOf();
  await adminService.audit({ adminId: req.user.userId, action: 'admin.sessions.revoke_all', targetType: 'admin', targetId: req.user.userId });
  return { revoked: true };
}));

export { ROLE_PERMISSIONS };
export default router;
