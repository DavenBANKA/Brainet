import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import bcrypt from 'bcrypt';

export const superAdminService = {
  // CrÉ©er un super admin
  async createSuperAdmin(adminData) {
    const { name, email, password, role } = adminData;

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(password, 10);

    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `INSERT INTO super_admins (name, email, password_hash, role)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [name, email, passwordHash, role || 'admin']
        );
        return rows[0];
      } catch (pgError) {
        console.warn('PG createSuperAdmin failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('super_admins')
      .insert({
        name,
        email,
        password_hash: passwordHash,
        role: role || 'admin' // Default to 'admin', 'super_admin' has full rights if we implement roles
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer tous les admins
  async getAllAdmins() {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT id, name, email, created_at FROM super_admins ORDER BY created_at DESC`
        );
        return rows;
      } catch (pgError) {
        console.warn('PG getAllAdmins failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('super_admins')
      .select('id, name, email, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  // Supprimer un admin
  async deleteAdmin(adminId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `DELETE FROM super_admins WHERE id = $1 RETURNING *`,
          [adminId]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG deleteAdmin failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('super_admins')
      .delete()
      .eq('id', adminId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer un super admin par email
  async getSuperAdminByEmail(email) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT * FROM super_admins WHERE email = $1 LIMIT 1`,
          [email]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG getSuperAdminByEmail failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('super_admins')
      .select('*')
      .eq('email', email)
      .single();

    if (error) return null;
    return data;
  },

  // VÉ©rifier le mot de passe
  async verifyPassword(admin, password) {
    return await bcrypt.compare(password, admin.password_hash);
  },

  async getAllOrganizations(status = null) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const params = [];
        let whereClause = '';
        if (status && status !== 'all') {
          params.push(status);
          whereClause = `WHERE o.status = $1`;
        }

        const { rows } = await pgPool.query(
          `SELECT o.*,
                  COUNT(DISTINCT s.id)::int AS "studentCount",
                  COUNT(DISTINCT p.id) FILTER (WHERE p.status = 'completed')::int AS "totalPayments",
                  COALESCE(SUM(CASE WHEN p.status = 'completed' THEN p.amount ELSE 0 END), 0) AS "totalRevenue"
           FROM organizations o
           LEFT JOIN students s ON s.organization_id = o.id
           LEFT JOIN payments p ON p.organization_id = o.id
           ${whereClause}
           GROUP BY o.id
           ORDER BY o.created_at DESC`,
          params
        );
        return rows;
      } catch (pgError) {
        console.warn('PG getAllOrganizations failed:', pgError.message);
      }
    }

    let query = supabase
      .from('organizations')
      .select('*')
      .order('created_at', { ascending: false });

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    const { data, error } = await query;
    if (error) throw error;

    // Enrich with student counts and payment data
    const enriched = await Promise.all(data.map(async (org) => {
      // Get student count
      const { count: studentCount } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', org.id);

      // Get payments
      const { data: payments } = await supabase
        .from('payments')
        .select('amount, status')
        .eq('organization_id', org.id);

      const totalPayments = payments?.filter(p => p.status === 'completed').length || 0;
      const totalRevenue = payments?.filter(p => p.status === 'completed')
        .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0) || 0;

      return {
        ...org,
        studentCount: studentCount || 0,
        totalPayments,
        totalRevenue
      };
    }));

    return enriched;
  },

  // Approuver une organisation
  async approveOrganization(orgId, adminId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `UPDATE organizations
           SET status = 'active', approved_at = NOW(), approved_by = $2, subscription_status = 'active'
           WHERE id = $1
           RETURNING *`,
          [orgId, adminId]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG approveOrganization failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('organizations')
      .update({
        status: 'active',
        approved_at: new Date().toISOString(),
        approved_by: adminId,
        subscription_status: 'active'
      })
      .eq('id', orgId)
      .select()
      .single();

    if (error) throw error;

    // TODO: Envoyer un email É  l'organisation pour l'informer de l'approbation

    return data;
  },

  // Rejeter une organisation
  async rejectOrganization(orgId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `UPDATE organizations SET status = 'rejected' WHERE id = $1 RETURNING *`,
          [orgId]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG rejectOrganization failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('organizations')
      .update({ status: 'rejected' })
      .eq('id', orgId)
      .select()
      .single();

    if (error) throw error;

    // TODO: Envoyer un email É  l'organisation pour l'informer du rejet

    return data;
  },

  // Suspendre une organisation
  async suspendOrganization(orgId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `UPDATE organizations SET status = 'suspended' WHERE id = $1 RETURNING *`,
          [orgId]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG suspendOrganization failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('organizations')
      .update({ status: 'suspended' })
      .eq('id', orgId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // RÉ©activer une organisation
  async reactivateOrganization(orgId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `UPDATE organizations SET status = 'active' WHERE id = $1 RETURNING *`,
          [orgId]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG reactivateOrganization failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('organizations')
      .update({ status: 'active' })
      .eq('id', orgId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Bannir un étudiant
  async banStudent(studentId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `UPDATE students SET status = 'banned' WHERE id = $1 RETURNING *`,
          [studentId]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG banStudent failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('students')
      .update({ status: 'banned' })
      .eq('id', studentId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Réactiver un étudiant
  async reactivateStudent(studentId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `UPDATE students SET status = 'active' WHERE id = $1 RETURNING *`,
          [studentId]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG reactivateStudent failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('students')
      .update({ status: 'active' })
      .eq('id', studentId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer les notifications non lues
  async getUnreadNotifications() {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT n.*, to_jsonb(o) - 'password' - 'password_hash' AS organizations
           FROM admin_notifications n
           LEFT JOIN organizations o ON o.id = n.organization_id
           WHERE n.read = false
           ORDER BY n.created_at DESC`
        );
        return rows;
      } catch (pgError) {
        console.warn('PG getUnreadNotifications failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('admin_notifications')
      .select('*')
      .eq('read', false)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Enrich with organization data if organization_id exists
    const enriched = await Promise.all(data.map(async (notification) => {
      let organizations = null;
      if (notification.organization_id) {
        const orgRes = await supabase
          .from('organizations')
          .select('id, name, email, phone, created_at')
          .eq('id', notification.organization_id)
          .single();
        organizations = orgRes.data;
      }

      return {
        ...notification,
        organizations
      };
    }));

    return enriched;
  },

  // Marquer une notification comme lue
  async markNotificationAsRead(notificationId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `UPDATE admin_notifications SET read = true WHERE id = $1 RETURNING *`,
          [notificationId]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG markNotificationAsRead failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('admin_notifications')
      .update({ read: true })
      .eq('id', notificationId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer les statistiques globales
  async getGlobalStats() {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(`SELECT * FROM admin_dashboard_stats LIMIT 1`);
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG getGlobalStats failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('admin_dashboard_stats')
      .select('*')
      .single();

    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer les revenus par mois (basÉ© sur les organisations actives)
  async getMonthlyRevenue() {
    // RÉ©cupÉ©rer toutes les organisations actives avec leur date d'approbation
    let organizations = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT id, approved_at, status
           FROM organizations
           WHERE status = 'active' AND approved_at IS NOT NULL
           ORDER BY approved_at ASC`
        );
        organizations = rows;
      } catch (pgError) {
        console.warn('PG getMonthlyRevenue failed:', pgError.message);
      }
    }

    if (!organizations) {
      const { data: supaOrganizations, error } = await supabase
        .from('organizations')
        .select('id, approved_at, status')
        .eq('status', 'active')
        .not('approved_at', 'is', null)
        .order('approved_at', { ascending: true });

      if (error) throw error;
      organizations = supaOrganizations;
    }

    // Calculer les revenus pour les 6 derniers mois
    const now = new Date();
    const monthlyRevenue = [];

    for (let i = 5; i >= 0; i--) {
      const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = targetDate.toISOString().slice(0, 7); // YYYY-MM
      const monthName = targetDate.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });

      // Compter combien d'organisations É©taient actives ce mois-lÉ 
      const activeOrgs = organizations.filter(org => {
        const approvedDate = new Date(org.approved_at);
        return approvedDate <= new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0);
      }).length;

      monthlyRevenue.push({
        month: monthKey,
        label: monthName,
        organizations: activeOrgs,
        revenue: activeOrgs * 100 // 100‚¬ par organisation
      });
    }

    return monthlyRevenue;
  },

  // Supprimer une organisation
  async deleteOrganization(orgId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        await pgPool.query(`DELETE FROM students WHERE organization_id = $1`, [orgId]);
        const { rows } = await pgPool.query(
          `DELETE FROM organizations WHERE id = $1 RETURNING *`,
          [orgId]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG deleteOrganization failed:', pgError.message);
      }
    }

    // Supprimer d'abord tous les É©tudiants associÉ©s
    const { error: studentsError } = await supabase
      .from('students')
      .delete()
      .eq('organization_id', orgId);

    if (studentsError) throw studentsError;

    // Supprimer l'organisation
    const { data, error } = await supabase
      .from('organizations')
      .delete()
      .eq('id', orgId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Statistiques des clés API Mistral
  async getApiKeyStats() {
    const mistralApiKeysString = process.env.MISTRAL_API_KEYS || process.env.MISTRAL_API_KEY;
    const keys = mistralApiKeysString ? mistralApiKeysString.split(',').map(k => k.trim()) : [];

    // Simuler l'utilisation (puisque stocké en mémoire dans mistral.js)
    // Pour être 100% exact, on importerait getKeyStats de mistral.js
    // Mais ici on prépare la structure pour le Dashboard
    return {
      totalKeys: keys.length,
      activeKeys: keys.length, // À ajuster si on ajoute un check de santé
      provider: 'Mistral AI'
    };
  },

  // Récupérer l'utilisation de l'API Mistral
  async getMistralUsage() {
    // TODO: Implémenter la récupération de l'utilisation réelle de l'API Mistral
    // Cela nécessiterait soit un appel à l'API Mistral pour les statistiques,
    // soit un suivi interne des requêtes effectuées par clé.
    // Pour l'instant, retourne des données simulées.
    return {
      totalRequests: 12345,
      successfulRequests: 12000,
      failedRequests: 345,
      tokensUsed: 5678901,
      costEstimate: 56.78, // Exemple de coût en euros
      lastUpdated: new Date().toISOString()
    };
  },

  // Récupérer les transactions récentes
  async getRecentTransactions(limit = 10) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT p.*, json_build_object('name', o.name, 'avatar_url', o.avatar_url) AS organization
           FROM payments p
           LEFT JOIN organizations o ON o.id = p.organization_id
           ORDER BY p.created_at DESC
           LIMIT $1`,
          [limit]
        );
        return rows;
      } catch (pgError) {
        console.warn('PG getRecentTransactions failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;

    // Enrich with organization data
    const enriched = await Promise.all(data.map(async (payment) => {
      let organization = null;
      if (payment.organization_id) {
        const orgRes = await supabase
          .from('organizations')
          .select('name, avatar_url')
          .eq('id', payment.organization_id)
          .single();
        organization = orgRes.data;
      }

      return {
        ...payment,
        organization
      };
    }));

    return enriched;
  },

  // Métriques financières avancées
  async getFinancialMetrics() {
    let payments = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(`SELECT amount, status, paid_at FROM payments`);
        payments = rows;
      } catch (pgError) {
        console.warn('PG getFinancialMetrics failed:', pgError.message);
      }
    }

    if (!payments) {
      const { data: supaPayments, error } = await supabase
        .from('payments')
        .select('amount, status, paid_at');

      if (error) throw error;
      payments = supaPayments;
    }

    const completed = payments.filter(p => p.status === 'completed');
    const totalRevenue = completed.reduce((sum, p) => sum + parseFloat(p.amount), 0);

    // Calculer la croissance (comparaison mois M vs M-1)
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const thisMonthRevenue = completed
      .filter(p => new Date(p.paid_at) >= thisMonthStart)
      .reduce((sum, p) => sum + parseFloat(p.amount), 0);

    const lastMonthRevenue = completed
      .filter(p => {
        const d = new Date(p.paid_at);
        return d >= lastMonthStart && d <= lastMonthEnd;
      })
      .reduce((sum, p) => sum + parseFloat(p.amount), 0);

    const growth = lastMonthRevenue === 0 ? 100 : ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100;

    return {
      totalRevenue,
      thisMonthRevenue,
      lastMonthRevenue,
      growth: growth.toFixed(1),
      arpu: completed.length > 0 ? (totalRevenue / completed.length).toFixed(2) : 0, // ARPU simplifié ici
      ltv: 1200, // Estimation arbitraire LTV
      churn: 1.2  // Taux de désabonnement simulé
    };
  },

  // Récupérer les paramètres système
  async getSystemSettings() {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(`SELECT * FROM system_settings LIMIT 1`);
        if (!rows[0]) {
          return {
            maintenance_mode: false,
            commission_rate: 15,
            ai_temperature: 0.7,
            max_students_per_org: 500,
            announcement_message: ''
          };
        }
        return rows[0];
      } catch (pgError) {
        console.warn('PG getSystemSettings failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('system_settings')
      .select('*')
      .single();

    // If no settings exist yet, return defaults
    if (error && error.code === 'PGRST116') {
      return {
        maintenance_mode: false,
        commission_rate: 15,
        ai_temperature: 0.7,
        max_students_per_org: 500,
        announcement_message: ''
      };
    }

    if (error) throw error;
    return data;
  },

  // Mettre à jour les paramètres système
  async updateSystemSettings(settings) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows: existingRows } = await pgPool.query(`SELECT id FROM system_settings LIMIT 1`);

        if (existingRows[0]) {
          const { rows } = await pgPool.query(
            `UPDATE system_settings
             SET maintenance_mode = $1,
                 commission_rate = $2,
                 ai_temperature = $3,
                 max_students_per_org = $4,
                 announcement_message = $5,
                 updated_at = NOW()
             WHERE id = $6
             RETURNING *`,
            [
              settings.maintenanceMode,
              settings.commissionRate,
              settings.aiTemperature,
              settings.maxStudentsPerOrg,
              settings.globalAnnouncement,
              existingRows[0].id
            ]
          );
          return rows[0];
        }

        const { rows } = await pgPool.query(
          `INSERT INTO system_settings (maintenance_mode, commission_rate, ai_temperature, max_students_per_org, announcement_message)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [
            settings.maintenanceMode,
            settings.commissionRate,
            settings.aiTemperature,
            settings.maxStudentsPerOrg,
            settings.globalAnnouncement
          ]
        );
        return rows[0];
      } catch (pgError) {
        console.warn('PG updateSystemSettings failed:', pgError.message);
      }
    }

    // Check if row exists
    const { data: existing, error: fetchError } = await supabase.from('system_settings').select('id').maybeSingle();

    if (fetchError) throw fetchError;

    if (existing) {
      const { data, error } = await supabase
        .from('system_settings')
        .update({
          maintenance_mode: settings.maintenanceMode,
          commission_rate: settings.commissionRate,
          ai_temperature: settings.aiTemperature,
          max_students_per_org: settings.maxStudentsPerOrg,
          announcement_message: settings.globalAnnouncement,
          updated_at: new Date().toISOString()
        })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } else {
      const { data, error } = await supabase
        .from('system_settings')
        .insert({
          maintenance_mode: settings.maintenanceMode,
          commission_rate: settings.commissionRate,
          ai_temperature: settings.aiTemperature,
          max_students_per_org: settings.maxStudentsPerOrg,
          announcement_message: settings.globalAnnouncement
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  }

};
