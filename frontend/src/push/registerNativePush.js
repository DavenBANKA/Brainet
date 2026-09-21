/**
 * Notifications push natives (Capacitor Android / iOS) : enregistre le jeton FCM auprès du backend.
 * Nécessite @capacitor/core et @capacitor/push-notifications, et côté Android un projet Firebase
 * avec google-services.json appliqué au module app (Gradle).
 */
import axios from 'axios';
import { Capacitor } from '@capacitor/core';

let lastNativeToken = null;
let listenersReady = false;

async function ensureListeners(PushNotifications) {
  if (listenersReady) return;

  await PushNotifications.addListener('registration', async (info) => {
    const token = info?.value;
    if (!token) return;
    lastNativeToken = token;
    try {
      const platform = Capacitor.getPlatform() === 'ios' ? 'ios' : 'android';
      await axios.post('/push/register', { token, platform });
    } catch (e) {
      console.warn('[push] native API:', e?.message || e);
    }
  });

  await PushNotifications.addListener('registrationError', (err) => {
    console.warn('[push] native registrationError:', err?.error || err);
  });

  listenersReady = true;
}

export async function registerNativePushForStudent() {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) return;

  try {
    const { PushNotifications } = await import('@capacitor/push-notifications');
    await ensureListeners(PushNotifications);

    let permStatus = await PushNotifications.checkPermissions();
    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }
    if (permStatus.receive !== 'granted') return;

    await PushNotifications.register();
  } catch (e) {
    console.warn('[push] Native:', e?.message || e);
  }
}

export function resetNativePushRegistrationState() {
  lastNativeToken = null;
}

export async function unregisterNativePush() {
  const token = lastNativeToken;
  resetNativePushRegistrationState();
  if (!token) return;
  try {
    await axios.delete('/push/register', { data: { token } });
  } catch (_) {
    /* ignore */
  }
}
