/**
 * Maintenance membre (toutes les heures) :
 *  - supprime les comptes dont le délai de grâce de suppression est écoulé ;
 *  - passe en « expiré » les badges arrivés à échéance (et retire le statut premium).
 *
 * Lancement : `npm run worker:maintenance` (ou via PM2, voir ecosystem.config.cjs).
 * `--once` : une seule passe puis arrêt (utile pour une tâche planifiée externe).
 */
import 'dotenv/config';
import { purgeDueDeletions, expireBadges } from '../src/modules/member/account.js';
import { logger } from '../src/platform/logger.js';

const INTERVAL_MS = Number(process.env.MEMBER_MAINTENANCE_INTERVAL_MS || 60 * 60 * 1000);

async function runOnce() {
  try {
    const [deleted, expired] = [await purgeDueDeletions(), await expireBadges()];
    logger.info({ deleted, expired }, '[maintenance] passe terminée');
  } catch (err) {
    logger.error({ err }, '[maintenance] échec de la passe');
  }
}

await runOnce();
if (!process.argv.includes('--once')) setInterval(runOnce, INTERVAL_MS);
