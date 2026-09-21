import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { logger, assertConfig } from './platform/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Fail-fast : on refuse de démarrer si la config critique est absente.
assertConfig();

const app = express();
const PORT = process.env.PORT || 3000;

// Derrière la passerelle Go : faire confiance au proxy pour l'IP réelle.
app.set('trust proxy', 1);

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

if (allowedOrigins.length === 0) {
  logger.warn('[cors] CORS_ORIGINS non défini — toutes les origines sont autorisées (à restreindre en production)');
}

app.use(
  cors({
    origin(origin, callback) {
      // Requêtes same-origin / outils (pas d'en-tête Origin) : autorisées.
      if (!origin || allowedOrigins.length === 0) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`Origine non autorisée par CORS : ${origin}`));
    },
    credentials: true,
  })
);

const JSON_BODY_LIMIT = process.env.JSON_BODY_LIMIT || '50mb';
app.use(express.json({ limit: JSON_BODY_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: JSON_BODY_LIMIT }));

import { registerIdentityRoutes } from './modules/identity/index.js';
import { registerLearningRoutes } from './modules/learning/index.js';
import { registerAiRoutes } from './modules/ai/index.js';
import { registerSocialRoutes } from './modules/social/index.js';
import { registerMessagingRoutes } from './modules/messaging/index.js';
import { registerSeoRoutes } from './modules/seo/index.js';
import uploadRoutes from './routes/uploadRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import pushRoutes from './routes/pushRoutes.js';
import publicRoutes from './routes/publicRoutes.js';

// Static uploads
app.use('/uploads', express.static('public/uploads'));

// SEO & Open Graph
registerSeoRoutes(app);

app.get('/api', (req, res) => {
  res.json({ status: 'OK', message: 'Brainet API', version: '1.0.0' });
});

registerIdentityRoutes(app);
registerLearningRoutes(app);
registerAiRoutes(app);
registerSocialRoutes(app);
registerMessagingRoutes(app);
app.use('/api/upload', uploadRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/public', publicRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK' });
});

// SPA
const serveSpa = process.env.SERVE_SPA === '1' || process.env.SERVE_SPA === 'true';
const frontendBuildPath = process.env.FRONTEND_BUILD_PATH
  ? path.resolve(process.cwd(), process.env.FRONTEND_BUILD_PATH)
  : path.resolve(__dirname, '../../frontend/build');

if (serveSpa && fs.existsSync(path.join(frontendBuildPath, 'index.html'))) {
  app.use(express.static(frontendBuildPath, { index: false }));
  app.get(/^\/(?!api\/).*/, (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    res.sendFile(path.join(frontendBuildPath, 'index.html'), (err) => {
      if (err) next(err);
    });
  });
}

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
  });
});

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Brainet API démarré');
});

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled Rejection');
});

process.on('uncaughtException', (err) => {
  logger.error({ err }, 'Uncaught Exception');
});
