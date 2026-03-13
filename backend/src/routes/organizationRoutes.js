import express from 'express';
import { organizationService } from '../services/organizationService.js';
import { generateToken } from '../middleware/auth.js';
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

const router = express.Router();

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
        error: 'Le mot de passe doit contenir au moins 6 caractÉ¨res'
      });
    }

    // CrÉ©er l'organisation
    const organization = await organizationService.createOrganization({
      name,
      email,
      password,
      phone,
      address,
      siret
    });

    res.status(201).json({
      message: 'Votre demande a É©tÉ© envoyÉ©e. Vous recevrez un email une fois votre compte approuvÉ©.',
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

    // RÉ©cupÉ©rer l'organisation
    const organization = await organizationService.getOrganizationByEmail(email);

    if (!organization) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }

    // Auto-activate pending accounts
    if (organization.status === 'pending') {
      let updated = false;

      if (isPostgresConfigured() && pgPool) {
        try {
          await pgPool.query('UPDATE organizations SET status = $1 WHERE id = $2', ['active', organization.id]);
          updated = true;
        } catch (pgError) {
          console.warn('PostgreSQL org auto-activate failed, fallback Supabase:', pgError.message);
        }
      }

      if (!updated) {
        const { error: updateError } = await supabase
          .from('organizations')
          .update({ status: 'active' })
          .eq('id', organization.id);

        updated = !updateError;
      }

      if (updated) {
        organization.status = 'active';
      }
    }

    if (organization.status === 'rejected') {
      return res.status(403).json({
        error: 'Votre demande a É©tÉ© rejetÉ©e. Contactez le support pour plus d\'informations.'
      });
    }

    if (organization.status === 'suspended') {
      return res.status(403).json({
        error: 'Votre compte a É©tÉ© suspendu. Contactez le support pour plus d\'informations.'
      });
    }

    if (organization.status !== 'active') {
      return res.status(403).json({
        error: 'Votre compte n\'est pas actif. Contactez le support.'
      });
    }

    // VÉ©rifier le mot de passe
    const isPasswordValid = await organizationService.verifyPassword(organization, password);

    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }

    // GÉ©nÉ©rer un token JWT
    const token = generateToken(organization.id, organization.email, 'organization');

    res.json({
      message: 'Connexion rÉ©ussie',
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

// VÉ©rifier le statut d'une organisation par email (pour la page d'attente)
router.get('/status/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const organization = await organizationService.getOrganizationByEmail(email);

    if (!organization) {
      return res.status(404).json({
        error: 'Organisation non trouvÉ©e'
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

// RÉ©cupÉ©rer les informations de l'organisation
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

// RÉ©cupÉ©rer les É©tudiants de l'organisation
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

// RÉ©cupÉ©rer les statistiques de l'organisation
router.get('/:orgId/stats', async (req, res) => {
  try {
    const { orgId } = req.params;
    const stats = await organizationService.getOrganizationStats(orgId);

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©gÉ©nÉ©rer le code d'accÉ¨s
router.post('/:orgId/regenerate-code', async (req, res) => {
  try {
    const { orgId } = req.params;
    const organization = await organizationService.regenerateAccessCode(orgId);

    res.json({
      message: 'Nouveau code d\'accÉ¨s gÉ©nÉ©rÉ©',
      access_code: organization.access_code
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mettre É  jour le profil de l'organisation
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
      message: 'Profil mis É  jour',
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

// Supprimer un É©tudiant de l'organisation
router.delete('/:orgId/students/:studentId', async (req, res) => {
  try {
    const { orgId, studentId } = req.params;

    // VÉ©rifier que l'É©tudiant appartient bien É  cette organisation
    if (isPostgresConfigured() && pgPool) {
      try {
        const studentResult = await pgPool.query(
          'SELECT * FROM students WHERE id = $1 AND organization_id = $2 LIMIT 1',
          [studentId, orgId]
        );
        const student = studentResult.rows[0] || null;

        if (!student) {
          return res.status(404).json({
            error: 'É‰tudiant non trouvÉ© ou n\'appartient pas É  cette organisation'
          });
        }

        await pgPool.query('DELETE FROM students WHERE id = $1', [studentId]);

        return res.json({
          message: 'É‰tudiant supprimÉ© avec succÉ¨s',
          student: {
            id: student.id,
            first_name: student.first_name,
            last_name: student.last_name,
            email: student.email
          }
        });
      } catch (pgError) {
        console.warn('PostgreSQL delete organization student failed, fallback Supabase:', pgError.message);
      }
    }

    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .eq('organization_id', orgId)
      .single();

    if (studentError || !student) {
      return res.status(404).json({
        error: 'É‰tudiant non trouvÉ© ou n\'appartient pas É  cette organisation'
      });
    }

    // Supprimer l'É©tudiant (les enrollments seront supprimÉ©s en cascade)
    const { error: deleteError } = await supabase
      .from('students')
      .delete()
      .eq('id', studentId);

    if (deleteError) throw deleteError;

    res.json({
      message: 'É‰tudiant supprimÉ© avec succÉ¨s',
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

// RÉ©cupÉ©rer les notifications de l'organisation
router.get('/:orgId/notifications', async (req, res) => {
  try {
    const { orgId } = req.params;

    if (isPostgresConfigured() && pgPool) {
      try {
        const result = await pgPool.query(
          'SELECT * FROM organization_notifications WHERE organization_id = $1 ORDER BY created_at DESC',
          [orgId]
        );
        const notifications = result.rows || [];
        return res.json({
          total: notifications.length,
          unread: notifications.filter((n) => !n.read).length,
          notifications
        });
      } catch (pgError) {
        console.warn('PostgreSQL organization notifications fetch failed, fallback Supabase:', pgError.message);
      }
    }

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

    if (isPostgresConfigured() && pgPool) {
      try {
        const result = await pgPool.query(
          `
          UPDATE organization_notifications
          SET read = true
          WHERE id = $1 AND organization_id = $2
          RETURNING *
          `,
          [notificationId, orgId]
        );

        return res.json({
          message: 'Notification marquÉ©e comme lue',
          notification: result.rows[0] || null
        });
      } catch (pgError) {
        console.warn('PostgreSQL mark organization notification read failed, fallback Supabase:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('organization_notifications')
      .update({ read: true })
      .eq('id', notificationId)
      .eq('organization_id', orgId)
      .select()
      .single();

    if (error) throw error;

    res.json({
      message: 'Notification marquÉ©e comme lue',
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

    if (isPostgresConfigured() && pgPool) {
      try {
        await pgPool.query(
          'UPDATE organization_notifications SET read = true WHERE organization_id = $1 AND read = false',
          [orgId]
        );
        return res.json({
          message: 'Toutes les notifications ont É©tÉ© marquÉ©es comme lues'
        });
      } catch (pgError) {
        console.warn('PostgreSQL mark all organization notifications read failed, fallback Supabase:', pgError.message);
      }
    }

    const { error } = await supabase
      .from('organization_notifications')
      .update({ read: true })
      .eq('organization_id', orgId)
      .eq('read', false);

    if (error) throw error;

    res.json({
      message: 'Toutes les notifications ont É©tÉ© marquÉ©es comme lues'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- ROUTES GESTION DES GROUPES ---

// CrÉ©er un groupe
router.post('/:orgId/groups', async (req, res) => {
  try {
    const { orgId } = req.params;
    const { name, description } = req.body;

    if (!name) return res.status(400).json({ error: 'Le nom du groupe est requis' });

    const group = await organizationService.createGroup(orgId, { name, description });
    res.status(201).json({ message: 'Groupe crÉ©É© avec succÉ¨s', group });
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

    if (isPostgresConfigured() && pgPool) {
      try {
        const updateData = {};
        if (name !== undefined) updateData.name = name;
        if (description !== undefined) updateData.description = description;
        if (image_url !== undefined) updateData.image_url = image_url;

        const entries = Object.entries(updateData);
        if (entries.length === 0) {
          const existing = await pgPool.query(
            'SELECT * FROM organization_groups WHERE id = $1 AND organization_id = $2 LIMIT 1',
            [groupId, orgId]
          );
          return res.json({ message: 'Groupe mis à jour', group: existing.rows[0] || null });
        }

        const values = [];
        const setClauses = entries.map(([key, value], index) => {
          values.push(value);
          return `${key} = $${index + 1}`;
        });
        values.push(groupId);
        values.push(orgId);

        const result = await pgPool.query(
          `
          UPDATE organization_groups
          SET ${setClauses.join(', ')}
          WHERE id = $${values.length - 1} AND organization_id = $${values.length}
          RETURNING *
          `,
          values
        );

        return res.json({ message: 'Groupe mis à jour', group: result.rows[0] || null });
      } catch (pgError) {
        console.warn('PostgreSQL update organization group failed, fallback Supabase:', pgError.message);
      }
    }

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
    res.json({ message: 'Groupe supprimÉ© avec succÉ¨s' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Voir les É©tudiants d'un groupe
router.get('/:orgId/groups/:groupId/students', async (req, res) => {
  try {
    const { groupId } = req.params;
    const students = await organizationService.getGroupStudents(groupId);
    res.json(students);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer le flux (posts) d'un groupe
router.get('/:orgId/groups/:groupId/feed', async (req, res) => {
  try {
    const { groupId } = req.params;
    const feed = await organizationService.getGroupFeed(groupId);
    res.json(feed);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// CrÉ©er un post dans un groupe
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

// GÉ©nÉ©rer un cours pour le groupe
router.post('/:orgId/groups/:groupId/generate-course', async (req, res) => {
  try {
    const { orgId, groupId } = req.params;
    const { topic, difficulty } = req.body;

    if (!topic) return res.status(400).json({ error: 'Le sujet est requis' });

    const course = await organizationService.generateCourseForGroup(orgId, groupId, topic, difficulty || 'intermediate');
    res.status(201).json({ message: 'Cours gÉ©nÉ©rÉ© et assignÉ©', course });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
