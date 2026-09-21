import express from 'express';
import { superAdminService } from '../../services/superAdminService.js';
import { platformAnalyticsService } from '../../services/platformAnalyticsService.js';
import { generateToken, authenticateToken, requireSuperAdmin } from '../../middleware/auth.js';

const router = express.Router();

// Garde globale : hormis la connexion, TOUTES les routes d'administration
// exigent un token valide ET le rôle super_admin. (Auparavant : aucune
// protection — approbation d'orgs, bannissement, revenus… étaient publics.)
router.use((req, res, next) => {
  if (req.method === 'POST' && req.path === '/login') return next();
  return authenticateToken(req, res, () => requireSuperAdmin(req, res, next));
});

// Connexion du super admin
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email et mot de passe requis'
      });
    }

    // RÉ©cupÉ©rer le super admin
    const admin = await superAdminService.getSuperAdminByEmail(email);

    if (!admin) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }

    // VÉ©rifier le mot de passe
    const isPasswordValid = await superAdminService.verifyPassword(admin, password);

    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }

    // GÉ©nÉ©rer un token JWT
    const token = generateToken(admin.id, admin.email, 'super_admin');

    res.json({
      message: 'Connexion rÉ©ussie',
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email
      },
      token
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer toutes les organisations
router.get('/organizations', async (req, res) => {
  try {
    const { status } = req.query;
    const organizations = await superAdminService.getAllOrganizations(status);

    res.json({
      total: organizations.length,
      organizations
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Approuver une organisation
router.put('/organizations/:orgId/approve', async (req, res) => {
  try {
    const { orgId } = req.params;
    const { adminId } = req.body;

    if (!adminId) {
      return res.status(400).json({
        error: 'L\'ID du super admin est requis'
      });
    }

    const organization = await superAdminService.approveOrganization(orgId, adminId);

    res.json({
      message: `L'organisation "${organization.name}" a É©tÉ© approuvÉ©e`,
      organization: {
        id: organization.id,
        name: organization.name,
        email: organization.email,
        status: organization.status,
        approved_at: organization.approved_at
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Rejeter une organisation
router.put('/organizations/:orgId/reject', async (req, res) => {
  try {
    const { orgId } = req.params;
    const organization = await superAdminService.rejectOrganization(orgId);

    res.json({
      message: `L'organisation "${organization.name}" a É©tÉ© rejetÉ©e`,
      organization: {
        id: organization.id,
        name: organization.name,
        status: organization.status
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Suspendre une organisation
router.put('/organizations/:orgId/suspend', async (req, res) => {
  try {
    const { orgId } = req.params;
    const organization = await superAdminService.suspendOrganization(orgId);

    res.json({
      message: `L'organisation "${organization.name}" a É©tÉ© suspendue`,
      organization: {
        id: organization.id,
        name: organization.name,
        status: organization.status
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©activer une organisation
router.put('/organizations/:orgId/reactivate', async (req, res) => {
  try {
    const { orgId } = req.params;
    const organization = await superAdminService.reactivateOrganization(orgId);

    res.json({
      message: `L'organisation "${organization.name}" a É©tÉ© rÉ©activÉ©e`,
      organization: {
        id: organization.id,
        name: organization.name,
        status: organization.status
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Bannir un étudiant
router.put('/students/:studentId/ban', async (req, res) => {
  try {
    const { studentId } = req.params;
    const student = await superAdminService.banStudent(studentId);

    res.json({
      message: `L'étudiant "${student.first_name} ${student.last_name}" a été banni`,
      student: {
        id: student.id,
        name: `${student.first_name} ${student.last_name}`,
        status: student.status
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Réactiver un étudiant
router.put('/students/:studentId/reactivate', async (req, res) => {
  try {
    const { studentId } = req.params;
    const student = await superAdminService.reactivateStudent(studentId);

    res.json({
      message: `L'étudiant "${student.first_name} ${student.last_name}" a été réactivé`,
      student: {
        id: student.id,
        name: `${student.first_name} ${student.last_name}`,
        status: student.status
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer les notifications non lues
router.get('/notifications', async (req, res) => {
  try {
    const notifications = await superAdminService.getUnreadNotifications();

    res.json({
      total: notifications.length,
      notifications
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Marquer une notification comme lue
router.put('/notifications/:notificationId/read', async (req, res) => {
  try {
    const { notificationId } = req.params;
    const notification = await superAdminService.markNotificationAsRead(notificationId);

    res.json({
      message: 'Notification marquÉ©e comme lue',
      notification
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer les statistiques globales amÉ©liorÉ©es
router.get('/stats', async (req, res) => {
  try {
    const stats = await platformAnalyticsService.getGlobalStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// É‰volution des utilisateurs
router.get('/analytics/users', async (req, res) => {
  try {
    const data = await platformAnalyticsService.getUsersEvolution();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// É‰volution des posts
router.get('/analytics/posts', async (req, res) => {
  try {
    const data = await platformAnalyticsService.getPostsEvolution();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// É‰volution des groupes
router.get('/analytics/groups', async (req, res) => {
  try {
    const data = await platformAnalyticsService.getGroupsEvolution();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// É‰volution des inscriptions
router.get('/analytics/enrollments', async (req, res) => {
  try {
    const data = await platformAnalyticsService.getEnrollmentsEvolution();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer les revenus par mois
router.get('/revenue/monthly', async (req, res) => {
  try {
    const revenue = await superAdminService.getMonthlyRevenue();

    res.json(revenue);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Supprimer une organisation
router.delete('/organizations/:orgId', async (req, res) => {
  try {
    const { orgId } = req.params;
    const organization = await superAdminService.deleteOrganization(orgId);

    res.json({
      message: `L'organisation "${organization.name}" a É©tÉ© supprimÉ©e dÉ©finitivement`,
      organization: {
        id: organization.id,
        name: organization.name,
        email: organization.email
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Transactions récentes
router.get('/revenue/transactions', async (req, res) => {
  try {
    const data = await superAdminService.getRecentTransactions();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Métriques financières avancées
router.get('/revenue/metrics', async (req, res) => {
  try {
    const data = await superAdminService.getFinancialMetrics();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Top Rankings (Likes, Comments, Views)
router.get('/analytics/rankings', async (req, res) => {
  try {
    const { metric = 'likes' } = req.query;
    const data = await platformAnalyticsService.getTopRankings(metric);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Démographie des étudiants
router.get('/analytics/students/demographics', async (req, res) => {
  try {
    const data = await platformAnalyticsService.getUserDemographics();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Étudiants récents
router.get('/analytics/students/recent', async (req, res) => {
  try {
    const data = await platformAnalyticsService.getRecentStudents();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Posts tendance
router.get('/analytics/social/trending', async (req, res) => {
  try {
    const data = await platformAnalyticsService.getTrendingPosts();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Top cours
router.get('/analytics/courses/top', async (req, res) => {
  try {
    const data = await platformAnalyticsService.getTopCourses();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Inscriptions récentes
router.get('/analytics/enrollments/recent', async (req, res) => {
  try {
    const data = await platformAnalyticsService.getRecentEnrollments();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Analytics Social Engagement
router.get('/analytics/engagement', async (req, res) => {
  try {
    const data = await platformAnalyticsService.getSocialEngagement();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Santé de l'infrastructure
router.get('/infrastructure/health', async (req, res) => {
  try {
    const data = await platformAnalyticsService.getInfrastructureHealth();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Clés API Mistral
router.get('/infrastructure/api-keys', async (req, res) => {
  try {
    const data = await superAdminService.getApiKeyStats();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer tous les comptes (pour la modération)
router.get('/accounts', async (req, res) => {
  try {
    const data = await platformAnalyticsService.getAllAccounts();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer tous les admins
router.get('/admins', async (req, res) => {
  try {
    const data = await superAdminService.getAllAdmins();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Créer un nouvel admin
router.post('/admins', async (req, res) => {
  try {
    const adminData = req.body;
    const data = await superAdminService.createSuperAdmin(adminData);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Supprimer un admin
router.delete('/admins/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const data = await superAdminService.deleteAdmin(id);
    res.json({ message: 'Admin supprimé', data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer les paramètres système
router.get('/settings', async (req, res) => {
  try {
    const data = await superAdminService.getSystemSettings();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mettre à jour les paramètres système
router.put('/settings', async (req, res) => {
  try {
    const settings = req.body;
    const data = await superAdminService.updateSystemSettings(settings);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
