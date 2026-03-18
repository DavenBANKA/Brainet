import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import bcrypt from 'bcrypt';

const ensurePostgres = () => {
  if (!isPostgresConfigured() || !pgPool) {
    throw new Error('PostgreSQL non configure');
  }
};

const defaultSystemSettings = {
  maintenance_mode: false,
  commission_rate: 15,
  ai_temperature: 0.7,
  max_students_per_org: 500,
  announcement_message: ''
};

export const superAdminService = {
  async createSuperAdmin(adminData) {
    ensurePostgres();

    const { name, email, password, role } = adminData;
    const passwordHash = await bcrypt.hash(password, 10);

    const { rows } = await pgPool.query(
      `INSERT INTO super_admins (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, email, passwordHash, role || 'admin']
    );

    return rows[0];
  },

  async getAllAdmins() {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `SELECT id, name, email, created_at FROM super_admins ORDER BY created_at DESC`
    );
    return rows;
  },

  async deleteAdmin(adminId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `DELETE FROM super_admins WHERE id = $1 RETURNING *`,
      [adminId]
    );
    return rows[0] || null;
  },

  async getSuperAdminByEmail(email) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `SELECT * FROM super_admins WHERE email = $1 LIMIT 1`,
      [email]
    );
    return rows[0] || null;
  },

  async verifyPassword(admin, password) {
    return bcrypt.compare(password, admin.password_hash);
  },

  async getAllOrganizations(status = null) {
    ensurePostgres();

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
  },

  async approveOrganization(orgId, adminId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `UPDATE organizations
       SET status = 'active', approved_at = NOW(), approved_by = $2, subscription_status = 'active'
       WHERE id = $1
       RETURNING *`,
      [orgId, adminId]
    );

    return rows[0] || null;
  },

  async rejectOrganization(orgId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `UPDATE organizations SET status = 'rejected' WHERE id = $1 RETURNING *`,
      [orgId]
    );

    return rows[0] || null;
  },

  async suspendOrganization(orgId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `UPDATE organizations SET status = 'suspended' WHERE id = $1 RETURNING *`,
      [orgId]
    );

    return rows[0] || null;
  },

  async reactivateOrganization(orgId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `UPDATE organizations SET status = 'active' WHERE id = $1 RETURNING *`,
      [orgId]
    );

    return rows[0] || null;
  },

  async banStudent(studentId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `UPDATE students SET status = 'banned' WHERE id = $1 RETURNING *`,
      [studentId]
    );

    return rows[0] || null;
  },

  async reactivateStudent(studentId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `UPDATE students SET status = 'active' WHERE id = $1 RETURNING *`,
      [studentId]
    );

    return rows[0] || null;
  },

  async getUnreadNotifications() {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `SELECT n.*, to_jsonb(o) - 'password' - 'password_hash' AS organizations
       FROM admin_notifications n
       LEFT JOIN organizations o ON o.id = n.organization_id
       WHERE n.read = false
       ORDER BY n.created_at DESC`
    );

    return rows;
  },

  async markNotificationAsRead(notificationId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `UPDATE admin_notifications SET read = true WHERE id = $1 RETURNING *`,
      [notificationId]
    );

    return rows[0] || null;
  },

  async getGlobalStats() {
    ensurePostgres();

    const { rows } = await pgPool.query(`SELECT * FROM admin_dashboard_stats LIMIT 1`);
    return rows[0] || null;
  },

  async getMonthlyRevenue() {
    ensurePostgres();

    const { rows: organizations } = await pgPool.query(
      `SELECT id, approved_at, status
       FROM organizations
       WHERE status = 'active' AND approved_at IS NOT NULL
       ORDER BY approved_at ASC`
    );

    const now = new Date();
    const monthlyRevenue = [];

    for (let i = 5; i >= 0; i--) {
      const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = targetDate.toISOString().slice(0, 7);
      const monthName = targetDate.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });

      const activeOrgs = organizations.filter(org => {
        const approvedDate = new Date(org.approved_at);
        return approvedDate <= new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0);
      }).length;

      monthlyRevenue.push({
        month: monthKey,
        label: monthName,
        organizations: activeOrgs,
        revenue: activeOrgs * 100
      });
    }

    return monthlyRevenue;
  },

  async deleteOrganization(orgId) {
    ensurePostgres();

    await pgPool.query(`DELETE FROM students WHERE organization_id = $1`, [orgId]);
    const { rows } = await pgPool.query(
      `DELETE FROM organizations WHERE id = $1 RETURNING *`,
      [orgId]
    );

    return rows[0] || null;
  },

  async getApiKeyStats() {
    const mistralApiKeysString = process.env.MISTRAL_API_KEYS || process.env.MISTRAL_API_KEY;
    const keys = mistralApiKeysString ? mistralApiKeysString.split(',').map(k => k.trim()) : [];

    return {
      totalKeys: keys.length,
      activeKeys: keys.length,
      provider: 'Mistral AI'
    };
  },

  async getMistralUsage() {
    return {
      totalRequests: 12345,
      successfulRequests: 12000,
      failedRequests: 345,
      tokensUsed: 5678901,
      costEstimate: 56.78,
      lastUpdated: new Date().toISOString()
    };
  },

  async getRecentTransactions(limit = 10) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `SELECT p.*, json_build_object('name', o.name, 'avatar_url', o.avatar_url) AS organization
       FROM payments p
       LEFT JOIN organizations o ON o.id = p.organization_id
       ORDER BY p.created_at DESC
       LIMIT $1`,
      [limit]
    );

    return rows;
  },

  async getFinancialMetrics() {
    ensurePostgres();

    const { rows: payments } = await pgPool.query(`SELECT amount, status, paid_at FROM payments`);

    const completed = payments.filter(p => p.status === 'completed');
    const totalRevenue = completed.reduce((sum, p) => sum + parseFloat(p.amount), 0);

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
      arpu: completed.length > 0 ? (totalRevenue / completed.length).toFixed(2) : 0,
      ltv: 1200,
      churn: 1.2
    };
  },

  async getSystemSettings() {
    ensurePostgres();

    const { rows } = await pgPool.query(`SELECT * FROM system_settings LIMIT 1`);
    return rows[0] || defaultSystemSettings;
  },

  async updateSystemSettings(settings) {
    ensurePostgres();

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
  }
};
