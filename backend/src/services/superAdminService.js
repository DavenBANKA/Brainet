import { supabase } from '../config/supabase.js';
import bcrypt from 'bcrypt';

export const superAdminService = {
  // Créer un super admin
  async createSuperAdmin(adminData) {
    const { name, email, password } = adminData;

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(password, 10);

    const { data, error } = await supabase
      .from('super_admins')
      .insert({
        name,
        email,
        password_hash: passwordHash
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer un super admin par email
  async getSuperAdminByEmail(email) {
    const { data, error } = await supabase
      .from('super_admins')
      .select('*')
      .eq('email', email)
      .single();

    if (error) return null;
    return data;
  },

  // Vérifier le mot de passe
  async verifyPassword(admin, password) {
    return await bcrypt.compare(password, admin.password_hash);
  },

  // Récupérer toutes les organisations
  async getAllOrganizations(status = null) {
    let query = supabase
      .from('organizations')
      .select('*')
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  // Approuver une organisation
  async approveOrganization(orgId, adminId) {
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

    // TODO: Envoyer un email à l'organisation pour l'informer de l'approbation

    return data;
  },

  // Rejeter une organisation
  async rejectOrganization(orgId) {
    const { data, error } = await supabase
      .from('organizations')
      .update({ status: 'rejected' })
      .eq('id', orgId)
      .select()
      .single();

    if (error) throw error;

    // TODO: Envoyer un email à l'organisation pour l'informer du rejet

    return data;
  },

  // Suspendre une organisation
  async suspendOrganization(orgId) {
    const { data, error } = await supabase
      .from('organizations')
      .update({ status: 'suspended' })
      .eq('id', orgId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Réactiver une organisation
  async reactivateOrganization(orgId) {
    const { data, error } = await supabase
      .from('organizations')
      .update({ status: 'active' })
      .eq('id', orgId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer les notifications non lues
  async getUnreadNotifications() {
    const { data, error } = await supabase
      .from('admin_notifications')
      .select(`
        *,
        organizations (
          id,
          name,
          email,
          phone,
          created_at
        )
      `)
      .eq('read', false)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  // Marquer une notification comme lue
  async markNotificationAsRead(notificationId) {
    const { data, error } = await supabase
      .from('admin_notifications')
      .update({ read: true })
      .eq('id', notificationId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer les statistiques globales
  async getGlobalStats() {
    const { data, error } = await supabase
      .from('admin_dashboard_stats')
      .select('*')
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer les revenus par mois (basé sur les organisations actives)
  async getMonthlyRevenue() {
    // Récupérer toutes les organisations actives avec leur date d'approbation
    const { data: organizations, error } = await supabase
      .from('organizations')
      .select('id, approved_at, status')
      .eq('status', 'active')
      .not('approved_at', 'is', null)
      .order('approved_at', { ascending: true });

    if (error) throw error;

    // Calculer les revenus pour les 6 derniers mois
    const now = new Date();
    const monthlyRevenue = [];

    for (let i = 5; i >= 0; i--) {
      const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = targetDate.toISOString().slice(0, 7); // YYYY-MM
      const monthName = targetDate.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });

      // Compter combien d'organisations étaient actives ce mois-là
      const activeOrgs = organizations.filter(org => {
        const approvedDate = new Date(org.approved_at);
        return approvedDate <= new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0);
      }).length;

      monthlyRevenue.push({
        month: monthKey,
        label: monthName,
        organizations: activeOrgs,
        revenue: activeOrgs * 100 // 100€ par organisation
      });
    }

    return monthlyRevenue;
  },

  // Supprimer une organisation
  async deleteOrganization(orgId) {
    // Supprimer d'abord tous les étudiants associés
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
  }
};
