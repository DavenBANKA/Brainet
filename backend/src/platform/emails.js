/**
 * E-mails Brainet : gabarit HTML commun (compatible clients mail, mode sombre,
 * version texte systématique) et messages transactionnels.
 *
 * Usage : `await emails.welcome({ to, firstName })` → true si accepté par le transport.
 * Les liens pointent vers PUBLIC_SITE_URL (le site web traite le jeton).
 */
import { sendMail } from './mailer.js';

const SITE = () => (process.env.PUBLIC_SITE_URL || 'https://yann.horyzonshq.tech').replace(/\/$/, '');
const SUPPORT = () => process.env.SUPPORT_EMAIL || 'support@horyzonshq.tech';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Gabarit : titre, paragraphes, bouton d'action facultatif, note de bas de page.
 * Tout le texte est échappé ; `paragraphs` peut contenir des lignes « Clé : valeur ».
 */
export function layout({ preheader = '', title, paragraphs = [], action = null, footnote = '' }) {
  const p = paragraphs.map((t) => `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:#1f2430">${esc(t)}</p>`).join('');
  const button = action
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 24px"><tr><td style="border-radius:999px;background:#5b3df5">
        <a href="${esc(action.url)}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px">${esc(action.label)}</a>
      </td></tr></table>
      <p style="margin:0 0 16px;font-size:13px;line-height:20px;color:#6b7080">Si le bouton ne fonctionne pas, copiez ce lien :<br><a href="${esc(action.url)}" style="color:#5b3df5;word-break:break-all">${esc(action.url)}</a></p>`
    : '';
  const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#f3f4f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<span style="display:none!important;opacity:0;color:transparent;height:0;width:0;overflow:hidden">${esc(preheader)}</span>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f4f8;padding:32px 12px"><tr><td align="center">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px">
    <tr><td style="padding:0 8px 20px;font-size:22px;font-weight:800;letter-spacing:-0.5px;color:#5b3df5">Brainet</td></tr>
    <tr><td style="background:#ffffff;border-radius:20px;padding:32px 28px">
      <h1 style="margin:0 0 20px;font-size:22px;line-height:30px;color:#11131a">${esc(title)}</h1>
      ${p}${button}
      ${footnote ? `<p style="margin:16px 0 0;padding-top:16px;border-top:1px solid #eceef3;font-size:13px;line-height:20px;color:#6b7080">${esc(footnote)}</p>` : ''}
    </td></tr>
    <tr><td style="padding:20px 8px;font-size:12px;line-height:18px;color:#8a8fa0;text-align:center">
      Vous recevez cet e-mail car il concerne votre compte Brainet.<br>Besoin d'aide ? <a href="mailto:${esc(SUPPORT())}" style="color:#5b3df5">${esc(SUPPORT())}</a>
    </td></tr>
  </table>
</td></tr></table></body></html>`;
  const text = [title, '', ...paragraphs, ...(action ? ['', `${action.label} : ${action.url}`] : []), ...(footnote ? ['', footnote] : []), '', `— Brainet · ${SUPPORT()}`].join('\n');
  return { html, text };
}

const send = (to, subject, tag, content) => sendMail({ to, subject, tag, ...layout(content) });
const hello = (name) => (name ? `Bonjour ${name},` : 'Bonjour,');
const when = (d = new Date()) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC' }).format(d) + ' (UTC)';

export const emails = {
  welcome: ({ to, firstName }) => send(to, 'Bienvenue sur Brainet', 'welcome', {
    preheader: 'Votre compte est prêt.',
    title: `Bienvenue sur Brainet${firstName ? `, ${firstName}` : ''} !`,
    paragraphs: ['Votre compte est prêt. Complétez votre profil, suivez des comptes et rejoignez des communautés pour faire vivre votre fil.'],
    action: { label: 'Découvrir Brainet', url: `${SITE()}/home` },
  }),

  verifyEmail: ({ to, firstName, token }) => send(to, 'Confirmez votre adresse e-mail', 'verify_email', {
    preheader: 'Un clic pour confirmer votre adresse.',
    title: 'Confirmez votre adresse e-mail',
    paragraphs: [hello(firstName), 'Confirmez votre adresse pour sécuriser votre compte et pouvoir récupérer votre mot de passe. Ce lien est valable 24 heures.'],
    action: { label: 'Confirmer mon adresse', url: `${SITE()}/verify-email?token=${encodeURIComponent(token)}` },
    footnote: 'Vous n’avez pas créé de compte Brainet ? Ignorez ce message.',
  }),

  passwordReset: ({ to, firstName, token }) => send(to, 'Réinitialisez votre mot de passe Brainet', 'password_reset', {
    preheader: 'Lien valable 1 heure.',
    title: 'Choisissez un nouveau mot de passe',
    paragraphs: [hello(firstName), 'Nous avons reçu une demande de réinitialisation du mot de passe de votre compte. Ce lien est valable 1 heure et ne peut servir qu’une fois.'],
    action: { label: 'Réinitialiser mon mot de passe', url: `${SITE()}/reset-password?token=${encodeURIComponent(token)}` },
    footnote: 'Vous n’avez rien demandé ? Ignorez ce message : votre mot de passe reste inchangé.',
  }),

  passwordChanged: ({ to, firstName }) => send(to, 'Votre mot de passe a été modifié', 'password_changed', {
    preheader: 'Alerte de sécurité.',
    title: 'Votre mot de passe a été modifié',
    paragraphs: [hello(firstName), `Le mot de passe de votre compte a été modifié le ${when()}. Vos autres appareils ont été déconnectés.`],
    footnote: 'Ce n’était pas vous ? Réinitialisez immédiatement votre mot de passe et contactez le support.',
  }),

  newLogin: ({ to, firstName, device, ip }) => send(to, 'Nouvelle connexion à votre compte', 'new_login', {
    preheader: `Connexion depuis ${device}.`,
    title: 'Nouvelle connexion détectée',
    paragraphs: [hello(firstName), 'Votre compte vient d’être utilisé sur un appareil que nous ne connaissions pas :', `Appareil : ${device}`, `Adresse IP : ${ip || 'inconnue'}`, `Date : ${when()}`],
    action: { label: 'Voir mes sessions', url: `${SITE()}/settings/securite` },
    footnote: 'Si c’était vous, aucune action n’est nécessaire. Sinon, déconnectez cet appareil et changez votre mot de passe.',
  }),

  emailChange: ({ to, token }) => send(to, 'Confirmez votre nouvelle adresse Brainet', 'email_change', {
    preheader: 'Confirmez votre nouvelle adresse.',
    title: 'Confirmez votre nouvelle adresse e-mail',
    paragraphs: ['Vous avez demandé à utiliser cette adresse pour votre compte Brainet. Ce lien est valable 24 heures.'],
    action: { label: 'Confirmer cette adresse', url: `${SITE()}/settings/informations/confirmer?token=${encodeURIComponent(token)}` },
    footnote: 'Vous n’êtes pas à l’origine de cette demande ? Ignorez ce message.',
  }),

  emailChanged: ({ to, newEmail }) => send(to, 'L’adresse de votre compte a changé', 'email_changed', {
    preheader: 'Alerte de sécurité.',
    title: 'L’adresse e-mail de votre compte a changé',
    paragraphs: [`Votre compte Brainet utilise désormais l’adresse ${newEmail} (modification du ${when()}).`],
    footnote: 'Ce n’était pas vous ? Contactez immédiatement le support.',
  }),

  providerLinked: ({ to, firstName, provider }) => send(to, 'Nouveau moyen de connexion ajouté', 'provider_linked', {
    preheader: `Connexion avec ${provider} ajoutée.`,
    title: 'Nouveau moyen de connexion',
    paragraphs: [hello(firstName), `La connexion avec ${provider} a été ajoutée à votre compte le ${when()}.`],
    action: { label: 'Gérer mes connexions', url: `${SITE()}/settings/securite` },
    footnote: 'Ce n’était pas vous ? Retirez ce moyen de connexion et changez votre mot de passe.',
  }),

  deletionScheduled: ({ to, firstName, scheduledFor }) => send(to, 'Suppression de votre compte programmée', 'deletion_scheduled', {
    preheader: 'Vous pouvez encore annuler.',
    title: 'Votre compte sera supprimé',
    paragraphs: [hello(firstName), `Votre compte et toutes vos données seront définitivement supprimés le ${when(new Date(scheduledFor))}. D’ici là, vous pouvez annuler en vous reconnectant.`],
    action: { label: 'Annuler la suppression', url: `${SITE()}/settings/compte` },
  }),

  deletionCancelled: ({ to, firstName }) => send(to, 'Suppression de votre compte annulée', 'deletion_cancelled', {
    title: 'Votre compte est conservé',
    paragraphs: [hello(firstName), 'La suppression programmée de votre compte a été annulée. Content de vous garder parmi nous !'],
  }),

  badgeActivated: ({ to, firstName, endsAt, amount, currency }) => send(to, 'Votre badge Brainet est actif', 'badge_activated', {
    preheader: 'Merci pour votre soutien.',
    title: 'Votre badge est actif',
    paragraphs: [hello(firstName), `Paiement reçu : ${amount} ${currency}.`, `Votre badge est actif jusqu’au ${when(new Date(endsAt))}.`],
    action: { label: 'Voir mon badge', url: `${SITE()}/badge` },
  }),

  supportReply: ({ to, firstName, subject }) => send(to, `Réponse à votre demande : ${subject}`, 'support_reply', {
    title: 'L’équipe Brainet vous a répondu',
    paragraphs: [hello(firstName), `Une réponse a été apportée à votre demande « ${subject} ».`],
    action: { label: 'Lire la réponse', url: `${SITE()}/aide/assistance` },
  }),
};
