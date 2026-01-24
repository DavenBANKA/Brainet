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
import { progressiveModuleGenerator } from './services/progressiveModuleGenerator.js';
import { dailyCourseGenerator } from './services/dailyCourseGenerator.js';
import { evaluationSystemService } from './services/evaluationSystemService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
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

// Route de test
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'API de formation en ligne' });
});

app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur le port ${PORT}`);
  
  // Démarrer la génération progressive des modules en arrière-plan
  progressiveModuleGenerator.startPeriodicCheck();
  
  // Démarrer la génération automatique des cours quotidiens
  dailyCourseGenerator.startDailyGeneration();
  
  // Démarrer le nettoyage périodique des notifications expirées
  evaluationSystemService.startPeriodicCleanup();
});
