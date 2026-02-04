import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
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
import { progressiveModuleGenerator } from './services/progressiveModuleGenerator.js';
import { dailyCourseGenerator } from './services/dailyCourseGenerator.js';
import { evaluationSystemService } from './services/evaluationSystemService.js';

dotenv.config();

// Force restart timestamp: 2026-01-30
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

import uploadRoutes from './routes/uploadRoutes.js';
import gamificationRoutes from './routes/gamificationRoutes.js';

// ...

// Config Static Files pour les uploads
app.use('/uploads', express.static('public/uploads'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes); // Register upload route
app.use('/api/gamification', gamificationRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/students', studentRoutes);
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

// Route de test
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'API de formation en ligne' });
});

app.listen(PORT, () => {
  console.log(`ðŸš€ Serveur dÉ©marrÉ© sur le port ${PORT}`);

  // DÉ©marrer la gÉ©nÉ©ration progressive des modules en arriÉ¨re-plan
  progressiveModuleGenerator.startPeriodicCheck();

  // DÉ©marrer la gÉ©nÉ©ration automatique des cours quotidiens
  dailyCourseGenerator.startDailyGeneration();

  // DÉ©marrer le nettoyage pÉ©riodique des notifications expirÉ©es
  evaluationSystemService.startPeriodicCleanup();
});
