/**
 * Maintenance membre (toutes les heures) :
 *  - supprime les comptes dont le délai de grâce de suppression est écoulé ;
 *  - passe en « expiré » les badges arrivés à échéance (et retire le statut premium) ;
 *  - purge le journal de sécurité au-delà de 90 jours ;
 *  - purge les preuves de consentement aux cookies au-delà de 13 mois.
 *
 * Lancement : `npm run worker:maintenance` (ou via PM2, voir ecosystem.config.cjs).
 * `--once` : une seule passe puis arrêt (utile pour une tâche planifiée externe).
 */
import 'dotenv/config';
import { purgeDueDeletions, expireBadges } from '../src/modules/member/account.js';
import { logger } from '../src/platform/logger.js';
import { purgeSecurityEvents } from '../src/platform/securityLog.js';
import { purgeCookieConsents } from '../src/modules/member/consentRoutes.js';

const INTERVAL_MS = Number(process.env.MEMBER_MAINTENANCE_INTERVAL_MS || 60 * 60 * 1000);

async function runOnce() {
  try {
    const [deleted, expired] = [await purgeDueDeletions(), await expireBadges()];
    const securityPurged = await purgeSecurityEvents().catch((err) => { logger.warn({ err: err?.message }, '[maintenance] purge du journal de sécurité impossible'); return 0; });
    const consentsPurged = await purgeCookieConsents().catch((err) => { logger.warn({ err: err?.message }, '[maintenance] purge des preuves de consentement impossible'); return 0; });
    logger.info({ deleted, expired, securityPurged, consentsPurged }, '[maintenance] passe terminée');
  } catch (err) {
    logger.error({ err }, '[maintenance] échec de la passe');
  }
}

await runOnce();
if (!process.argv.includes('--once')) setInterval(runOnce, INTERVAL_MS);
