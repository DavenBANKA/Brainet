import express from 'express';
import { organizationService } from '../../services/organizationService.js';
import { studentService } from '../../services/studentService.js';
import { generateToken, authenticateToken } from '../../middleware/auth.js';
import { supabase } from '../../config/supabase.js';

const router = express.Router();

// Routes publiques : inscription, connexion, consultation de statut par email.
// Tout le reste exige un token valide.
router.use((req, res, next) => {
  const isPublic =
    (req.method === 'POST' && (req.path === '/register' || req.path === '/login')) ||
    (req.method === 'GET' && req.path.startsWith('/status/'));
  if (isPublic) return next();
  return authenticateToken(req, res, next);
});

// Contrôle de propriété : une organisation ne peut agir que sur son propre
// :orgId ; un super_admin n'est pas restreint.
router.param('orgId', (req, res, next, orgId) => {
  if (req.user?.role === 'super_admin') return next();
  if (req.user?.role === 'organization' && String(req.user.userId) === String(orgId)) return next();
  return res.status(403).json({ error: 'Accès réservé au propriétaire de cette organisation.' });
});

// Un :groupId doit appartenir à l'organisation :orgId (sinon une organisation
// pourrait lire ou publier dans le groupe d'une autre en changeant l'identifiant).
router.param('groupId', async (req, res, next, groupId) => {
  try {
    if (req.user?.role === 'super_admin') return next();
    const { data } = await supabase.from('organization_groups').select('organization_id').eq('id', groupId).maybeSingle();
    if (!data) return res.status(404).json({ error: 'Groupe introuvable.' });
    if (String(data.organization_id) !== String(req.params.orgId)) return res.status(403).json({ error: 'Ce groupe n’appartient pas à votre organisation.' });
    return next();
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

// Inscription d'une entreprise
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, address, siret } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        error: 'Le nom, l\'email et le mot de passe sont requis'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: 'Le mot de passe doit contenir au moins 6 caractères'
      });
    }

    // Créer l'organisation
    const organization = await organizationService.createOrganization({
      name,
      email,
      password,
      phone,
      address,
      siret
    });

    res.status(201).json({
      message: 'Votre demande a été envoyée. Vous recevrez un email une fois votre compte approuvé.',
      organization: {
        id: organization.id,
        name: organization.name,
        email: organization.email,
        status: organization.status
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Connexion d'une entreprise
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email et mot de passe requis'
      });
    }

    // Récupérer l'organisation
    const organization = await organizationService.getOrganizationByEmail(email);

    if (!organization) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }

    // Auto-activate pending accounts
    if (organization.status === 'pending') {
      const { error: updateError } = await supabase
        .from('organizations')
        .update({ status: 'active' })
        .eq('id', organization.id);

      if (!updateError) {
        organization.status = 'active';
      }
    }

    if (organization.status === 'rejected') {
      return res.status(403).json({
        error: 'Votre demande a été rejetée. Contactez le support pour plus d\'informations.'
      });
    }

    if (organization.status === 'suspended') {
      return res.status(403).json({
        error: 'Votre compte a été suspendu. Contactez le support pour plus d\'informations.'
      });
    }

    if (organization.status !== 'active') {
      return res.status(403).json({
        error: 'Votre compte n\'est pas actif. Contactez le support.'
      });
    }

    // Vérifier le mot de passe
    const isPasswordValid = await organizationService.verifyPassword(organization, password);

    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }

    // Générer un token JWT
    const token = generateToken(organization.id, organization.email, 'organization');

    res.json({
      message: 'Connexion réussie',
      organization: {
        id: organization.id,
        name: organization.name,
        email: organization.email,
        phone: organization.phone,
        access_code: organization.access_code,
        status: organization.status
      },
      token
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Vérifier le statut d'une organisation par email (pour la page d'attente)
router.get('/status/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const organization = await organizationService.getOrganizationByEmail(email);

    if (!organization) {
      return res.status(404).json({
        error: 'Organisation non trouvée'
      });
    }

    res.json({
      status: organization.status,
      name: organization.name,
      email: organization.email
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer les informations de l'organisation
router.get('/:orgId', async (req, res) => {
  try {
    const { orgId } = req.params;
    const organization = await organizationService.getOrganization(orgId);

    res.json({
      id: organization.id,
      name: organization.name,
      email: organization.email,
      phone: organization.phone,
      address: organization.address,
      siret: organization.siret,
      access_code: organization.access_code,
      status: organization.status,
      created_at: organization.created_at
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer les étudiants de l'organisation
router.get('/:orgId/students', async (req, res) => {
  try {
    const { orgId } = req.params;
    const students = await organizationService.getOrganizationStudents(orgId);

    res.json({
      total: students.length,
      students
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer les statistiques de l'organisation
router.get('/:orgId/stats', async (req, res) => {
  try {
    const { orgId } = req.params;
    const stats = await organizationService.getOrganizationStats(orgId);

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Régénérer le code d'accès
router.post('/:orgId/regenerate-code', async (req, res) => {
  try {
    const { orgId } = req.params;
    const organization = await organizationService.regenerateAccessCode(orgId);

    res.json({
      message: 'Nouveau code d\'accès généré',
      access_code: organization.access_code
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mettre à jour le profil de l'organisation
router.put('/:orgId', async (req, res) => {
  try {
    const { orgId } = req.params;
    const { name, phone, address, siret, logo_url } = req.body;

    const updates = {};
    if (name) updates.name = name;
    if (phone) updates.phone = phone;
    if (address) updates.address = address;
    if (siret) updates.siret = siret;
    if (logo_url) updates.logo_url = logo_url;

    const organization = await organizationService.updateOrganization(orgId, updates);

    res.json({
      message: 'Profil mis à jour',
      organization: {
        id: organization.id,
        name: organization.name,
        email: organization.email,
        phone: organization.phone,
        address: organization.address,
        siret: organization.siret
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Supprimer un étudiant de l'organisation
router.delete('/:orgId/students/:studentId', async (req, res) => {
  try {
    const { orgId, studentId } = req.params;

    // Vérifier que l'étudiant appartient bien à cette organisation
    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .eq('organization_id', orgId)
      .single();

    if (studentError || !student) {
      return res.status(404).json({
        error: 'Étudiant non trouvé ou n\'appartient pas à cette organisation'
      });
    }
    const { error: deleteError } = await supabase
      .from('students')
      .delete()
      .eq('id', studentId);

    if (deleteError) throw deleteError;

    res.json({
      message: 'Étudiant supprimé avec succès',
      student: {
        id: student.id,
        first_name: student.first_name,
        last_name: student.last_name,
        email: student.email
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer les notifications de l'organisation
router.get('/:orgId/notifications', async (req, res) => {
  try {
    const { orgId } = req.params;

    const { data: notifications, error } = await supabase
      .from('organization_notifications')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({
      total: notifications.length,
      unread: notifications.filter(n => !n.read).length,
      notifications
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Marquer une notification comme lue
router.put('/:orgId/notifications/:notificationId/read', async (req, res) => {
  try {
    const { orgId, notificationId } = req.params;

    const { data, error } = await supabase
      .from('organization_notifications')
      .update({ read: true })
      .eq('id', notificationId)
      .eq('organization_id', orgId)
      .select()
      .single();

    if (error) throw error;

    res.json({
      message: 'Notification marquée comme lue',
      notification: data
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Marquer toutes les notifications comme lues
router.put('/:orgId/notifications/read-all', async (req, res) => {
  try {
    const { orgId } = req.params;

    const { error } = await supabase
      .from('organization_notifications')
      .update({ read: true })
      .eq('organization_id', orgId)
      .eq('read', false);

    if (error) throw error;

    res.json({
      message: 'Toutes les notifications ont été marquées comme lues'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- ROUTES GESTION DES GROUPES ---

// Créer un groupe
router.post('/:orgId/groups', async (req, res) => {
  try {
    const { orgId } = req.params;
    const { name, description } = req.body;

    if (!name) return res.status(400).json({ error: 'Le nom du groupe est requis' });

    const group = await organizationService.createGroup(orgId, { name, description });
    res.status(201).json({ message: 'Groupe créé avec succès', group });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Lister les groupes
router.get('/:orgId/groups', async (req, res) => {
  try {
    const { orgId } = req.params;
    const groups = await organizationService.getOrganizationGroups(orgId);
    res.json(groups);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mettre à jour un groupe
router.put('/:orgId/groups/:groupId', async (req, res) => {
  try {
    const { orgId, groupId } = req.params;
    const { name, description, image_url } = req.body;

    const { data: updatedGroup, error } = await supabase
      .from('organization_groups')
      .update({ name, description, image_url })
      .eq('id', groupId)
      .eq('organization_id', orgId)
      .select()
      .single();

    if (error) throw error;
    res.json({ message: 'Groupe mis à jour', group: updatedGroup });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Supprimer un groupe
router.delete('/:orgId/groups/:groupId', async (req, res) => {
  try {
    const { orgId, groupId } = req.params;
    await organizationService.deleteGroup(orgId, groupId);
    res.json({ message: 'Groupe supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Voir les étudiants d'un groupe
router.get('/:orgId/groups/:groupId/students', async (req, res) => {
  try {
    const { groupId } = req.params;
    const students = await organizationService.getGroupStudents(groupId);
    res.json(students);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer le flux (posts) d'un groupe
router.get('/:orgId/groups/:groupId/feed', async (req, res) => {
  try {
    const { groupId } = req.params;
    const feed = await organizationService.getGroupFeed(groupId);
    res.json(feed);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Créer un post dans un groupe
router.post('/:orgId/groups/:groupId/feed', async (req, res) => {
  try {
    const { groupId, orgId } = req.params;
    const { content, authorType, type, resourceUrl, resourceMeta } = req.body;
    const post = await organizationService.createGroupPost(
      groupId,
      orgId,
      authorType || 'organization',
      content,
      type,
      resourceUrl,
      resourceMeta
    );
    res.status(201).json(post);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
export default router;
