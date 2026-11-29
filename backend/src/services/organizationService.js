import { publish } from '../platform/realtime.js';
import { supabase } from '../config/supabase.js';
import bcrypt from 'bcrypt';

export const organizationService = {
  // Créer une organisation (inscription entreprise)
  async createOrganization(orgData) {
    const { name, email, password, phone, address, siret } = orgData;

    // Vérifier si l'email existe déjÉ
    const { data: existing } = await supabase
      .from('organizations')
      .select('id')
      .eq('email', email)
      .single();

    if (existing) {
      throw new Error('Cet email est déjà  utilisé');
    }

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(password, 10);

    // Créer l'organisation (le trigger générera automatiquement le code d'accès)
    const { data, error } = await supabase
      .from('organizations')
      .insert({
        name,
        email,
        password_hash: passwordHash,
        phone,
        address,
        siret,
        status: 'active' // Auto-approved
      })
      .select()
      .single();

    if (error) throw error;

    return data;
  },

  // Récupérer une organisation par ID
  async getOrganization(orgId) {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', orgId)
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer une organisation par email
  async getOrganizationByEmail(email) {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('email', email)
      .single();

    if (error) return null;
    return data;
  },

  // Vérifier le mot de passe
  async verifyPassword(organization, password) {
    return await bcrypt.compare(password, organization.password_hash);
  },

  // Récupérer les étudiants d'une organisation
  async getOrganizationStudents(orgId) {
    const { data, error } = await supabase
      .from('students')
      .select(`
        id,
        first_name,
        last_name,
        email,
        registered_with_code,
        created_at
      `)
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  // Récupérer les statistiques détaillées d'une organisation
  async getOrganizationStats(orgId) {
    const [groups, members, posts] = await Promise.all([
      supabase.from('organization_groups').select('*', { count: 'exact', head: true }).eq('organization_id', orgId),
      supabase.from('students').select('*', { count: 'exact', head: true }).eq('organization_id', orgId),
      supabase.from('social_posts').select('*', { count: 'exact', head: true }).eq('author_id', orgId).eq('author_type', 'organization').is('deleted_at', null)
    ]);
    for (const result of [groups, members, posts]) if (result.error) throw result.error;
    return { groupsCount: groups.count || 0, membersCount: members.count || 0, postsCount: posts.count || 0 };
  },

  // Générer un nouveau code d'accès
  async regenerateAccessCode(orgId) {
    // Appeler la fonction PostgreSQL pour générer un nouveau code
    const { data, error } = await supabase.rpc('generate_access_code');

    if (error) throw error;

    const newCode = data;

    // Mettre à jour l'organisation avec le nouveau code
    const { data: org, error: updateError } = await supabase
      .from('organizations')
      .update({ access_code: newCode })
      .eq('id', orgId)
      .select()
      .single();

    if (updateError) throw updateError;
    return org;
  },

  // Mettre à jour le profil de l'organisation
  async updateOrganization(orgId, updates) {
    const { data, error } = await supabase
      .from('organizations')
      .update(updates)
      .eq('id', orgId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // --- GESTION DES GROUPES ---

  // Créer un nouveau groupe pour une organisation
  async createGroup(orgId, groupData) {
    const { name, description } = groupData;
    const { data, error } = await supabase
      .from('organization_groups')
      .insert({
        organization_id: orgId,
        name,
        description,
        type: 'private'
      })
      .select()
      .single();

    if (error) throw error;

    // Inscrire automatiquement l'organisation au groupe qu'elle crée
    try {
      await supabase
        .from('student_groups')
        .insert({
          organization_id: orgId,
          group_id: data.id,
          status: 'active'
        });
    } catch (e) {
      console.error("Auto-join failed for organization", e);
    }

    return data;
  },

  // Lister les groupes d'une organisation (intranet)
  async getOrganizationGroups(orgId) {
    const { data: linked, error: errLinked } = await supabase
      .from('organization_groups')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (errLinked) throw errLinked;

    const data = (linked || []).slice().sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );

    if (data.length > 0) {
      await Promise.all(
        data.map(async (g) => {
          const { count } = await supabase
            .from('student_groups')
            .select('*', { count: 'exact', head: true })
            .eq('group_id', g.id);
          g.member_count = count || 0;
        })
      );
    }

    return data;
  },

  // Supprimer un groupe intranet
  async deleteGroup(orgId, groupId) {
    const { data: row, error: fetchErr } = await supabase
      .from('organization_groups')
      .select('id, organization_id, creator_id')
      .eq('id', groupId)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!row) {
      throw new Error('Groupe introuvable');
    }

    const ownsIntranet =
      row.organization_id != null && String(row.organization_id) === String(orgId);

    if (!ownsIntranet) {
      throw new Error('Accès refusé');
    }

    const { error } = await supabase.from('organization_groups').delete().eq('id', groupId);
    if (error) throw error;
    return true;
  },

  // Récupérer les étudiants d'un groupe spécifique
  async getGroupStudents(groupId) {
    // Manual Join
    const { data: studentGroups, error } = await supabase
      .from('student_groups')
      .select('student_id, joined_at, status')
      .eq('group_id', groupId);

    if (error) throw error;

    const studentIds = studentGroups.map(sg => sg.student_id).filter(Boolean);

    if (studentIds.length === 0) return [];

    const { data: students } = await supabase
      .from('students')
      .select('id, first_name, last_name, email')
      .in('id', studentIds);

    return students.map(s => {
      const link = studentGroups.find(sg => String(sg.student_id) === String(s.id));
      return {
        ...link,
        students: s // Keep structure similar to original return if possible
      };
    });
  },

  // --- FLUX DE GROUPE (POSTS & CHAT) ---
  async createGroupPost(groupId, authorId, authorType, content, type = 'text', resourceUrl = null, resourceMeta = null) {
    const { data, error } = await supabase
      .from('group_posts')
      .insert({
        group_id: groupId,
        author_id: authorId,
        author_type: authorType,
        content,
        post_type: type,
        resource_url: resourceUrl,
        resource_meta: resourceMeta
      })
      .select()
      .single();

    if (error) throw error;
    publish({ type: 'group:post', audience: 'all', data: { groupId } });
    return data;
  },

  // Récupérer le flux d'un groupe
  async getGroupFeed(groupId) {
    const { data: posts, error } = await supabase
      .from('group_posts')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Manual Join for Authors
    if (!posts || posts.length === 0) return [];

    const studentIds = [...new Set(posts.filter(p => p.author_type === 'student').map(p => p.author_id))];
    const orgIds = [...new Set(posts.filter(p => p.author_type === 'organization').map(p => p.author_id))];

    let students = [], orgs = [];

    if (studentIds.length > 0) {
      const { data } = await supabase.from('students').select('id, first_name, last_name, avatar_url').in('id', studentIds);
      students = data || [];
    }
    if (orgIds.length > 0) {
      const { data } = await supabase.from('organizations').select('id, name, logo_url').in('id', orgIds);
      orgs = data || [];
    }

    return posts.map(p => ({
      ...p,
      student_author: p.author_type === 'student' ? students.find(s => String(s.id) === String(p.author_id)) : null,
      org_author: p.author_type === 'organization' ? orgs.find(o => String(o.id) === String(p.author_id)) : null
    }));
  },

};
