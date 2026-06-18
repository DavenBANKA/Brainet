import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Force restart timestamp: 2026-02-06
const app = express();
const PORT = process.env.PORT || 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsStaticDir = path.resolve(__dirname, '../public/uploads');
const uploadsLegacyDir = path.resolve(__dirname, '../../public/uploads');
const uploadsRootLegacyDir = path.resolve(__dirname, '../../../public/uploads');
const enableAiBackgroundJobs = (process.env.ENABLE_AI_BACKGROUND_JOBS || 'true').toLowerCase() === 'true';

app.use(cors());
app.use(express.json({ limit: '500mb' }));
app.use(express.urlencoded({ extended: true, limit: '500mb' }));

import uploadRoutes from './routes/uploadRoutes.js';
import gamificationRoutes from './routes/gamificationRoutes.js';
import authRoutes from './routes/authRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import aiChatRoutes from './routes/aiChatRoutes.js';
import aiOllamaRoutes from './routes/aiOllamaRoutes.js';
import organizationRoutes from './routes/organizationRoutes.js';
import superAdminRoutes from './routes/superAdminRoutes.js';
import socialRoutes from './routes/socialRoutes.js';
import spaceRoutes from './routes/spaceRoutes.js';
import constellationRoutes from './routes/constellationRoutes.js';
import messagingRoutes from './routes/messagingRoutes.js';
import favoritesRoutes from './routes/favoritesRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import systemRoutes from './routes/systemRoutes.js';
import announcementRoutes from './routes/announcementRoutes.js';
import fluxRoutes from './routes/fluxRoutes.js';
import badgeRoutes from './routes/badgeRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import postOpenGraphRoutes from './routes/postOpenGraphRoutes.js';
import sitemapRoutes from './routes/sitemapRoutes.js';
import ogImageRoutes from './routes/ogImageRoutes.js';
import pushRoutes from './routes/pushRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import liveRoutes from './routes/liveRoutes.js';
import recommendationRoutes from './routes/recommendationRoutes.js';
import { getPostgresHealth, isPostgresConfigured } from './config/postgres.js';

// ...

// Config Static Files pour les uploads
app.use('/uploads', express.static(uploadsStaticDir));
if (uploadsLegacyDir !== uploadsStaticDir) {
  app.use('/uploads', express.static(uploadsLegacyDir));
}
if (uploadsRootLegacyDir !== uploadsStaticDir && uploadsRootLegacyDir !== uploadsLegacyDir) {
  app.use('/uploads', express.static(uploadsRootLegacyDir));
}

// SEO & Open Graph
app.use(postOpenGraphRoutes);
app.use(sitemapRoutes);
app.use('/api', ogImageRoutes);

app.get('/api', (req, res) => {
  res.json({ status: 'OK', message: 'Brainet API', version: '1.0.0' });
});

app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/gamification', gamificationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/ai', aiChatRoutes);
app.use('/api/ai/ollama', aiOllamaRoutes);
app.use('/api/organization', organizationRoutes);
app.use('/api/admin', superAdminRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/spaces', spaceRoutes);
app.use('/api/constellation', constellationRoutes);
app.use('/api/messages', messagingRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/feedbacks', feedbackRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/flux', fluxRoutes);
app.use('/api/badges', badgeRoutes);
app.use('/api/social/search', searchRoutes);
app.use('/api/live', liveRoutes);
app.use('/api/recommendations', recommendationRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK' });
});

app.get('/api/health/postgres', async (req, res) => {
  const health = await getPostgresHealth();
  const statusCode = health.ok ? 200 : (isPostgresConfigured() ? 503 : 400);
  res.status(statusCode).json(health);
});

/** Mini-app « Following » (build : cd following && npm run build) */
const followingBuildPath = path.resolve(__dirname, '../../following/dist');
if (fs.existsSync(path.join(followingBuildPath, 'index.html'))) {
  app.use('/following', express.static(followingBuildPath, { index: 'index.html' }));
}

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
  console.log(`Brainet API démarré sur le port ${PORT}`);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});
