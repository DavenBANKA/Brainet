/**
 * Logger structuré partagé (platform).
 *
 * Remplace progressivement les `console.log` épars. En dev, sortie lisible
 * via pino-pretty ; en prod, JSON structuré (une ligne par événement).
 *
 * Usage :
 *   import { logger } from '../platform/logger.js';
 *   logger.info({ userId }, 'connexion réussie');
 *   const log = logger.child({ module: 'identity' });
 */
import pino from 'pino';

const isProd = process.env.NODE_ENV === 'production';
const level = process.env.LOG_LEVEL || (isProd ? 'info' : 'debug');

export const logger = pino({
  level,
  ...(isProd
    ? {}
    : {
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
        },
      }),
});

/** Crée un logger enfant taggé pour un module donné. */
export function moduleLogger(name) {
  return logger.child({ module: name });
}
