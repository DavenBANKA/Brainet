import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { logger, assertConfig } from './platform/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Fail-fast : on refuse de démarrer si la config critique est absente.
assertConfig();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '500mb' }));
app.use(express.urlencoded({ extended: true, limit: '500mb' }));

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

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Brainet API démarré');
});

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled Rejection');
});

process.on('uncaughtException', (err) => {
  logger.error({ err }, 'Uncaught Exception');
});
