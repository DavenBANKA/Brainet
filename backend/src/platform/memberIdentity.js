/** Resolve legacy Firebase UIDs and database IDs without sending a UID to a UUID filter. */
export async function findStudent(db, id, fields = '*') {
  if (!id || typeof id !== 'string' || id.length > 128) return null;
  const byUid = await db.from('students').select(fields).eq('uid', id).maybeSingle();
  if (byUid.error) throw byUid.error;
  if (byUid.data) return byUid.data;
  const byId = await db.from('students').select(fields).eq('id', id).maybeSingle();
  if (byId.error?.code === '22P02') return null;
  if (byId.error) throw byId.error;
  return byId.data;
}

export function publicStudent(row) {
  return {
    id: row.id, uid: row.uid, first_name: row.first_name, last_name: row.last_name,
    name: `${row.first_name || ''} ${row.last_name || ''}`.trim(),
    avatar_url: row.avatar_url, cover_url: row.cover_url, bio: row.bio, location: row.location,
    username: row.settings?.username || null, pronouns: row.settings?.pronouns || '',
    links: row.settings?.links || [], private: row.settings?.privacy?.visibility === 'private',
  };
}
