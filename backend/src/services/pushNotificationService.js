import { getMessaging } from 'firebase-admin/messaging';
import { initFirebaseAdmin as initShared } from '../platform/firebaseAdmin.js';
import { supabase } from '../config/supabase.js';
import { byStudentKey } from '../platform/identity.js';

let firebaseReady = false;

// Le push exige un compte de service (sans lui, l'app Firebase ne sert qu'à vérifier les connexions).
function initFirebaseAdmin() {
  if (firebaseReady) return true;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw || !raw.trim()) return false;
  firebaseReady = initShared();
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

  const dataStrings = {};
  for (const [k, v] of Object.entries({ ...data, type: data.type || 'alert' })) {
    if (v === undefined || v === null) dataStrings[k] = '';
    else dataStrings[k] = String(v);
  }

  const messaging = getMessaging();
  const link =
    process.env.PUBLIC_APP_URL || process.env.REACT_APP_PUBLIC_URL || 'https://yann.horyzonshq.tech';

  try {
    const res = await messaging.sendEachForMulticast({
      tokens,
      notification: { title: title || 'Yann', body: body || '' },
      data: dataStrings,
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
