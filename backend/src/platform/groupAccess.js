/** Media writes use the service-role database and must authorize ownership first. */
export async function assertGroupOwner(db, groupId, role, callerIds) {
  if (!groupId) throw Object.assign(new Error('Groupe requis'), { status: 400 });
  const { data, error } = await db.from('organization_groups')
    .select('created_by,organization_id').eq('id', groupId).maybeSingle();
  if (error) throw error;
  if (!data) throw Object.assign(new Error('Groupe introuvable'), { status: 404 });
  const owns = callerIds.has(String(data.created_by)) ||
    (role === 'organization' && callerIds.has(String(data.organization_id)));
  if (!owns) throw Object.assign(new Error('Seul le responsable peut modifier ce groupe.'), { status: 403 });
}
