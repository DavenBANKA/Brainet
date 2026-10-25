import { admin, initFirebaseAdmin } from '../platform/firebaseAdmin.js';
import { supabase } from '../config/supabase.js';
import { findStudent } from '../platform/memberIdentity.js';
import { assertMemberSession } from '../platform/memberSessions.js';
import { notificationRecipient } from '../platform/notificationPreferences.js';

const invalidRequest = message => Object.assign(new Error(message), { status: 400 });
export function validatePushToken(token) {
  if (typeof token !== 'string' || !token.trim() || token.length > 4096) throw invalidRequest('Jeton de notification invalide.');
  return token.trim();
}

export async function saveDeviceToken({ studentUid, sessionId, fcmToken, platform = 'web' }, db = supabase) {
  const token = validatePushToken(fcmToken);
  if (!['web', 'android', 'ios'].includes(platform)) throw invalidRequest('Plateforme invalide.');
  const member = await findStudent(db, String(studentUid), 'id,status');
  if (!member || ['banned', 'suspended'].includes(member.status)) throw Object.assign(new Error('Compte indisponible.'), { status: 403 });
  try { await assertMemberSession({ sid: sessionId, userId: member.id }, db); }
  catch { throw Object.assign(new Error('Reconnectez-vous pour activer les notifications.'), { status: 401 }); }
  const { error } = await db.from('push_device_tokens').upsert({
    student_uid: String(member.id), session_id: sessionId, fcm_token: token, platform,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'fcm_token' });
  if (error) throw error;
  return { ok: true };
}

export async function removeDeviceToken(fcmToken, studentUid, sessionId, db = supabase) {
  const token = validatePushToken(fcmToken);
  const member = await findStudent(db, String(studentUid), 'id');
  if (!member || !sessionId) return;
  // A late logout from another account/session must not erase its replacement.
  const { error } = await db.from('push_device_tokens').delete()
    .eq('fcm_token', token).eq('student_uid', String(member.id)).eq('session_id', sessionId);
  if (error) throw error;
}

/** Registered devices must still belong to an active session of this recipient. */
export async function notifyStudentPush({ recipientId, title, body, data = {} }, { db = supabase, messaging } = {}) {
  const member = await notificationRecipient(recipientId, data.type, db);
  if (!member || (!messaging && !initFirebaseAdmin())) return;
  const { data: rows, error } = await db.from('push_device_tokens')
    .select('fcm_token,session_id,member_sessions!inner(member_id,revoked_at,expires_at)')
    .eq('student_uid', String(member.id));
  if (error) throw error;
  const tokens = [...new Set((rows || []).filter(row => row.session_id &&
    String(row.member_sessions?.member_id) === String(member.id) &&
    !row.member_sessions?.revoked_at && Date.parse(row.member_sessions?.expires_at) > Date.now())
    .map(row => row.fcm_token).filter(Boolean))];
  const dataStrings = Object.fromEntries(Object.entries({ ...data, type: data.type || 'alert', recipient_id: member.id })
    .map(([key, value]) => [key, value == null ? '' : String(value)]));
  const sender = messaging || admin.messaging();
  const base = process.env.PUBLIC_SITE_URL || process.env.PUBLIC_APP_URL || process.env.REACT_APP_PUBLIC_URL;
  for (let offset = 0; offset < tokens.length; offset += 500) {
    const batch = tokens.slice(offset, offset + 500);
    const result = await sender.sendEachForMulticast({
      tokens: batch, notification: { title: title || 'Brainet', body: body || '' }, data: dataStrings,
      ...(base ? { webpush: { fcmOptions: { link: `${base.replace(/\/$/, '')}/notifications` } } } : {}),
    });
    const invalid = result.responses.flatMap((response, index) =>
      !response.success && ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'].includes(response.error?.code) ? [batch[index]] : []);
    if (invalid.length) {
      const removal = await db.from('push_device_tokens').delete().in('fcm_token', invalid).eq('student_uid', String(member.id));
      if (removal.error) throw removal.error;
    }
  }
}
