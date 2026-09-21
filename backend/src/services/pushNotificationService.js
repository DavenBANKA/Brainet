import admin from 'firebase-admin';
import { supabase } from '../config/supabase.js';

let firebaseReady = false;

function initFirebaseAdmin() {
  if (firebaseReady) return true;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw || !raw.trim()) {
    return false;
  }
  try {
    const cred = JSON.parse(raw);
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(cred),
      });
    }
    firebaseReady = true;
    return true;
  } catch (e) {
    console.warn('[push] FIREBASE_SERVICE_ACCOUNT_JSON invalide ou absent — push désactivé:', e.message);
    return false;
  }
}

/**
 * Résout l’UID Firebase à partir d’un id interne ou uid déjà connu.
 */
export async function resolveStudentFirebaseUid(rawKey) {
  if (rawKey === undefined || rawKey === null) return null;
  const s = String(rawKey).trim();
  const { data } = await supabase
    .from('students')
    .select('uid')
    .or(`id.eq.${s},uid.eq.${s}`)
    .maybeSingle();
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

  const messaging = admin.messaging();
  const link =
    process.env.PUBLIC_APP_URL || process.env.REACT_APP_PUBLIC_URL || 'https://www.lebrainet.com';

  try {
    const res = await messaging.sendEachForMulticast({
      tokens,
      notification: { title: title || 'Brainet', body: body || '' },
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
