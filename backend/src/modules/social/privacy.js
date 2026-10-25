import { supabase } from '../../config/supabase.js';
import { findStudent } from '../../platform/memberIdentity.js';

export const denied = (message = 'Ce contenu est privé.') => Object.assign(new Error(message), { status: 403 });

export async function createPrivacyContext(viewerId, db = supabase) {
  const viewer = viewerId ? await findStudent(db, String(viewerId), 'id,uid,settings') : null;
  const ids = [...new Set([viewerId, viewer?.id, viewer?.uid].filter(Boolean).map(String))];
  const cache = new Map();
  const follows = new Set();
  if (ids.length) {
    const result = await db.from('social_follows').select('following_id').in('follower_id', ids);
    if (result.error) throw result.error;
    for (const row of result.data || []) follows.add(String(row.following_id));
  }
  async function owner(id) {
    const key = String(id);
    if (!cache.has(key)) cache.set(key, findStudent(db, key, 'id,uid,settings,status'));
    return cache.get(key);
  }
  async function permits(ownerId, action = 'view') {
    if (ids.includes(String(ownerId))) return true;
    const member = await owner(ownerId);
    if (!member) return false;
    if (ids.includes(String(member.id)) || (member.uid && ids.includes(String(member.uid)))) return true;
    if (['banned', 'suspended'].includes(member.status)) return false;
    const privacy = member.settings?.privacy || {};
    const following = follows.has(String(member.id)) || (member.uid && follows.has(String(member.uid)));
    if (action === 'view') return privacy.visibility !== 'private' || !!following;
    const rule = privacy[action] || 'everyone';
    return rule === 'everyone' || (rule === 'followers' && !!following);
  }
  return { permits, owner, ids };
}

export async function assertPostAccess(viewerId, postId, action = 'view', db = supabase) {
  const { data: post, error } = await db.from('social_posts').select('id,author_id,author_type,group_id,media_type,media_url,created_at,deleted_at,original_post_id').eq('id', postId).maybeSingle();
  if (error) throw error;
  if (!post || post.deleted_at || (post.media_type === 'moment' && Date.now() - new Date(post.created_at).getTime() > 86400000)) throw Object.assign(new Error('Publication introuvable.'), { status: 404 });
  const privacy = await createPrivacyContext(viewerId, db);
  if (post.media_type === 'collab') {
    let collaboration;
    try { collaboration = JSON.parse(post.media_url); } catch { throw denied(); }
    if (!collaboration?.published && !privacy.ids.includes(String(post.author_id)) &&
        !(collaboration?.collaborators || []).some(c => privacy.ids.includes(String(c.id)))) throw denied();
  }
  if (post.author_type === 'student' && (!await privacy.permits(post.author_id) || !await privacy.permits(post.author_id, action))) throw denied();
  if (post.group_id) {
    const { data: group, error: groupError } = await db.from('organization_groups').select('id,type').eq('id', post.group_id).maybeSingle();
    if (groupError) throw groupError;
    if (!group) throw denied();
    if (group.type !== 'public') {
      if (!privacy.ids.length) throw denied();
      const member = await findStudent(db, String(viewerId), 'id');
      if (!member) throw denied();
      const { data, error: membershipError } = await db.from('student_groups').select('group_id').eq('group_id', post.group_id).eq('student_id', member.id).maybeSingle();
      if (membershipError) throw membershipError;
      if (!data) throw denied();
    }
  }
  return post;
}
