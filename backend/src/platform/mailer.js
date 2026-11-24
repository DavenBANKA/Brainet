/**
 * Envoi d'e-mails transactionnels (membres et administration).
 *
 * Transports, par ordre de priorité :
 *   1. API Resend      — RESEND_API_KEY + MAIL_FROM
 *   2. SMTP            — SMTP_HOST, SMTP_PORT (465/587), SMTP_USER, SMTP_PASS, MAIL_FROM
 *                        (ex. boîte noreply@horyzonshq.tech chez Hostinger : smtp.hostinger.com:465)
 * - Production sans transport : `isMailConfigured()` renvoie false et les parcours qui
 *   en dépendent répondent « service indisponible ».
 * - Développement / test sans transport : le message est journalisé (jamais en production).
 */
import nodemailer from 'nodemailer';
import { logger } from './logger.js';

const env = (k) => process.env[k]?.trim();
const FROM = () => env('MAIL_FROM');
const IS_PROD = () => (process.env.NODE_ENV || 'development') === 'production';
const hasResend = () => Boolean(env('RESEND_API_KEY') && FROM());
const hasSmtp = () => Boolean(env('SMTP_HOST') && env('SMTP_USER') && env('SMTP_PASS') && FROM());

let testOutbox = null;
let smtp = null;

/** Tests : capture les messages au lieu de les envoyer. */
export function captureMail() {
  testOutbox = [];
  return testOutbox;
}

export function isMailConfigured() {
  if (testOutbox) return true;
  if (hasResend() || hasSmtp()) return true;
  return !IS_PROD();
}

export function mailTransportName() {
  if (testOutbox) return 'test';
  if (hasResend()) return 'resend';
  if (hasSmtp()) return 'smtp';
  return IS_PROD() ? 'aucun' : 'journal';
}

function smtpTransport() {
  if (!smtp) {
    const port = Number(env('SMTP_PORT') || 465);
    smtp = nodemailer.createTransport({
      host: env('SMTP_HOST'),
      port,
      secure: env('SMTP_SECURE') ? env('SMTP_SECURE') === 'true' : port === 465,
      auth: { user: env('SMTP_USER'), pass: env('SMTP_PASS') },
      pool: true,
      maxConnections: 3,
    });
  }
  return smtp;
}

/**
 * @param {{ to: string, subject: string, text: string, html?: string, replyTo?: string, tag?: string }} message
 * @returns {Promise<boolean>} true si le message a été accepté par le transport
 */
export async function sendMail({ to, subject, text, html, replyTo, tag }) {
  if (testOutbox) {
    testOutbox.push({ to, subject, text, html, tag });
    return true;
  }
  const reply = replyTo || env('MAIL_REPLY_TO') || undefined;
  try {
    if (hasResend()) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: FROM(), to: [to], subject, text, ...(html && { html }), ...(reply && { reply_to: reply }),
          ...(tag && { tags: [{ name: 'type', value: tag }] }),
        }),
      });
      if (!response.ok) {
        logger.error({ status: response.status, tag }, '[mailer] envoi refusé par Resend');
        return false;
      }
      return true;
    }
    if (hasSmtp()) {
      await smtpTransport().sendMail({ from: FROM(), to, subject, text, ...(html && { html }), ...(reply && { replyTo: reply }) });
      return true;
    }
  } catch (err) {
    logger.error({ err: err.message, tag }, '[mailer] échec d’envoi');
    return false;
  }
  if (!IS_PROD()) {
    logger.warn({ to, subject, text }, '[mailer] transport non configuré — message journalisé (développement)');
    return true;
  }
  return false;
}
