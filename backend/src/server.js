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

// Middleware
app.use(cors());
app.use(express.json());


import uploadRoutes from './routes/uploadRoutes.js';
import gamificationRoutes from './routes/gamificationRoutes.js';
import authRoutes from './routes/authRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import onboardingRoutes from './routes/onboardingRoutes.js';
import courseRoutes from './routes/courseRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import moduleRoutes from './routes/moduleRoutes.js';
import evaluationRoutes from './routes/evaluationRoutes.js';
import examRoutes from './routes/examRoutes.js';
import certificateRoutes from './routes/certificateRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import aiChatRoutes from './routes/aiChatRoutes.js';
import dailyCourseRoutes from './routes/dailyCourseRoutes.js';
import evaluationSystemRoutes from './routes/evaluationSystemRoutes.js';
import certificateSystemRoutes from './routes/certificateSystemRoutes.js';
import organizationRoutes from './routes/organizationRoutes.js';
import superAdminRoutes from './routes/superAdminRoutes.js';
import socialRoutes from './routes/socialRoutes.js';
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
import ogImageRoutes from './routes/ogImageRoutes.js';
import pushRoutes from './routes/pushRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import { progressiveModuleGenerator } from './services/progressiveModuleGenerator.js';
import { dailyCourseGenerator } from './services/dailyCourseGenerator.js';
import { evaluationSystemService } from './services/evaluationSystemService.js';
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

// Open Graph (prévisualisations WhatsApp / réseaux) — HTML statique pour /post/:id et /social?post=
app.use(postOpenGraphRoutes);

// Open Graph Image Generator
app.use('/api', ogImageRoutes);

// Routes
app.get('/api', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Brainet API', 
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth'
    }
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes); // Register upload route
app.use('/api/gamification', gamificationRoutes);
app.use('/api/analytics', analyticsRoutes); // <--- Added Analytics Routes
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/modules', moduleRoutes);
app.use('/api/evaluations', evaluationRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/ai', aiChatRoutes);
app.use('/api/daily-course', dailyCourseRoutes);
app.use('/api/evaluation-system', evaluationSystemRoutes);
app.use('/api/certificate-system', certificateSystemRoutes);
app.use('/api/organization', organizationRoutes);
app.use('/api/admin', superAdminRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/constellation', constellationRoutes);
app.use('/api/messages', messagingRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/feedbacks', feedbackRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/flux', fluxRoutes);
app.use('/api/badges', badgeRoutes);
app.use('/api/social/search', searchRoutes);

// Route de test
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'API de formation en ligne' });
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

/**
 * Un seul processus (API + build CRA) : WhatsApp / LinkedIn reçoivent le HTML OG sur /post/:id.
 * Activer : SERVE_SPA=1 et build le frontend ; option FRONTEND_BUILD_PATH ( défaut ../../frontend/build ).
 */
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
  console.log(`📦 SPA servie depuis ${frontendBuildPath} (SERVE_SPA=1) — /post/:id → Open Graph puis routes React`);
}

app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur le port ${PORT}`);

  if (enableAiBackgroundJobs) {
    // Démarrer la génération progressive des modules en arrière-plan
    progressiveModuleGenerator.startPeriodicCheck();
  } else {
    console.log('⏸️ ENABLE_AI_BACKGROUND_JOBS=false : génération progressive IA désactivée');
  }

  // Garder la génération quotidienne active
  dailyCourseGenerator.startDailyGeneration();

  // Démarrer le nettoyage périodique des notifications expirées
  evaluationSystemService.startPeriodicCleanup();
});

// Éviter le crash du serveur en cas d'erreurs non gérées
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception thrown:', err);
});
