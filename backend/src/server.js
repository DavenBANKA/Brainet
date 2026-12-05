import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import zlib from 'node:zlib';
import { logger, assertConfig } from './platform/index.js';


// Fail-fast : on refuse de démarrer si la config critique est absente.
assertConfig();

const app = express();
const PORT = process.env.PORT || 3000;

// Derrière la passerelle Go : faire confiance au proxy pour l'IP réelle.
// Nombre de relais devant l'API (Caddy + passerelle Go en production = 2).
app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS || 1));

// En-têtes de sécurité. CSP désactivée ici (API) ; ressources cross-origin
// autorisées pour que les médias (/uploads) se chargent depuis d'autres origines.
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS : liste blanche via CORS_ORIGINS (origines séparées par des virgules).
// Si la variable est absente, on reste permissif (compat) mais on l'avertit.
const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// Origine fixe de l'application de bureau (console d'administration Electron).
const ORIGINES_APPLIS = ['app://yann-admin'];

if (allowedOrigins.length === 0) {
  logger.warn('[cors] CORS_ORIGINS non défini — toutes les origines sont autorisées (à restreindre en production)');
}

app.use(
  cors({
    origin(origin, callback) {
      // Requêtes same-origin / outils (pas d'en-tête Origin) : autorisées.
      if (!origin || allowedOrigins.length === 0) return callback(null, true);
      if (allowedOrigins.includes(origin) || ORIGINES_APPLIS.includes(origin)) return callback(null, true);
      return callback(new Error(`Origine non autorisée par CORS : ${origin}`));
    },
    credentials: true,
  })
);

// Données légères : Brotli pour les navigateurs, gzip pour le mobile (dart:io), seuil 1 Ko.
// Le flux SSE (IA, direct) n'est jamais compressé : il doit partir morceau par morceau.
app.use(
  compression({
    threshold: 1024,
    brotli: { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } },
    filter: (req, res) => {
      const type = String(res.getHeader('Content-Type') || '');
      if (type.includes('text/event-stream') || req.headers.accept === 'text/event-stream') return false;
      return compression.filter(req, res);
    },
  })
);
// Mesure de la consommation depuis le site : expose la taille réellement transférée.
app.use((req, res, next) => {
  res.setHeader('Timing-Allow-Origin', '*');
  next();
});

const JSON_BODY_LIMIT = process.env.JSON_BODY_LIMIT || '10mb';
app.use(express.json({ limit: JSON_BODY_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: JSON_BODY_LIMIT }));

// Sécurité : vraie IP derrière Cloudflare, puis anti-robot sur les formulaires sensibles.
import { cloudflareClientIp } from './platform/clientIp.js';
import { turnstileGuard } from './platform/turnstile.js';
import { attemptLimiter } from './platform/attemptLimiter.js';
import { securityLog } from './platform/securityLog.js';
app.use(cloudflareClientIp);
app.use(securityLog);
app.use(attemptLimiter);
app.use(turnstileGuard);

import { registerIdentityRoutes } from './modules/identity/index.js';
import { registerAiRoutes } from './modules/ai/index.js';
import { registerSocialRoutes } from './modules/social/index.js';
import { registerMessagingRoutes } from './modules/messaging/index.js';
import { registerSeoRoutes } from './modules/seo/index.js';
import { registerAdminRoutes } from './modules/admin/index.js';
import { registerMemberRoutes } from './modules/member/index.js';
import uploadRoutes from './routes/uploadRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import pushRoutes from './routes/pushRoutes.js';
import publicRoutes from './routes/publicRoutes.js';

// Static uploads
// Fichiers envoyés : noms uniques, donc mis en cache longtemps (moins de données consommées).
app.use('/uploads', express.static('public/uploads', { maxAge: '30d', immutable: true }));

// SEO & Open Graph
registerSeoRoutes(app);

app.get('/api', (req, res) => {
  res.json({ status: 'OK', message: 'Yann API', version: '1.0.0' });
});

registerMemberRoutes(app);
registerIdentityRoutes(app);
registerAiRoutes(app);
registerSocialRoutes(app);
registerMessagingRoutes(app);
registerAdminRoutes(app);
app.use('/api/upload', uploadRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/public', publicRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK' });
});

// Gestionnaire d'erreurs centralisé : respecte err.status (ex. 403 des gardes
// d'identité, erreurs CORS) et évite de divulguer les stack traces au client.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) {
    logger.error({ err, path: req.path, method: req.method }, 'Erreur non gérée');
  }
  if (res.headersSent) return;
  res.status(status).json({
    error: status >= 500 ? 'Erreur interne du serveur' : err.message,
    // Code machine (ex. EMAIL_NOT_VERIFIED, BLOCKED) pour que les clients adaptent leur affichage.
    ...(status < 500 && typeof err.code === 'string' && /^[A-Z_]+$/.test(err.code) && { code: err.code }),
  });
});

export { app };
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    logger.info({ port: PORT }, 'Yann API démarré');
    import('./platform/firebaseAdmin.js').then((m) => m.chargerCompteConsole()).catch(() => undefined);
    import('./services/cloudflareR2Service.js')
      .then(({ cloudflareR2 }) => cloudflareR2.selfCheck())
      .then((r) => (r.ok ? logger.info(r, '[r2] stockage Cloudflare R2 opérationnel') : logger.warn(r, '[r2] R2 indisponible — fichiers gardés sur le disque du serveur')))
      .catch((err) => logger.warn({ err }, '[r2] contrôle impossible'));
  });
}

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled Rejection');
});

process.on('uncaughtException', (err) => {
  logger.error({ err }, 'Uncaught Exception');
});
