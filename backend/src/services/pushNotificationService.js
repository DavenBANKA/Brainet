import { getMessaging } from 'firebase-admin/messaging';
import { hasServiceAccount } from '../platform/firebaseAdmin.js';
import { supabase } from '../config/supabase.js';
import { byStudentKey } from '../platform/identity.js';

let firebaseReady = false;

// Le push exige un compte de service (sans lui, l'app Firebase ne sert qu'à vérifier les connexions).
function initFirebaseAdmin() {
  firebaseReady = hasServiceAccount();
  return firebaseReady;
}

/**
 * Résout l’UID Firebase à partir d’un id interne ou uid déjà connu.
 */
export async function resolveStudentFirebaseUid(rawKey) {
  if (rawKey === undefined || rawKey === null) return null;
  const s = String(rawKey).trim();
  const { data } = await byStudentKey(supabase.from('students').select('uid'), s).maybeSingle();
  return data?.uid || null;
}

export async function saveDeviceToken({ studentUid, fcmToken, platform = 'web' }) {
  if (!studentUid || !fcmToken) {
    const err = new Error('studentUid et fcmToken requis');
    err.statusCode = 400;
    throw err;
  }
  const { error } = await supabase.from('push_device_tokens').upsert(
    {
      student_uid: studentUid,
      fcm_token: fcmToken,
      platform: platform || 'web',
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'fcm_token' }
  );
  if (error) throw error;
  return { ok: true };
}

export async function removeDeviceToken(fcmToken) {
  if (!fcmToken) return;
  await supabase.from('push_device_tokens').delete().eq('fcm_token', fcmToken);
}

async function deleteInvalidTokens(tokensToRemove) {
  if (!tokensToRemove?.length) return;
  await supabase.from('push_device_tokens').delete().in('fcm_token', tokensToRemove);
}

/**
 * Envoie une notification push à tous les appareils enregistrés pour un destinataire
 * (même clé que student_notifications.student_id : id ou uid en base).
 */
export async function notifyStudentPush({ recipientId, title, body, data = {} }) {
  if (!initFirebaseAdmin()) return;
  const uid = await resolveStudentFirebaseUid(recipientId);
  if (!uid) return;

  const { data: rows, error } = await supabase
    .from('push_device_tokens')
    .select('fcm_token')
    .eq('student_uid', uid);

  if (error) {
    console.warn('[push] lecture tokens:', error.message);
    return;
  }

  const tokens = (rows || []).map((r) => r.fcm_token).filter(Boolean);
  if (!tokens.length) return;

  // Destinataire (identifiant interne, pour l'app) et nombre de notifications non
  // lues : pastille chiffrée sur l'icône de l'app (Android : number, iOS : badge).
  let recipientInternal = String(recipientId);
  let nonLues = 0;
  try {
    const { data: st } = await supabase.from('students').select('id, uid').or(`id.eq.${uid},uid.eq.${uid}`).limit(1);
    if (st?.[0]?.id) recipientInternal = String(st[0].id);
    const cles = [...new Set([String(recipientId), String(uid), recipientInternal])];
    const { count } = await supabase.from('student_notifications').select('id', { count: 'exact', head: true }).in('student_id', cles).eq('read', false);
    nonLues = Math.min(Number(count) || 0, 999);
  } catch {
    /* pastille facultative */
  }
  const type = data.type || 'alert';
  const canal = ['direct_message', 'message', 'group_message', 'community_message'].includes(type) ? 'yann_messages' : type === 'call' ? 'yann_appels' : 'yann_activite';

  const dataStrings = {};
  // title/body/badge aussi dans data : l'app affiche elle-même les messages au premier
  // plan et la sonnerie plein écran des appels (message « data » seul sur Android).
  for (const [k, v] of Object.entries({ ...data, type, recipient_id: recipientInternal, title: title || 'Yann', body: body || '', badge: Math.max(1, nonLues) })) {
    if (v === undefined || v === null) dataStrings[k] = '';
    else dataStrings[k] = String(v);
  }

  const messaging = getMessaging();
  const link =
    process.env.PUBLIC_APP_URL || process.env.REACT_APP_PUBLIC_URL || 'https://yann.horyzonshq.tech';

  try {
    const appel = type === 'call';
    const res = await messaging.sendEachForMulticast({
      tokens,
      ...(appel ? {} : { notification: { title: title || 'Yann', body: body || '' } }),
      data: dataStrings,
      android: appel ? { priority: 'high', ttl: 45_000 } : {
        priority: 'high',
        ttl: type === 'call' ? 45_000 : 7 * 24 * 3600 * 1000,
        notification: {
          channelId: canal,
          icon: 'ic_stat_yann',
          color: '#000000',
          sound: 'default',
          notificationCount: Math.max(1, nonLues),
          ...(type === 'direct_message' && data.resource_id ? { tag: `conv-${data.resource_id}` } : {}),
        },
      },
      apns: { payload: { aps: { badge: Math.max(1, nonLues), sound: 'default', ...(appel ? { alert: { title: title || 'Yann', body: body || '' } } : {}) } } },
      webpush: {
        fcmOptions: {
          link: `${link.replace(/\/$/, '')}/dashboard/notifications`,
        },
      },
    });

    const invalid = [];
    res.responses.forEach((r, i) => {
      if (!r.success && r.error?.code === 'messaging/registration-token-not-registered') {
        invalid.push(tokens[i]);
      }
    });
    if (invalid.length) await deleteInvalidTokens(invalid);
  } catch (e) {
    console.warn('[push] sendEachForMulticast:', e.message);
  }
}
