/**
 * Envoi d'e-mails transactionnels de l'administration.
 *
 * Transport : API HTTP Resend (RESEND_API_KEY + MAIL_FROM), sans dépendance.
 * - Production sans transport configuré : `isMailConfigured()` renvoie false et
 *   les parcours qui en dépendent répondent « service indisponible ».
 * - Développement / test sans transport : le message est journalisé (jamais en production).
 */
import { logger } from './logger.js';

const API_KEY = () => process.env.RESEND_API_KEY?.trim();
const FROM = () => process.env.MAIL_FROM?.trim();
const IS_PROD = () => (process.env.NODE_ENV || 'development') === 'production';

let testOutbox = null;

/** Tests : capture les messages au lieu de les envoyer. */
export function captureMail() {
  testOutbox = [];
  return testOutbox;
}

export function isMailConfigured() {
  if (testOutbox) return true;
  if (API_KEY() && FROM()) return true;
  return !IS_PROD();
}

export async function sendMail({ to, subject, text }) {
  if (testOutbox) {
    testOutbox.push({ to, subject, text });
    return true;
  }
  if (API_KEY() && FROM()) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${API_KEY()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM(), to: [to], subject, text }),
    });
    if (!response.ok) {
      logger.error({ status: response.status }, '[mailer] envoi refusé par le transport');
      return false;
    }
    return true;
  }
  if (!IS_PROD()) {
    logger.warn({ to, subject, text }, '[mailer] transport non configuré — message journalisé (développement)');
    return true;
  }
  return false;
}
