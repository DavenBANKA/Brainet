import { supabase } from '../config/supabase.js';
import bcrypt from 'bcrypt';

export const organizationService = {
  // Créer une organisation (inscription entreprise)
  async createOrganization(orgData) {
    const { name, email, password, phone, address, siret } = orgData;

    // Vérifier si l'email existe déjà
    const { data: existing } = await supabase
      .from('organizations')
      .select('id')
      .eq('email', email)
      .single();

    if (existing) {
      throw new Error('Cet email est déjà utilisé');
    }

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(password, 10);

    // Créer l'organisation (le trigger générera automatiquement le code d'accès)
    const { data, error } = await supabase
      .from('organizations')
      .insert({
        name,
        email,
        password_hash: passwordHash,
        phone,
        address,
        siret,
        status: 'pending' // En attente d'approbation
      })
      .select()
      .single();

    if (error) throw error;

    return data;
  },

  // Récupérer une organisation par ID
  async getOrganization(orgId) {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', orgId)
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer une organisation par email
  async getOrganizationByEmail(email) {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('email', email)
      .single();

    if (error) return null;
    return data;
  },

  // Vérifier le mot de passe
  async verifyPassword(organization, password) {
    return await bcrypt.compare(password, organization.password_hash);
  },

  // Récupérer les étudiants d'une organisation
  async getOrganizationStudents(orgId) {
    const { data, error } = await supabase
      .from('students')
      .select(`
        id,
        first_name,
        last_name,
        email,
        registered_with_code,
        created_at,
        enrollments (
          id,
          current_day,
          status,
          created_at,
          courses (
            id,
            title
          )
        )
      `)
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  // Récupérer les statistiques d'une organisation
  async getOrganizationStats(orgId) {
    const { data, error } = await supabase
      .from('organization_stats')
      .select('*')
      .eq('organization_id', orgId)
      .single();

    if (error) throw error;
    return data;
  },

  // Générer un nouveau code d'accès
  async regenerateAccessCode(orgId) {
    // Appeler la fonction PostgreSQL pour générer un nouveau code
    const { data, error } = await supabase.rpc('generate_access_code');
    
    if (error) throw error;
    
    const newCode = data;

    // Mettre à jour l'organisation avec le nouveau code
    const { data: org, error: updateError } = await supabase
      .from('organizations')
      .update({ access_code: newCode })
      .eq('id', orgId)
      .select()
      .single();

    if (updateError) throw updateError;
    return org;
  },

  // Mettre à jour le profil de l'organisation
  async updateOrganization(orgId, updates) {
    const { data, error } = await supabase
      .from('organizations')
      .update(updates)
      .eq('id', orgId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};
