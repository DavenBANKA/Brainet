import express from 'express';
import { superAdminService } from '../services/superAdminService.js';
import { generateToken } from '../middleware/auth.js';

const router = express.Router();

// Connexion du super admin
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Email et mot de passe requis' 
      });
    }

    // Récupérer le super admin
    const admin = await superAdminService.getSuperAdminByEmail(email);

    if (!admin) {
      return res.status(401).json({ 
        error: 'Email ou mot de passe incorrect' 
      });
    }

    // Vérifier le mot de passe
    const isPasswordValid = await superAdminService.verifyPassword(admin, password);

    if (!isPasswordValid) {
      return res.status(401).json({ 
        error: 'Email ou mot de passe incorrect' 
      });
    }

    // Générer un token JWT
    const token = generateToken(admin.id, admin.email, 'super_admin');

    res.json({
      message: 'Connexion réussie',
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

// Récupérer toutes les organisations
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
      message: `L'organisation "${organization.name}" a été approuvée`,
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
      message: `L'organisation "${organization.name}" a été rejetée`,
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
      message: `L'organisation "${organization.name}" a été suspendue`,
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

// Réactiver une organisation
router.put('/organizations/:orgId/reactivate', async (req, res) => {
  try {
    const { orgId } = req.params;
    const organization = await superAdminService.reactivateOrganization(orgId);

    res.json({
      message: `L'organisation "${organization.name}" a été réactivée`,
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

// Récupérer les notifications non lues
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
      message: 'Notification marquée comme lue',
      notification
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer les statistiques globales
router.get('/stats', async (req, res) => {
  try {
    const stats = await superAdminService.getGlobalStats();

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer les revenus par mois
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
      message: `L'organisation "${organization.name}" a été supprimée définitivement`,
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

export default router;
