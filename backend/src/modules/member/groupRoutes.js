/**
 * /api/groups — réglages et modération des groupes privés et des communautés :
 * règles, catégorie, identifiant, adhésion (libre / sur demande / invitation),
 * validation des publications, rôles, transfert, archivage, suppression,
 * liens d'invitation, recherche et signalements.
 */
import express from 'express';
import crypto from 'node:crypto';
import { db, handler, httpError, isUuid, must, nowIso } from './db.js';
import { requireMember, requireTarget } from './context.js';
import { ROLE_RANK, loadGroup, requireRole, roleIn } from './groups.js';
import { assertAudience } from './policy.js';
import { publicMember, studentsByIds } from './meRoutes.js';

const router = express.Router();
const text = (v, max) => (v === undefined ? undefined : v === null ? null : String(v).trim().slice(0, max) || null);

const groupOut = (g, extra = {}) => ({
  id: g.id, name: g.name, description: g.description || null, type: g.type || 'public',
  avatarUrl: g.avatar_url || null, coverUrl: g.cover_url || null, category: g.category || null, handle: g.handle || null,
  rules: Array.isArray(g.rules) ? g.rules : [], joinPolicy: g.join_policy || 'open', postApproval: Boolean(g.post_approval),
  whoCanPost: g.who_can_post || 'all', feedOrder: g.feed_order || 'recent', archived: Boolean(g.archived_at), archivedAt: g.archived_at || null,
  createdAt: g.created_at, ...extra,
});

async function counts(groupId) {
  const [members, pending] = await Promise.all([
    db().from('student_groups').select('student_id', { count: 'exact', head: true }).eq('group_id', groupId).eq('status', 'active'),
    db().from('student_groups').select('student_id', { count: 'exact', head: true }).eq('group_id', groupId).eq('status', 'pending'),
  ]);
  must(members);
  must(pending);
  return { membersCount: members.count || 0, pendingRequests: pending.count || 0 };
}

async function addMember(groupId, studentId, role = 'member', status = 'active', message = null) {
  must(await db().from('student_groups').upsert({ group_id: groupId, student_id: studentId, role, status, request_message: message, joined_at: nowIso() }, { onConflict: 'student_id,group_id' }).select('student_id'));
}

// --- Aperçu d'un lien d'invitation (sans session) ---
router.get('/invite/:token', handler(async (req) => {
  const link = must(await db().from('group_invite_links').select('*').eq('token', String(req.params.token)).maybeSingle());
  if (!link || (link.expires_at && new Date(link.expires_at) < new Date())) throw httpError(410, 'Ce lien d’invitation a expiré.');
  const g = await loadGroup(link.group_id);
  if (g.archived_at) throw httpError(410, 'Ce groupe est archivé.');
  return { group: groupOut(g), ...(await counts(g.id)) };
}));

router.use(requireMember);

router.post('/invite/:token/join', handler(async (req) => {
  const link = must(await db().from('group_invite_links').select('*').eq('token', String(req.params.token)).maybeSingle());
  if (!link || (link.expires_at && new Date(link.expires_at) < new Date())) throw httpError(410, 'Ce lien d’invitation a expiré.');
  const g = await loadGroup(link.group_id);
  if (g.archived_at) throw httpError(410, 'Ce groupe est archivé.');
  const { role, status } = await roleIn(g, req.member);
  if (role) return { joined: true, status: 'active', group: groupOut(g, { myRole: role }) };
  // Groupe privé « sur validation » : le lien crée une demande que l'administrateur accepte.
  // (Communauté : un lien d'invitation vaut accord des responsables, l'entrée est directe.)
  if (g.type === 'closed' && g.join_policy === 'approval') {
    if (status !== 'pending') await addMember(g.id, req.member.id, 'member', 'pending');
    return { joined: false, status: 'pending', group: groupOut(g, { myStatus: 'pending' }) };
  }
  await addMember(g.id, req.member.id);
  return { joined: true, status: 'active', group: groupOut(g, { myRole: 'member' }) };
}));

router.get('/:id', handler(async (req) => {
  const g = await loadGroup(req.params.id);
  const { role, status } = await roleIn(g, req.member);
  if (g.type === 'closed' && !role) throw httpError(403, 'Ce groupe est privé.');
  return groupOut(g, { myRole: role, myStatus: status, ...(await counts(g.id)) });
}));

router.patch('/:id', handler(async (req) => {
  const { group } = await requireRole(req.params.id, req.member, 'moderator');
  const b = req.body || {};
  const patch = {};
  if (b.name !== undefined) { patch.name = text(b.name, 80); if (!patch.name) throw httpError(400, 'Le nom est requis.'); }
  if (b.description !== undefined) patch.description = text(b.description, 1000);
  if (b.category !== undefined) patch.category = text(b.category, 60);
  if (b.rules !== undefined) {
    if (!Array.isArray(b.rules) || b.rules.length > 30) throw httpError(400, 'rules : liste de 30 règles au plus.');
    patch.rules = b.rules.map((r) => String(r || '').trim().slice(0, 300)).filter(Boolean);
  }
  if (b.handle !== undefined) {
    const handle = b.handle ? String(b.handle).trim().toLowerCase().replace(/^@/, '') : null;
    if (handle && !/^[a-z0-9._-]{3,40}$/.test(handle)) throw httpError(400, 'Identifiant invalide : 3 à 40 caractères (lettres, chiffres, . _ -).');
    if (handle) {
      const taken = must(await db().from('organization_groups').select('id').eq('handle', handle).neq('id', group.id).limit(1));
      if (taken?.length) throw httpError(409, 'Cet identifiant est déjà utilisé.');
    }
    patch.handle = handle;
  }
  if (b.joinPolicy !== undefined) { if (!['open', 'approval', 'invite'].includes(b.joinPolicy)) throw httpError(400, 'joinPolicy : open, approval ou invite.'); patch.join_policy = b.joinPolicy; }
  if (b.postApproval !== undefined) patch.post_approval = b.postApproval === true;
  if (b.whoCanPost !== undefined) { if (!['all', 'admin'].includes(b.whoCanPost)) throw httpError(400, 'whoCanPost : all ou admin.'); patch.who_can_post = b.whoCanPost; }
  if (b.feedOrder !== undefined) { if (!['recent', 'popular'].includes(b.feedOrder)) throw httpError(400, 'feedOrder : recent ou popular.'); patch.feed_order = b.feedOrder; }
  for (const [k, col] of [['avatarUrl', 'avatar_url'], ['coverUrl', 'cover_url']]) if (b[k] !== undefined) patch[col] = text(b[k], 2000);
  if (!Object.keys(patch).length) throw httpError(400, 'Rien à modifier.');
  const g = must(await db().from('organization_groups').update(patch).eq('id', group.id).select('*').single());
  return groupOut(g);
}));

// --- Adhésion ---
router.post('/:id/join', handler(async (req) => {
  const g = await loadGroup(req.params.id);
  if (g.archived_at) throw httpError(409, 'Ce groupe est archivé.');
  const { role, status } = await roleIn(g, req.member);
  if (role) return { status: 'active', role };
  if (status === 'pending') return { status: 'pending' };
  if (g.type === 'closed' || g.join_policy === 'invite') throw httpError(403, 'Ce groupe se rejoint uniquement sur invitation.');
  if (g.join_policy === 'approval') {
    await addMember(g.id, req.member.id, 'member', 'pending', text(req.body?.message, 500));
    return { status: 'pending' };
  }
  await addMember(g.id, req.member.id);
  return { status: 'active', role: 'member' };
}));

router.delete('/:id/membership', handler(async (req) => {
  const g = await loadGroup(req.params.id);
  const { role, status } = await roleIn(g, req.member);
  if (role === 'owner') throw httpError(409, 'Transférez la propriété du groupe avant de le quitter.');
  if (!role && status !== 'pending') throw httpError(404, 'Vous n’êtes pas membre de ce groupe.');
  must(await db().from('student_groups').delete().eq('group_id', g.id).eq('student_id', req.member.id).select('student_id'));
  return { left: true };
}));

router.get('/:id/requests', handler(async (req) => {
  const { group } = await requireRole(req.params.id, req.member, 'moderator');
  const rows = must(await db().from('student_groups').select('student_id, request_message, joined_at').eq('group_id', group.id).eq('status', 'pending').order('joined_at', { ascending: true })) || [];
  const people = await studentsByIds(rows.map((r) => r.student_id));
  return rows.map((r) => ({ member: publicMember(people.get(String(r.student_id)) || { id: r.student_id }), message: r.request_message, requestedAt: r.joined_at }));
}));

async function pendingRow(groupId, memberId) {
  const row = must(await db().from('student_groups').select('student_id, status').eq('group_id', groupId).eq('student_id', memberId).maybeSingle());
  if (!row || row.status !== 'pending') throw httpError(404, 'Demande introuvable.');
}

router.post('/:id/requests/:memberId/approve', handler(async (req) => {
  const { group } = await requireRole(req.params.id, req.member, 'moderator');
  const target = await requireTarget(req.params.memberId);
  await pendingRow(group.id, target.id);
  must(await db().from('student_groups').update({ status: 'active', joined_at: nowIso() }).eq('group_id', group.id).eq('student_id', target.id).select('student_id'));
  return { approved: true, memberId: target.id };
}));

router.post('/:id/requests/:memberId/decline', handler(async (req) => {
  const { group } = await requireRole(req.params.id, req.member, 'moderator');
  const target = await requireTarget(req.params.memberId);
  await pendingRow(group.id, target.id);
  must(await db().from('student_groups').delete().eq('group_id', group.id).eq('student_id', target.id).select('student_id'));
  return { declined: true, memberId: target.id };
}));

// --- Membres et rôles ---
router.get('/:id/members', handler(async (req) => {
  const g = await loadGroup(req.params.id);
  const { role } = await roleIn(g, req.member);
  if (g.type === 'closed' && !role) throw httpError(403, 'Ce groupe est privé.');
  const rows = must(await db().from('student_groups').select('student_id, role, joined_at').eq('group_id', g.id).eq('status', 'active')) || [];
  const people = await studentsByIds(rows.map((r) => r.student_id));
  const ownerKeys = [g.creator_id, g.created_by].filter(Boolean).map(String);
  const q = String(req.query.q || '').trim().toLowerCase();
  return rows
    .map((r) => {
      const s = people.get(String(r.student_id));
      const isOwner = ownerKeys.includes(String(r.student_id)) || (s?.uid && ownerKeys.includes(String(s.uid)));
      return { member: publicMember(s || { id: r.student_id }), role: isOwner ? 'owner' : r.role || 'member', joinedAt: r.joined_at };
    })
    .filter((m) => !q || m.member.name?.toLowerCase().includes(q) || m.member.username?.includes(q))
    .sort((a, b) => ROLE_RANK[b.role] - ROLE_RANK[a.role]);
}));

router.post('/:id/members', handler(async (req, res) => {
  const { group } = await requireRole(req.params.id, req.member, 'moderator');
  if (group.archived_at) throw httpError(409, 'Ce groupe est archivé.');
  const target = await requireTarget(req.body?.memberId);
  await assertAudience(target.id, req.member.id, 'group_add', 'Ce membre n’accepte pas d’être ajouté à un groupe par vous.');
  const { role } = await roleIn(group, target);
  if (!role) await addMember(group.id, target.id);
  res.status(201);
  return { added: true, memberId: target.id };
}));

router.patch('/:id/members/:memberId', handler(async (req) => {
  const { group } = await requireRole(req.params.id, req.member, 'owner');
  const target = await requireTarget(req.params.memberId);
  if (!['moderator', 'member'].includes(req.body?.role)) throw httpError(400, 'role : moderator ou member (utilisez le transfert pour la propriété).');
  const { role } = await roleIn(group, target);
  if (!role) throw httpError(404, 'Ce membre ne fait pas partie du groupe.');
  if (role === 'owner') throw httpError(400, 'Le propriétaire ne peut pas changer de rôle ainsi.');
  must(await db().from('student_groups').update({ role: req.body.role }).eq('group_id', group.id).eq('student_id', target.id).select('student_id'));
  return { memberId: target.id, role: req.body.role };
}));

router.delete('/:id/members/:memberId', handler(async (req) => {
  const { group, role: myRole } = await requireRole(req.params.id, req.member, 'moderator');
  const target = await requireTarget(req.params.memberId);
  const { role } = await roleIn(group, target);
  if (!role) throw httpError(404, 'Ce membre ne fait pas partie du groupe.');
  if (ROLE_RANK[role] >= ROLE_RANK[myRole]) throw httpError(403, 'Vous ne pouvez pas retirer un responsable de même rang ou supérieur.');
  must(await db().from('student_groups').delete().eq('group_id', group.id).eq('student_id', target.id).select('student_id'));
  return { removed: true, memberId: target.id };
}));

router.post('/:id/transfer', handler(async (req) => {
  const { group } = await requireRole(req.params.id, req.member, 'owner');
  const target = await requireTarget(req.body?.memberId);
  if (target.id === req.member.id) throw httpError(400, 'Vous êtes déjà propriétaire.');
  const { role } = await roleIn(group, target);
  if (!role) throw httpError(400, 'Le nouveau propriétaire doit être membre du groupe.');
  const patch = { creator_id: target.id };
  if ('created_by' in group) patch.created_by = target.id;
  must(await db().from('organization_groups').update(patch).eq('id', group.id).select('id'));
  await addMember(group.id, target.id, 'owner');
  await addMember(group.id, req.member.id, 'moderator');
  return { ownerId: target.id };
}));

// --- Archivage et suppression ---
router.post('/:id/archive', handler(async (req) => {
  const { group } = await requireRole(req.params.id, req.member, 'owner');
  return groupOut(must(await db().from('organization_groups').update({ archived_at: group.archived_at || nowIso() }).eq('id', group.id).select('*').single()));
}));

router.post('/:id/unarchive', handler(async (req) => {
  const { group } = await requireRole(req.params.id, req.member, 'owner');
  return groupOut(must(await db().from('organization_groups').update({ archived_at: null }).eq('id', group.id).select('*').single()));
}));

router.delete('/:id', handler(async (req) => {
  const { group } = await requireRole(req.params.id, req.member, 'owner');
  if (req.body?.confirmation !== group.name && req.body?.confirmation !== 'SUPPRIMER') throw httpError(400, 'Confirmez en saisissant le nom du groupe.');
  await db().from('social_posts').update({ deleted_at: nowIso() }).eq('group_id', group.id).is('deleted_at', null);
  await db().from('group_invite_links').delete().eq('group_id', group.id);
  await db().from('student_groups').delete().eq('group_id', group.id);
  must(await db().from('organization_groups').delete().eq('id', group.id).select('id'));
  return { deleted: true };
}));

// --- Lien d'invitation ---
const linkOut = (l) => l && ({ token: l.token, url: `${(process.env.PUBLIC_SITE_URL || '').replace(/\/$/, '')}/invitation/${l.token}`, expiresAt: l.expires_at, createdAt: l.created_at });

router.get('/:id/invite-link', handler(async (req) => {
  const { group } = await requireRole(req.params.id, req.member, 'moderator');
  const l = must(await db().from('group_invite_links').select('*').eq('group_id', group.id).maybeSingle());
  return { link: l && (!l.expires_at || new Date(l.expires_at) > new Date()) ? linkOut(l) : null };
}));

router.post('/:id/invite-link', handler(async (req, res) => {
  const { group } = await requireRole(req.params.id, req.member, 'moderator');
  const days = req.body?.expiresInDays == null ? 7 : Number(req.body.expiresInDays);
  if (!Number.isFinite(days) || days < 0 || days > 365) throw httpError(400, 'expiresInDays : 0 (sans expiration) à 365.');
  const row = { group_id: group.id, token: crypto.randomBytes(18).toString('base64url'), expires_at: days ? new Date(Date.now() + days * 864e5).toISOString() : null, created_at: nowIso() };
  const l = must(await db().from('group_invite_links').upsert(row, { onConflict: 'group_id' }).select('*').single());
  res.status(201);
  return { link: linkOut(l) };
}));

router.delete('/:id/invite-link', handler(async (req) => {
  const { group } = await requireRole(req.params.id, req.member, 'moderator');
  await db().from('group_invite_links').delete().eq('group_id', group.id);
  return { link: null };
}));

// --- Publications en attente de validation ---
router.get('/:id/pending-posts', handler(async (req) => {
  const { group } = await requireRole(req.params.id, req.member, 'moderator');
  const posts = must(await db().from('social_posts').select('*').eq('group_id', group.id).eq('approval_status', 'pending').is('deleted_at', null).order('created_at', { ascending: true })) || [];
  const people = await studentsByIds(posts.map((p) => p.author_id));
  return posts.map((p) => ({ id: p.id, content: p.content, mediaType: p.media_type, mediaUrl: p.media_url, createdAt: p.created_at, author: publicMember(people.get(String(p.author_id)) || { id: p.author_id }) }));
}));

for (const [action, status] of [['approve', 'approved'], ['reject', 'rejected']]) {
  router.post(`/:id/pending-posts/:postId/${action}`, handler(async (req) => {
    const { group } = await requireRole(req.params.id, req.member, 'moderator');
    if (!isUuid(req.params.postId)) throw httpError(404, 'Publication introuvable.');
    const updated = must(await db().from('social_posts').update({ approval_status: status }).eq('id', req.params.postId).eq('group_id', group.id).eq('approval_status', 'pending').select('id'));
    if (!updated?.length) throw httpError(404, 'Publication introuvable ou déjà traitée.');
    return { postId: req.params.postId, status };
  }));
}

// --- Recherche dans le groupe ---
router.get('/:id/search', handler(async (req) => {
  const g = await loadGroup(req.params.id);
  const { role } = await roleIn(g, req.member);
  if (g.type === 'closed' && !role) throw httpError(403, 'Ce groupe est privé.');
  const q = String(req.query.q || '').trim().replace(/[%_\\]/g, '');
  if (q.length < 2) throw httpError(400, 'Saisissez au moins 2 caractères.');
  const posts = must(await db().from('social_posts').select('id, author_id, content, media_type, media_url, created_at').eq('group_id', g.id).eq('approval_status', 'approved').is('deleted_at', null).ilike('content', `%${q}%`).order('created_at', { ascending: false }).limit(50)) || [];
  const people = await studentsByIds(posts.map((p) => p.author_id));
  return posts.map((p) => ({ id: p.id, content: p.content, mediaType: p.media_type, mediaUrl: p.media_url, createdAt: p.created_at, author: publicMember(people.get(String(p.author_id)) || { id: p.author_id }) }));
}));

// --- Signalements concernant le groupe (vue des responsables) ---
router.get('/:id/reports', handler(async (req) => {
  const { group } = await requireRole(req.params.id, req.member, 'moderator');
  const posts = must(await db().from('social_posts').select('id').eq('group_id', group.id).order('created_at', { ascending: false }).limit(1000)) || [];
  const ids = posts.map((p) => String(p.id));
  const [onPosts, onGroup] = await Promise.all([
    ids.length ? db().from('moderation_reports').select('id, target_type, target_id, reason, status, created_at').in('target_type', ['post', 'reel', 'moment', 'combined']).in('target_id', ids) : { data: [] },
    db().from('moderation_reports').select('id, target_type, target_id, reason, status, created_at').eq('target_type', 'community').eq('target_id', group.id),
  ]);
  return [...(must(onPosts) || []), ...(must(onGroup) || [])].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}));

export default router;
