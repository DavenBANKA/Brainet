import { supabase } from '../config/supabase.js';
import { getPgPool } from '../config/dbPool.js';
import { normalizeUuid } from '../config/brainetOrg.js';

/** Valeur pour colonnes id / FK : UUID canonique, sinon chaîne (schémas students.id en VARCHAR). */
function sqlIdForFk(value) {
  if (value == null || value === '') return null;
  const u = normalizeUuid(value);
  if (u) return u;
  const s = String(value).trim();
  return s || null;
}

/** Messages actionnables pour échecs insert groupe (même table que les communautés). */
function formatGroupInsertError(error) {
  if (!error) return 'Impossible de créer le groupe.';
  const msg = String(error.message || '');
  const code = error.code;
  const details = error.details != null ? String(error.details) : '';
  const hint = error.hint != null ? String(error.hint) : '';
  const tech = [details && `Détails : ${details}`, hint && `Indice : ${hint}`].filter(Boolean).join('\n');

  if (code === '42501' || /permission denied|row-level security|violates row-level security/i.test(msg)) {
    return 'La base refuse la création (politique RLS). Dans Supabase : vérifier les politiques sur organization_groups et student_groups pour les inserts autorisés.';
  }
  if (code === '42804' || code === '22P02' || (/organization_id|created_by/i.test(msg) && /uuid|character varying/i.test(msg))) {
    return [
      'Création impossible (types uuid / texte). Réexécutez le script mis à jour create_organization_group_student_fn.sql (trigger notify_students_new_group + student_groups), puis Reload schema.',
      tech || null
    ]
      .filter(Boolean)
      .join('\n');
  }
  if (code === '23502' || /not-null constraint/i.test(msg)) {
    return `Contrainte SQL (valeur manquante) : ${msg}. Vérifiez les migrations sur organization_groups.`;
  }
  if (code === '23503' || /foreign key/i.test(msg)) {
    return `Référence invalide : ${msg}`;
  }
  return [msg || 'Impossible de créer le groupe.', tech].filter(Boolean).join('\n');
}

/**
 * INSERT via PostgREST (fetch HTTP) avec `organization_id: null` en JSON brut.
 * Contourne les cas où le client JS / une DEFAULT en base provoquent encore 42804,
 * et évite le pool `pg` vers `db.*.supabase.co` (souvent ENOTFOUND en local).
 */
async function insertOrganizationGroupViaRest({ name, description, type, createdBy }) {
  const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY;
  if (!base || !key) {
    throw new Error('SUPABASE_URL ou clé API manquante');
  }

  // Ne pas envoyer organization_id du tout (ni null) : PostgREST / le client peut retirer les null
  // et réappliquer une DEFAULT varchar → 42804 sur colonne uuid.
  const body = { name, description, type };
  if (createdBy) body.created_by = createdBy;

  const res = await fetch(`${base}/rest/v1/organization_groups`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      Accept: 'application/json'
    },
    body: JSON.stringify(body)
  });

  const text = await res.text();
  if (!res.ok) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw Object.assign(new Error(text || `HTTP ${res.status}`), { code: String(res.status) });
    }
    const err = new Error(parsed.message || text || `HTTP ${res.status}`);
    err.code = parsed.code;
    throw err;
  }

  const json = JSON.parse(text);
  return Array.isArray(json) ? json[0] : json;
}

/**
 * Certaines installations renvoient un payload RPC atypique (string UUID, array, objet imbriqué).
 * Cette fonction normalise le résultat vers une ligne `organization_groups` avec `id`.
 */
async function coerceCreatedGroupRow(rawGroup) {
  let candidate = rawGroup;
  if (Array.isArray(candidate)) candidate = candidate[0];

  if (candidate && typeof candidate === 'object' && candidate.id) {
    return candidate;
  }

  let groupId = null;
  if (typeof candidate === 'string') {
    groupId = candidate;
  } else if (candidate && typeof candidate === 'object') {
    groupId =
      candidate.group_id ||
      candidate.organization_group_id ||
      candidate.create_organization_group_student?.id ||
      null;
  }

  if (!groupId) return null;

  const { data, error } = await supabase
    .from('organization_groups')
    .select('*')
    .eq('id', groupId)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

/**
 * Cœur commun : communautés publiques et groupes privés (sans organization_id pour éviter 42804 PostgREST).
 */
async function createStudentGroupLikeCommunity(svc, studentId, { name, description }, groupType = 'public') {
  const trimmed = name != null ? String(name).trim() : '';
  if (trimmed.length < 2) {
    throw new Error('Nom du groupe requis (2 caractères minimum).');
  }

  const allowedTypes = ['public', 'closed'];
  const type = allowedTypes.includes(groupType) ? groupType : 'public';

  const student = await resolveStudentRowForGroupMembership(supabase, studentId);
  if (!student?.id) {
    throw new Error('Profil étudiant introuvable. Reconnectez-vous.');
  }

  const desc = description != null ? String(description).trim() || null : null;
  const createdBy = sqlIdForFk(student.id);

  // Ne pas inclure organization_id : les libs peuvent supprimer les clés null et réappliquer une DEFAULT toxique.
  const row = {
    name: trimmed,
    description: desc,
    type
  };
  if (createdBy) row.created_by = createdBy;

  let data = null;
  let error = null;

  // En environnement local, le pool PostgreSQL connaît le schéma réel. On le
  // privilégie afin de ne pas dépendre d'une ancienne RPC Supabase dont le
  // paramètre `created_by` peut encore être typé UUID alors que la colonne est
  // devenue VARCHAR après la migration Firebase.
  const directPool = getPgPool();
  if (directPool) {
    try {
      const directInsert = createdBy
        ? await directPool.query(
            `INSERT INTO public.organization_groups (name, description, type, created_by)
             VALUES ($1, $2, $3, $4::text)
             RETURNING *`,
            [trimmed, desc, type, String(createdBy)]
          )
        : await directPool.query(
            `INSERT INTO public.organization_groups (name, description, type)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [trimmed, desc, type]
          );
      data = directInsert.rows[0] || null;
    } catch (directError) {
      // Le pool distant peut être indisponible ou utiliser l'ancien schéma :
      // les chemins RPC/PostgREST ci-dessous restent alors disponibles.
      console.warn('createStudentGroupLikeCommunity direct pg:', directError.message || directError);
    }
  }

  const rpcRes = data ? { data: null, error: null } : await supabase.rpc('create_organization_group_student', {
    p_name: trimmed,
    p_description: desc,
    p_type: type,
    p_created_by: createdBy != null && createdBy !== '' ? String(createdBy) : null
  });

  const rpcMissing =
    rpcRes.error &&
    /Could not find the function|does not exist|schema cache|PGRST202|404/i.test(
      `${rpcRes.error.message || ''}${rpcRes.error.details || ''}`
    );

  if (!data && !rpcRes.error && rpcRes.data) {
    data = rpcRes.data;
  } else if (!rpcMissing && rpcRes.error) {
    console.warn('create_organization_group_student RPC:', rpcRes.error);
  }

  if (data && !data.id) {
    data = await coerceCreatedGroupRow(data);
  }

  if (!data) {
    const ins = await supabase.from('organization_groups').insert(row).select().single();
    data = ins.data;
    error = ins.error;
  }

  const msg0 = String(error?.message || '');
  const needsInsertFallback =
    error &&
    (error.code === '42501' ||
      /permission denied|row-level security|violates row-level security/i.test(msg0) ||
      (error.code === '42804' && /organization_id/i.test(msg0)));

  // 1) Repli REST : même hôte que l’API (pas de résolution db.*), JSON avec null explicite.
  if (needsInsertFallback) {
    try {
      data = await insertOrganizationGroupViaRest({
        name: trimmed,
        description: desc,
        type,
        createdBy: createdBy || undefined
      });
      error = null;
      if (data && !data.id) {
        data = await coerceCreatedGroupRow(data);
      }
    } catch (restErr) {
      console.warn('insertOrganizationGroupViaRest:', restErr.message || restErr);
    }
  }

  // 2) Repli pg direct (si DATABASE_URL joignable — souvent bloqué en local : ENOTFOUND).
  if (error && needsInsertFallback) {
    const pool = getPgPool();
    if (pool) {
      try {
        if (createdBy) {
          const r = await pool.query(
            `INSERT INTO public.organization_groups (name, description, type, created_by)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [trimmed, desc, type, createdBy]
          );
          data = r.rows[0];
          error = null;
        } else {
          const r = await pool.query(
            `INSERT INTO public.organization_groups (name, description, type)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [trimmed, desc, type]
          );
          data = r.rows[0];
          error = null;
        }
      } catch (pgErr) {
        if (pgErr?.code === 'ENOTFOUND') {
          console.warn(
            'Pool Postgres : hôte `db.*.supabase.co` introuvable (réseau/DNS). Le repli REST ci-dessus doit suffire ; sinon vérifiez DATABASE_URL ou le pooler Supabase.'
          );
        } else {
          console.error('createStudentGroupLikeCommunity pg fallback:', pgErr);
        }
      }
    }
  }

  if (error) {
    console.error('createStudentGroupLikeCommunity insert:', error);
    throw new Error(formatGroupInsertError(error));
  }

  if (!data?.id) {
    throw new Error('Création du groupe incomplète : identifiant de groupe manquant.');
  }

  // Groupe privé « closed » : pas de self-join via joinGroup (bloqué) ; le créateur est ajouté explicitement
  if (type === 'closed') {
    try {
      const { error: memErr } = await supabase.from('student_groups').insert({
        group_id: data.id,
        student_id: student.id,
        status: 'active'
      });
      if (memErr?.code === '23505') {
        // Idempotence: if membership already exists, force it to active.
        const { error: updateMemErr } = await supabase
          .from('student_groups')
          .update({ status: 'active' })
          .eq('group_id', data.id)
          .eq('student_id', student.id);
        if (updateMemErr) {
          console.error('createClosedGroup membership update:', updateMemErr);
          throw new Error("Impossible d'initialiser votre appartenance au groupe privé.");
        }
      } else if (memErr) {
        console.error('createClosedGroup membership:', memErr);
        throw new Error("Impossible d'initialiser votre appartenance au groupe privé.");
      }
    } catch (membershipError) {
      console.error('[CreateGroup] Exception lors de l\'ajout du créateur:', membershipError);
      // Ne pas bloquer la création du groupe
    }
  }

  return data;
}

/**
 * L'API expose souvent id = uid Firebase, alors que student_groups.student_id
 * référence students.id (PK). Résout uid ou id vers la ligne étudiant.
 */
async function resolveStudentRowForGroupMembership(supabase, studentIdParam) {
  if (studentIdParam == null || studentIdParam === '') return null;
  const sel = 'id, organization_id';

  const pool = getPgPool();
  if (pool) {
    const direct = await pool.query(
      'SELECT id, organization_id FROM students WHERE id::text = $1 LIMIT 1',
      [String(studentIdParam)]
    );
    if (direct.rows[0]) return direct.rows[0];

    const uidColumn = await pool.query(
      `SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'students' AND column_name = 'uid'`
    );
    if (uidColumn.rowCount) {
      const byUid = await pool.query(
        'SELECT id, organization_id FROM students WHERE uid = $1 LIMIT 1',
        [String(studentIdParam)]
      );
      return byUid.rows[0] ?? null;
    }
    return null;
  }

  let { data, error } = await supabase.from('students').select(sel).eq('uid', studentIdParam).limit(1);
  if (error) throw error;
  if (data?.[0]) return data[0];
  ({ data, error } = await supabase.from('students').select(sel).eq('id', studentIdParam).limit(1));
  if (error) throw error;
  return data?.[0] ?? null;
}

/**
 * PK `students.id` du créateur du groupe privé : `organization_groups.created_by`,
 * ou à défaut le premier membre actif (joined_at le plus ancien) lorsque `created_by`
 * est NULL (insert RPC / types uuid·varchar / anciennes lignes).
 */
async function getEffectiveClosedGroupCreatorStudentPk(supabase, groupId, preloadedCreatedBy) {
  let createdBy = preloadedCreatedBy;
  if (createdBy === undefined) {
    const { data: grp, error } = await supabase
      .from('organization_groups')
      .select('created_by')
      .eq('id', groupId)
      .maybeSingle();
    if (error) throw error;
    createdBy = grp?.created_by;
  }
  if (createdBy != null && String(createdBy).trim() !== '') {
    return String(createdBy);
  }

  const { data: rows, error: rerr } = await supabase
    .from('student_groups')
    .select('student_id, joined_at')
    .eq('group_id', groupId)
    .eq('status', 'active');

  if (rerr) throw rerr;
  if (!rows?.length) return null;

  const sorted = [...rows].sort((a, b) => {
    const ta = a.joined_at ? new Date(a.joined_at).getTime() : 0;
    const tb = b.joined_at ? new Date(b.joined_at).getTime() : 0;
    if (ta !== tb) return ta - tb;
    return String(a.student_id || '').localeCompare(String(b.student_id || ''));
  });
  const sid = sorted[0]?.student_id;
  return sid != null ? String(sid) : null;
}

function omitInviteCodeFromGroupRow(group) {
  if (!group || typeof group !== 'object') return group;
  const { invite_code: _omit, ...rest } = group;
  return rest;
}

export const studentService = {
  // CrÉ©er un É©tudiant
  async createStudent(studentData) {
    const { data, error } = await supabase
      .from('students')
      .insert({
        name: studentData.name,
        email: studentData.email
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer un É©tudiant
  async getStudent(studentId) {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .single();

    if (error) throw error;
    return data;
  },

  /** Le créateur du groupe (created_by = students.id) peut modifier nom / permissions. */
  async assertUserOwnsGroup(userId, groupId) {
    const row = await resolveStudentRowForGroupMembership(supabase, userId);
    if (!row?.id) return false;
    const { data: group } = await supabase
      .from('organization_groups')
      .select('created_by')
      .eq('id', groupId)
      .maybeSingle();
    if (!group) return false;
    try {
      const effectivePk = await getEffectiveClosedGroupCreatorStudentPk(supabase, groupId, group.created_by);
      return !!(effectivePk && String(effectivePk) === String(row.id));
    } catch {
      return false;
    }
  },

  /** Vérifie si l'utilisateur (uid Firebase ou id PK) est membre du groupe. */
  async isUserMemberOfGroup(userId, groupId) {
    const row = await resolveStudentRowForGroupMembership(supabase, userId);
    if (!row?.id) return false;
    const { data } = await supabase
      .from('student_groups')
      .select('group_id')
      .eq('group_id', groupId)
      .eq('student_id', row.id)
      .maybeSingle();
    return !!data;
  },

  /** Groupe privé « closed » : seul le créateur (created_by) gère les membres. */
  async assertClosedGroupAdmin(adminUserId, groupId) {
    const admin = await resolveStudentRowForGroupMembership(supabase, adminUserId);
    if (!admin?.id) throw new Error('Profil introuvable.');
    const { data: group, error } = await supabase
      .from('organization_groups')
      .select('type, created_by')
      .eq('id', groupId)
      .single();
    if (error) throw error;
    if (group.type !== 'closed') {
      throw new Error('Cette action concerne uniquement les groupes privés.');
    }
    const effectiveCreatorPk = await getEffectiveClosedGroupCreatorStudentPk(supabase, groupId, group.created_by);
    if (!effectiveCreatorPk || String(effectiveCreatorPk) !== String(admin.id)) {
      throw new Error('Seul l’administrateur du groupe peut effectuer cette action.');
    }
    return { admin, group };
  },

  // RÉ©cupÉ©rer un groupe par son ID (les groupes « closed » exigent d’être membre)
  async getGroupById(groupId, options = {}) {
    const viewerUserId = options.viewerUserId ?? null;

    const { data: group, error } = await supabase
      .from('organization_groups')
      .select('*')
      .eq('id', groupId)
      .single();

    if (error) throw error;

    if (group.type === 'closed') {
      if (!viewerUserId) {
        const err = new Error('PRIVATE_GROUP_AUTH_REQUIRED');
        err.code = 'PRIVATE_GROUP_AUTH_REQUIRED';
        throw err;
      }
      const isMem = await this.isUserMemberOfGroup(viewerUserId, groupId);
      if (!isMem) {
        const err = new Error('PRIVATE_GROUP_FORBIDDEN');
        err.code = 'PRIVATE_GROUP_FORBIDDEN';
        throw err;
      }
    }

    // Compter les membres via la colonne member_count (maintenue par trigger)
    const memberCount = group.member_count ?? 0;

    let creator_uid = null;
    let viewer_is_admin = false;
    let creator_first_name = null;
    let creator_last_name = null;
    let creator_avatar_url = null;
    const effectiveCreatorPk = await getEffectiveClosedGroupCreatorStudentPk(supabase, groupId, group.created_by);
    if (effectiveCreatorPk) {
      const { data: cr } = await supabase
        .from('students')
        .select('uid, first_name, last_name, avatar_url')
        .eq('id', effectiveCreatorPk)
        .maybeSingle();
      creator_uid = cr?.uid ?? null;
      creator_first_name = cr?.first_name ?? null;
      creator_last_name = cr?.last_name ?? null;
      creator_avatar_url = cr?.avatar_url ?? null;
      if (viewerUserId) {
        const viewerRow = await resolveStudentRowForGroupMembership(supabase, viewerUserId);
        if (viewerRow?.id) {
          viewer_is_admin = String(effectiveCreatorPk) === String(viewerRow.id);
        }
        if (!viewer_is_admin && creator_uid) {
          viewer_is_admin = String(creator_uid) === String(viewerUserId);
        }
      }
    }

    const { invite_code: _omitInvite, ...safe } = group;
    return {
      ...omitInviteCodeFromGroupRow(safe),
      member_count: memberCount,
      creator_uid,
      creator_first_name,
      creator_last_name,
      creator_avatar_url,
      viewer_is_admin
    };
  },

  /** Créer un groupe privé : visible uniquement par les membres, invitations par l’admin uniquement. */
  async createPrivateClosedGroup(studentId, payload) {
    return createStudentGroupLikeCommunity(this, studentId, payload, 'closed');
  },

  /** Admin : ajouter un membre par e-mail ou uid Firebase (compte existant requis). */
  async addClosedGroupMember(adminUserId, groupId, { email, studentUid } = {}) {
    await this.assertClosedGroupAdmin(adminUserId, groupId);

    const emailTrim = email != null ? String(email).trim().toLowerCase() : '';
    const uidTrim = studentUid != null ? String(studentUid).trim() : '';

    let target = null;
    if (emailTrim) {
      const { data, error } = await supabase
        .from('students')
        .select('id, uid, email, first_name, last_name')
        .ilike('email', emailTrim)
        .maybeSingle();
      if (error) throw error;
      target = data;
    } else if (uidTrim) {
      target = await resolveStudentRowForGroupMembership(supabase, uidTrim);
      if (target && !target.email) {
        const { data: full } = await supabase
          .from('students')
          .select('id, uid, email, first_name, last_name')
          .eq('id', target.id)
          .maybeSingle();
        target = full || target;
      }
    } else {
      throw new Error('Indiquez un e-mail ou un identifiant utilisateur.');
    }

    if (!target?.id) {
      throw new Error('Aucun compte Brainet trouvé : la personne doit d’abord créer un compte.');
    }

    const admin = await resolveStudentRowForGroupMembership(supabase, adminUserId);
    if (String(target.id) === String(admin?.id)) {
      throw new Error('Ce membre est déjà dans le groupe (vous).');
    }

    const { error: insErr } = await supabase.from('student_groups').insert({
      group_id: groupId,
      student_id: target.id,
      status: 'active'
    });

    if (insErr) {
      if (insErr.code === '23505') {
        return { success: true, alreadyMember: true, student: target };
      }
      throw insErr;
    }

    return { success: true, student: target };
  },

  /**
   * Admin : ajouter plusieurs membres d’un coup (comptes existants, uid Firebase).
   * Retourne les ajouts, les déjà-membres et les erreurs par uid.
   */
  async addClosedGroupMembersBatch(adminUserId, groupId, studentUids = []) {
    const raw = Array.isArray(studentUids) ? studentUids : [];
    const uids = [...new Set(raw.map((u) => String(u).trim()).filter(Boolean))];
    if (uids.length === 0) {
      throw new Error('Sélectionnez au moins une personne.');
    }

    const added = [];
    const alreadyMember = [];
    const errors = [];

    for (const uid of uids) {
      try {
        const r = await this.addClosedGroupMember(adminUserId, groupId, { studentUid: uid });
        if (r.alreadyMember) alreadyMember.push({ uid, student: r.student });
        else added.push(r.student);
      } catch (e) {
        errors.push({ uid, message: e.message || 'Erreur' });
      }
    }

    return { added, alreadyMember, errors };
  },

  /** Membres du groupe (réservé aux membres du groupe). */
  async listGroupMembers(requesterUserId, groupId) {
    const isMem = await this.isUserMemberOfGroup(requesterUserId, groupId);
    if (!isMem) {
      throw new Error('Seuls les membres peuvent voir la liste.');
    }

    const { data: rows, error } = await supabase
      .from('student_groups')
      .select('student_id, joined_at, status')
      .eq('group_id', groupId)
      .eq('status', 'active');

    if (error) throw error;

    const ids = [...new Set((rows || []).map((r) => r.student_id).filter(Boolean))];
    if (ids.length === 0) return [];

    const { data: studs, error: se } = await supabase
      .from('students')
      .select('id, uid, first_name, last_name, email, avatar_url')
      .in('id', ids);

    if (se) throw se;

    const { data: grp } = await supabase
      .from('organization_groups')
      .select('created_by')
      .eq('id', groupId)
      .maybeSingle();

    const effectiveCreatorPk = await getEffectiveClosedGroupCreatorStudentPk(supabase, groupId, grp?.created_by);

    return (studs || []).map((s) => ({
      id: s.uid,
      student_pk: s.id,
      first_name: s.first_name,
      last_name: s.last_name,
      email: s.email,
      avatar_url: s.avatar_url,
      is_admin: !!(effectiveCreatorPk && String(effectiveCreatorPk) === String(s.id))
    }));
  },

  /** Admin : retirer un membre (pas soi-même comme seul admin — le créateur peut retirer les autres). */
  async removeClosedGroupMember(adminUserId, groupId, targetStudentUidOrPk) {
    await this.assertClosedGroupAdmin(adminUserId, groupId);

    const target = await resolveStudentRowForGroupMembership(supabase, targetStudentUidOrPk);
    if (!target?.id) throw new Error('Membre introuvable.');

    const { data: grp } = await supabase
      .from('organization_groups')
      .select('created_by')
      .eq('id', groupId)
      .single();

    const effectiveCreatorPk = await getEffectiveClosedGroupCreatorStudentPk(supabase, groupId, grp?.created_by);
    if (effectiveCreatorPk && String(effectiveCreatorPk) === String(target.id)) {
      throw new Error('Impossible de retirer l’administrateur du groupe.');
    }

    const { error } = await supabase
      .from('student_groups')
      .delete()
      .eq('group_id', groupId)
      .eq('student_id', target.id);

    if (error) throw error;
    return { success: true };
  },

  // Inscrire un É©tudiant É  un cours
  async enrollStudent(studentId, courseId, startDate) {
    const { data, error } = await supabase
      .from('enrollments')
      .insert({
        student_id: studentId,
        course_id: courseId,
        start_date: startDate || new Date().toISOString().split('T')[0],
        current_day: 1,
        status: 'active'
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer les inscriptions d'un É©tudiant (avec mise à jour auto du jour actuel)
  async getEnrollments(studentId) {
    const { data: enrollments, error } = await supabase
      .from('enrollments')
      .select(`
        *,
        courses (*)
      `)
      .eq('student_id', studentId)
      .neq('status', 'cancelled');

    if (error) throw error;

    // Mise à jour automatique du current_day basÉ© sur la date
    const updatedEnrollments = await Promise.all(enrollments.map(async (enrollment) => {
      const enrollmentDate = new Date(enrollment.created_at || enrollment.start_date);
      enrollmentDate.setHours(0, 0, 0, 0);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const diffTime = Math.abs(today - enrollmentDate);
      const daysSinceEnrollment = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
      const actualCurrentDay = Math.min(daysSinceEnrollment, 30);



      if (actualCurrentDay !== enrollment.current_day) {
        const { data: updated } = await supabase
          .from('enrollments')
          .update({ current_day: actualCurrentDay })
          .eq('id', enrollment.id)
          .select('*, courses(*)')
          .single();
        return updated || enrollment;
      }
      return enrollment;
    }));

    return updatedEnrollments;
  },

  // RÉ©cupÉ©rer une inscription spÉ©cifique par son ID
  async getEnrollmentById(enrollmentId) {
    const { data, error } = await supabase
      .from('enrollments')
      .select('*, courses(*)')
      .eq('id', enrollmentId)
      .neq('status', 'cancelled')
      .single();

    if (error) throw error;
    return data;
  },

  // Mettre É  jour automatiquement le current_day basÉ© sur la date d'inscription
  async updateEnrollmentProgress(enrollmentId) {
    // RÉ©cupÉ©rer l'inscription
    const { data: enrollment, error: fetchError } = await supabase
      .from('enrollments')
      .select('created_at, start_date, current_day')
      .eq('id', enrollmentId)
      .single();

    if (fetchError) throw fetchError;

    // Calculer le jour actuel basé sur la date d'inscription (jours calendaires)
    const enrollmentDate = new Date(enrollment.created_at || enrollment.start_date);
    enrollmentDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const diffTime = Math.abs(today - enrollmentDate);
    const daysSinceEnrollment = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
    const actualCurrentDay = Math.min(daysSinceEnrollment, 30); // Max 30 jours

    // Mettre É  jour seulement si le jour a changÉ©
    if (actualCurrentDay !== enrollment.current_day) {
      const { data, error: updateError } = await supabase
        .from('enrollments')
        .update({ current_day: actualCurrentDay })
        .eq('id', enrollmentId)
        .select()
        .single();

      if (updateError) throw updateError;

      // Update AI Predictions based on new progress
      try {
        await supabase.rpc('update_enrollment_predictions', { eid: enrollmentId });
      } catch (e) {
        console.warn("Prediction update failed:", e.message);
      }

      return { updated: true, current_day: actualCurrentDay, data };
    }

    return { updated: false, current_day: enrollment.current_day };
  },

  // --- GESTION DES GROUPES & NOTIFICATIONS ---

  // RÉ©cupÉ©rer les notifications d'un É©tudiant
  async getNotifications(studentId) {
    try {
      const { data: notifications, error } = await supabase
        .from('student_notifications')
        .select('*')
        .eq('student_id', studentId)
        .order('created_at', { ascending: false });

      if (error) {
        if (error.code === 'PGRST204') return [];
        throw error;
      }

      if (!notifications || notifications.length === 0) return [];

      const orgIds = [...new Set(notifications.map(n => n.organization_id).filter(Boolean))];
      const groupIds = [...new Set(notifications.map(n => n.group_id).filter(Boolean))];
      // Récupérer les avatars des expéditeurs
      const senderIds = [...new Set(notifications.map(n => n.sender_id).filter(Boolean))];

      let orgs = [], groups = [], senders = [];

      if (orgIds.length > 0) {
        const { data } = await supabase.from('organizations').select('id, name, avatar_url').in('id', orgIds);
        if (data) orgs = data;
      }

      if (groupIds.length > 0) {
        const { data } = await supabase.from('organization_groups').select('id, name').in('id', groupIds);
        if (data) groups = data;
      }

      // Enrichir avec les avatars des expéditeurs (étudiants)
      if (senderIds.length > 0) {
        const { data: byUid } = await supabase
          .from('students')
          .select('uid, id, first_name, last_name, avatar_url')
          .in('uid', senderIds);
        if (byUid) senders.push(...byUid);

        // Aussi chercher par id pour les anciens enregistrements
        const missingIds = senderIds.filter(sid => !senders.find(s => s.uid === sid));
        if (missingIds.length > 0) {
          const { data: byId } = await supabase
            .from('students')
            .select('uid, id, first_name, last_name, avatar_url')
            .in('id', missingIds);
          if (byId) senders.push(...byId);
        }
      }

      return notifications.map(n => {
        const sender = senders.find(s => s.uid === n.sender_id || s.id === n.sender_id);
        return {
          ...n,
          organization: orgs.find(o => String(o.id) === String(n.organization_id)) || null,
          group: groups.find(g => String(g.id) === String(n.group_id)) || null,
          sender_name: sender ? `${sender.first_name || ''} ${sender.last_name || ''}`.trim() : (n.sender_name || null),
          sender_avatar: sender?.avatar_url || null
        };
      });
    } catch (e) {
      console.warn("Notifications table could not be fetched (maybe missing):", e.message);
      return [];
    }
  },

  // Marquer une notification comme lue
  async markNotificationRead(studentId, notificationId) {
    try {
      if (!studentId || !notificationId) return true;
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(studentId);
      let targetId = studentId;

      if (!isUuid) {
        const { data: student } = await supabase
          .from('students')
          .select('id')
          .eq('uid', studentId)
          .maybeSingle();
        
        if (student?.id) {
          targetId = student.id;
        } else {
          return true;
        }
      }

      await supabase
        .from('student_notifications')
        .update({ read: true })
        .eq('id', notificationId)
        .eq('student_id', targetId);

      return true;
    } catch (e) {
      console.error('[Notifications] markRead Error:', e.message);
      return true;
    }
  },

  async markAllNotificationsRead(studentId) {
    try {
      if (!studentId) return true;
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(studentId);
      let targetId = studentId;

      if (!isUuid) {
        const { data: student } = await supabase
          .from('students')
          .select('id')
          .eq('uid', studentId)
          .maybeSingle();
        
        if (student?.id) {
          targetId = student.id;
        } else {
          return true; 
        }
      }

      await supabase
        .from('student_notifications')
        .update({ read: true })
        .eq('student_id', targetId)
        .eq('read', false);

      return true;
    } catch (e) {
      console.error('[Notifications] markAllRead Error:', e.message);
      return true; 
    }
  },

  async deleteNotification(studentId, notificationId) {
    const { error } = await supabase
      .from('student_notifications')
      .delete()
      .eq('id', notificationId)
      .eq('student_id', studentId);

    if (error) throw error;
    return true;
  },

  async deleteAllNotifications(studentId) {
    try {
      if (!studentId) return true;
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(studentId);
      let targetId = studentId;

      if (!isUuid) {
        const { data: student } = await supabase
          .from('students')
          .select('id')
          .eq('uid', studentId)
          .maybeSingle();
        
        if (student?.id) {
          targetId = student.id;
        } else {
          return true;
        }
      }

      await supabase
        .from('student_notifications')
        .delete()
        .eq('student_id', targetId);

      return true;
    } catch (e) {
      console.error('[Notifications] deleteAll Error:', e.message);
      return true;
    }
  },

  // Rejoindre une organisation via code d'accès
  async joinOrganizationByCode(studentId, accessCode) {
    if (!accessCode) throw new Error("Code requis");

    // 1. Trouver l'organisation
    const { data: org } = await supabase
      .from('organizations')
      .select('id, name, default_group_id') // Assuming default_group_id exists or we pick one
      .eq('access_code', accessCode)
      .single();

    if (!org) {
      throw new Error("Code d'accès invalide. Aucune organisation trouvée.");
    }

    // 2. Mettre à jour l'étudiant
    const { error: updateError } = await supabase
      .from('students')
      .update({ organization_id: org.id })
      .eq('id', studentId);

    if (updateError) throw updateError;

    // 3. Ajouter au groupe par défaut si existe, ou au premier groupe trouvé
    let groupIdToJoin = org.default_group_id;
    if (!groupIdToJoin) {
      const { data: groups } = await supabase
        .from('organization_groups')
        .select('id')
        .eq('organization_id', org.id)
        .limit(1);

      if (groups && groups.length > 0) groupIdToJoin = groups[0].id;
    }

    if (groupIdToJoin) {
      try {
        await this.joinGroup(studentId, groupIdToJoin, accessCode);
      } catch (e) {
        // Ignorer si déjà membre
        console.log("Auto-join group skipped or failed:", e.message);
      }
    }

    return { success: true, organization: org };
  },

  // Rejoindre un groupe (public, ou groupe interne d’organisation : même org)
  async joinGroup(studentId, groupId, accessCode) {
    try {
      // 1. Étudiant : uid Firebase (route API) ou id PK — insérer student_groups.student_id = PK
      let student;
      try {
        student = await resolveStudentRowForGroupMembership(supabase, studentId);
      } catch (studentError) {
        console.error('Error fetching student:', studentError);
        throw new Error('Erreur lors de la récupération du profil utilisateur.');
      }

      let userType = 'student';
      let userOrgId = student?.organization_id;
      /** Clé à écrire dans student_groups.student_id (toujours students.id) */
      let membershipStudentPk = student?.id;

      if (!student) {
        // 1b. Essayer comme organisation
        const { data: org, error: orgError } = await supabase
          .from('organizations')
          .select('id')
          .eq('id', studentId)
          .maybeSingle();

        if (orgError) {
          console.error('Error fetching organization:', orgError);
          throw new Error('Erreur lors de la vérification du compte.');
        }

        if (org) {
          userType = 'organization';
          userOrgId = org.id;
          membershipStudentPk = null;
        } else {
          throw new Error("Votre compte est introuvable. Veuillez vous reconnecter.");
        }
      }

      // 2. Récupérer le groupe (sans embed organizations(*) : PostgREST exige une FK explicite
      //    organization_groups.organization_id → organizations.id, souvent absente après migrations.)
      const { data: group, error: groupError } = await supabase
        .from('organization_groups')
        .select('*')
        .eq('id', groupId)
        .maybeSingle();

      if (groupError) {
        console.error('Error fetching group:', groupError);
        throw new Error('Erreur lors de la récupération de la communauté.');
      }

      if (!group) {
        throw new Error("Cette communauté est introuvable ou a été supprimée.");
      }

      // Groupe privé « closed » : adhésion uniquement par l’administrateur (pas de rejoindre seul)
      if (group.type === 'closed') {
        throw new Error(
          'Ce groupe privé est sur invitation : seul l’administrateur peut ajouter des membres.'
        );
      }

      // 3. Groupe interne (non listé en découverte publique) : membres de la même organisation uniquement
      if (group.type === 'private') {
        const groupOrgId = group.organization_id;
        const hasOrg = groupOrgId != null && groupOrgId !== '';
        if (!hasOrg) {
          throw new Error("Cette communauté n'est pas joignable.");
        }
        const sameOrg = String(userOrgId || '') === String(groupOrgId);
        const orgAccountJoinsOwnGroup =
          userType === 'organization' && String(studentId) === String(groupOrgId);
        if (!sameOrg && !orgAccountJoinsOwnGroup) {
          throw new Error('Ce cercle est réservé à votre organisation.');
        }
      }

      // 4. InsÉ©rer dans student_groups (Polymorphique)
      const insertData = {
        group_id: groupId,
        status: 'active'
      };

      if (userType === 'student') {
        insertData.student_id = membershipStudentPk;
      } else {
        insertData.organization_id = studentId;
      }

      const { data, error } = await supabase
        .from('student_groups')
        .insert(insertData)
        .select()
        .single();

      if (error && error.code === '23505') {
        // Déjà membre
        return { success: true, message: 'Already joined', ...insertData };
      }

      if (error) {
        console.error('Error inserting into student_groups:', error);
        throw new Error('Erreur lors de l\'inscription à la communauté.');
      }

      return data;
    } catch (error) {
      console.error('joinGroup error:', error);
      throw error;
    }
  },

  // CrÉ©er une communautÉ© publique
  async createCommunity(studentId, groupData) {
    try {
      return await createStudentGroupLikeCommunity(this, studentId, groupData);
    } catch (e) {
      console.error('Critical createCommunity error:', e);
      throw e;
    }
  },

  // Lister les communautés publiques disponibles sur Brainet avec stats
  async getPublicGroups() {
    try {
      // member_count est maintenu par trigger — lecture directe, pas de JOIN
      const { data, error } = await supabase
        .from('organization_groups')
        .select('*')
        .eq('type', 'public')
        .order('created_at', { ascending: false });

      if (error) throw error;

      return (data || []).filter(g => g && g.id && g.name);
    } catch (e) {
      console.error("Get public groups failed:", e.message);
      return [];
    }
  },

  // Récupérer les communautés "Trending" (Viroles)
  async getTrendingGroups(limit = 3) {
    try {
      // Essayer via pool SQL d'abord (plus fiable)
      const pool = getPgPool();
      if (pool) {
        try {
          const { rows } = await pool.query(`
            SELECT og.*
            FROM organization_groups og
            LEFT JOIN (
              SELECT group_id, COUNT(*) AS activity_count
              FROM social_posts
              WHERE created_at > now() - interval '7 days'
              GROUP BY group_id
            ) activity ON activity.group_id = og.id
            WHERE og.type = 'public'
            ORDER BY (
              (COALESCE(activity.activity_count, 0) * 10) /
              POWER(EXTRACT(EPOCH FROM (now() - og.created_at))/3600 + 2, 1.2)
            ) DESC
            LIMIT $1
          `, [limit]);
          return rows;
        } catch (pgErr) {
          console.warn('[getTrendingGroups] pool error, fallback Supabase:', pgErr.message);
        }
      }

      // Fallback : RPC Supabase (member_count déjà dans la colonne)
      const { data, error } = await supabase.rpc('get_trending_groups', { limit_val: limit });
      if (error) throw error;
      return data || [];
    } catch (e) {
      console.error("Trending groups failed:", e);
      return [];
    }
  },

  // Quitter un groupe
  async leaveGroup(studentId, groupId) {
    let asStudent;
    try {
      asStudent = await resolveStudentRowForGroupMembership(supabase, studentId);
    } catch {
      asStudent = null;
    }

    let query = supabase.from('student_groups').delete().eq('group_id', groupId);
    query = asStudent
      ? query.eq('student_id', asStudent.id)
      : query.eq('organization_id', studentId);

    const { error } = await query;
    if (error) throw error;
    return true;
  },

  // Lister les groupes d'un utilisateur (Étudiant ou Organisation)
  // Inclut les groupes rejoints ET les groupes créés/possédés.
  // Important: on évite les clauses OR mélangeant UUID/non-UUID qui cassent silencieusement la persistance.
  async getStudentGroups(userId) {
    const uidOrId = String(userId ?? '').trim();
    const userIdUuid = normalizeUuid(uidOrId);

    let viewerPk = null;
    try {
      const row = await resolveStudentRowForGroupMembership(supabase, uidOrId);
      viewerPk = row?.id ?? null;
    } catch {
      viewerPk = null;
    }

    // `student_groups.student_id` est souvent en UUID en prod.
    // On évite d'injecter un Firebase UID non-UUID dans `IN (...)` pour ne pas casser la requête.
    const studentPkKeys = [...new Set([
      normalizeUuid(uidOrId),
      normalizeUuid(viewerPk)
    ].filter(Boolean).map((v) => String(v)))];

    // 1) Groupes rejoints via student_id (uid legacy + pk actuel)
    let joinedLinks = [];
    try {
      if (studentPkKeys.length > 0) {
        const { data, error } = await supabase
          .from('student_groups')
          .select('joined_at, status, group_id')
          .in('student_id', studentPkKeys);

        if (error) {
          console.error('Error fetching joined groups by student_id:', error);
        } else {
          joinedLinks = data || [];
        }
      }

      // Fallback legacy: certaines anciennes lignes peuvent stocker `student_id` = uid Firebase (texte).
      // Si la colonne est UUID, PostgREST peut renvoyer 22P02 : on ignore proprement ce fallback.
      if (uidOrId && !normalizeUuid(uidOrId)) {
        const { data, error } = await supabase
          .from('student_groups')
          .select('joined_at, status, group_id')
          .eq('student_id', uidOrId);

        if (error) {
          const msg = String(error.message || '');
          const invalidUuid = error.code === '22P02' || /invalid input syntax for type uuid/i.test(msg);
          if (!invalidUuid) {
            console.error('Error fetching joined groups by legacy uid student_id:', error);
          }
        } else if (data?.length) {
          const seen = new Set(joinedLinks.map((j) => `${j.group_id || ''}:${j.joined_at || ''}:${j.status || ''}`));
          data.forEach((row) => {
            const key = `${row.group_id || ''}:${row.joined_at || ''}:${row.status || ''}`;
            if (!seen.has(key)) {
              joinedLinks.push(row);
              seen.add(key);
            }
          });
        }
      }

      // 1b) Groupes rejoints via organization_id uniquement si userId est un UUID valide
      if (userIdUuid) {
        const { data, error } = await supabase
          .from('student_groups')
          .select('joined_at, status, group_id')
          .eq('organization_id', userIdUuid);

        if (error) {
          console.error('Error fetching joined groups by organization_id:', error);
        } else if (data?.length) {
          const seen = new Set(joinedLinks.map((j) => `${j.group_id || ''}:${j.joined_at || ''}:${j.status || ''}`));
          data.forEach((row) => {
            const key = `${row.group_id || ''}:${row.joined_at || ''}:${row.status || ''}`;
            if (!seen.has(key)) {
              joinedLinks.push(row);
              seen.add(key);
            }
          });
        }
      }
    } catch (e) {
      console.error('Critical error fetching joined groups:', e);
    }

    // 2) Hydrater les groupes rejoints depuis organization_groups (sans dépendre d'un embed FK PostgREST)
    let joined = [];
    try {
      const groupIds = [...new Set((joinedLinks || []).map((r) => r.group_id).filter(Boolean).map((v) => String(v)))];
      let groupsById = new Map();

      if (groupIds.length > 0) {
        const { data: grpRows, error: grpErr } = await supabase
          .from('organization_groups')
          .select('*')
          .in('id', groupIds);
        if (grpErr) {
          console.error('Error hydrating organization_groups for joined links:', grpErr);
        } else {
          groupsById = new Map((grpRows || []).map((g) => [String(g.id), g]));
        }
      }

      joined = (joinedLinks || [])
        .map((link) => ({
          joined_at: link.joined_at,
          status: link.status,
          group: groupsById.get(String(link.group_id)) || null
        }))
        .filter((row) => row.group && row.group.id);
    } catch (e) {
      console.error('Critical error hydrating joined groups:', e);
      joined = [];
    }

    // 3) Groupes créés/possédés: requêtes séparées pour éviter les erreurs de cast UUID
    const createdMap = new Map();
    const collectCreated = async (column, value) => {
      if (!value) return;
      const { data, error } = await supabase
        .from('organization_groups')
        .select('*')
        .eq(column, value);
      if (error) {
        console.error(`Error fetching created groups by ${column}:`, error);
        return;
      }
      (data || []).forEach((g) => {
        if (g?.id) createdMap.set(String(g.id), g);
      });
    };

    await collectCreated('created_by', uidOrId);
    if (viewerPk) await collectCreated('created_by', String(viewerPk));
    await collectCreated('creator_id', uidOrId);
    if (userIdUuid) await collectCreated('organization_id', userIdUuid);

    // 4) Fusionner les résultats sans doublons
    const safeJoined = joined || [];
    const joinedIds = new Set(safeJoined.map((j) => String(j.group?.id)).filter(Boolean));
    const allGroups = [...safeJoined];

    for (const g of createdMap.values()) {
      if (!joinedIds.has(String(g.id))) {
        allGroups.push({
          joined_at: g.created_at,
          status: 'active',
          group: g
        });
      }
    }

    // Enrich groups with member count
    const groupIds = allGroups.map(e => e.group?.id || e.id).filter(Boolean);

    // member_count est maintenu par trigger — lecture directe depuis la colonne
    const enriched = allGroups.map((entry) => {
      const g = entry.group || entry;
      return {
        ...entry,
        group: {
          ...g,
          member_count: g.member_count ?? 0
        }
      };
    });

    return enriched;
  },

  // Recherche globale (Cours + Communautés + Étudiants + Posts)
  async globalSearch(studentId, query) {
    if (!query || query.length < 2) {
      return { courses: [], groups: [], students: [], posts: [] };
    }

    const safePattern = `%${String(query).replace(/%/g, '')}%`;

    // 1. Recherche dans les cours
    const { data: courses } = await supabase
      .from('courses')
      .select('*')
      .or(`title.ilike.${safePattern},description.ilike.${safePattern}`)
      .limit(5);

    // 2. Étudiant connecté : uid Firebase ou id PK
    let orgStudent = null;
    const uidRes = await supabase
      .from('students')
      .select('organization_id, id, uid')
      .eq('uid', studentId)
      .maybeSingle();
    if (uidRes.data) orgStudent = uidRes.data;
    else {
      const idRes = await supabase
        .from('students')
        .select('organization_id, id, uid')
        .eq('id', studentId)
        .maybeSingle();
      if (idRes.data) orgStudent = idRes.data;
    }

    // 3. Recherche dans les groupes (Publics OU Privés de l'organisation de l'étudiant)
    let groupsQuery = supabase
      .from('organization_groups')
      .select('*')
      .or(`name.ilike.${safePattern},description.ilike.${safePattern}`);

    if (orgStudent?.organization_id) {
      groupsQuery = groupsQuery.or(`type.eq.public,organization_id.eq.${orgStudent.organization_id}`);
    } else {
      groupsQuery = groupsQuery.eq('type', 'public');
    }

    groupsQuery = groupsQuery.neq('type', 'closed');

    const { data: groups } = await groupsQuery.limit(8);

    // member_count lu directement depuis la colonne (maintenue par trigger)
    const enrichedGroups = (groups || []).map(g => ({ ...g, member_count: g.member_count ?? 0 }));

    // 4. Recherche dans les étudiants (Membres de la plateforme)
    const { data: students, error: studentsError } = await supabase
      .from('students')
      .select('id, uid, first_name, last_name, email, avatar_url, headline')
      .or(`first_name.ilike.${safePattern},last_name.ilike.${safePattern},email.ilike.${safePattern}`)
      .limit(12);

    console.log('Search query:', query);
    console.log('Students found:', students?.length || 0);
    if (studentsError) console.error('Students search error:', studentsError);

    // Enrichir et filtrer les étudiants
    let enrichedStudents = (students || []).map(s => ({
      ...s,
      name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Étudiant',
      fullName: `${s.first_name || ''} ${s.last_name || ''}`.trim().toLowerCase()
    }));

    // Filtrer aussi par nom complet si la recherche contient un espace
    if (query.includes(' ')) {
      const queryLower = query.toLowerCase();
      enrichedStudents = enrichedStudents.filter(s => 
        s.fullName.includes(queryLower)
      );
    }

    enrichedStudents = enrichedStudents.slice(0, 8);

    // 5. Posts (contenu)
    let posts = [];
    try {
      const { data: postRows, error: postErr } = await supabase
        .from('social_posts')
        .select('id, content, author_id, author_type, created_at, media_type, group_id')
        .is('deleted_at', null)
        .ilike('content', safePattern)
        .order('created_at', { ascending: false })
        .limit(10);

      if (!postErr && postRows?.length) {
        const uids = [...new Set(postRows.map((p) => p.author_id).filter(Boolean))];
        let authorMap = {};
        if (uids.length) {
          const { data: studs } = await supabase
            .from('students')
            .select('uid, first_name, last_name, avatar_url')
            .in('uid', uids);
          (studs || []).forEach((s) => {
            authorMap[s.uid] = {
              name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Membre',
              avatar_url: s.avatar_url
            };
          });
        }
        posts = postRows.map((p) => {
          const raw = p.content || '';
          const snippet = raw.length > 200 ? `${raw.slice(0, 200)}…` : raw;
          return {
            id: p.id,
            content: raw,
            snippet,
            author_id: p.author_id,
            author_type: p.author_type,
            created_at: p.created_at,
            media_type: p.media_type,
            group_id: p.group_id,
            author: authorMap[p.author_id] || { name: 'Membre', avatar_url: null }
          };
        });
      }
    } catch (e) {
      console.warn('globalSearch posts:', e.message);
    }

    return {
      courses: courses || [],
      groups: enrichedGroups,
      students: enrichedStudents,
      posts
    };
  },

  // Mettre à jour les paramètres (settings) — fusion ; résolution par uid Firebase puis par id PK
  async updateSettings(studentId, incoming) {
    if (!incoming || typeof incoming !== 'object') {
      throw new Error('Paramètres invalides');
    }

    const pool = getPgPool();
    if (pool) {
      const result = await pool.query(
        `UPDATE public.students
         SET settings = COALESCE(settings, '{}'::jsonb) || $2::jsonb
         WHERE id::text = $1
         RETURNING *`,
        [studentId, JSON.stringify(incoming)]
      );
      if (!result.rows[0]) throw new Error('Étudiant introuvable');
      return result.rows[0];
    }

    const fetchSettingsRow = async () => {
      const byUid = await supabase
        .from('students')
        .select('settings')
        .eq('uid', studentId)
        .limit(1);
      if (byUid.error) return { error: byUid.error };
      if (byUid.data?.[0]) return { row: byUid.data[0] };
      const byId = await supabase
        .from('students')
        .select('settings')
        .eq('id', studentId)
        .limit(1);
      if (byId.error) return { error: byId.error };
      if (byId.data?.[0]) return { row: byId.data[0] };
      return { row: null };
    };

    const { row, error: fetchError } = await fetchSettingsRow();
    if (fetchError) throw fetchError;
    if (!row) throw new Error('Étudiant introuvable');

    const prev = row.settings && typeof row.settings === 'object' ? row.settings : {};
    const merged = {
      ...prev,
      ...incoming,
      notifications: {
        ...(prev.notifications || {}),
        ...(incoming.notifications || {})
      }
    };

    /* Pas de .maybeSingle() ici : sur 0 ligne mise à jour PostgREST peut renvoyer une erreur
     * et empêcher le second essai (uid vs id). On utilise .select() et la première ligne. */
    const tryUpdate = async (column) => {
      const { data, error } = await supabase
        .from('students')
        .update({ settings: merged })
        .eq(column, studentId)
        .select();
      if (error) return { row: null, error };
      return { row: data?.[0] ?? null, error: null };
    };

    let updated = await tryUpdate('uid');
    if (updated.error) throw updated.error;
    if (updated.row) return updated.row;

    updated = await tryUpdate('id');
    if (updated.error) throw updated.error;
    if (updated.row) return updated.row;

    throw new Error('Mise à jour des paramètres impossible (aucune ligne correspondante)');
  }
};

