/**
 * Enregistre le navigateur auprès de Firebase Cloud Messaging et envoie le jeton au backend.
 * Nécessite REACT_APP_FIREBASE_VAPID_KEY (Console Firebase → Project settings → Cloud Messaging → Web Push).
 */
import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import app from '../firebase/firebaseConfig';
import axios from 'axios';

let lastFcmToken = null;

export async function registerWebPushForStudent() {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  const vapidKey = process.env.REACT_APP_FIREBASE_VAPID_KEY;
  if (!vapidKey) {
    return;
  }

  try {
    if (!(await isSupported())) return;

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return;

    const messaging = getMessaging(app);

    let registration = await navigator.serviceWorker.getRegistration();
    if (!registration) {
      registration = await navigator.serviceWorker.register(
        `${process.env.PUBLIC_URL || ''}/service-worker.js`
      );
    }

    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });

    if (!token) return;

    lastFcmToken = token;
    await axios.post('/push/register', { token, platform: 'web' });
  } catch (e) {
    console.warn('[push] Web:', e?.message || e);
  }
}

export function resetWebPushRegistrationState() {
  lastFcmToken = null;
}

export async function unregisterWebPush() {
  const token = lastFcmToken;
  resetWebPushRegistrationState();
  if (!token) return;
  try {
    await axios.delete('/push/register', { data: { token } });
  } catch (_) {
    /* ignore */
  }
}
