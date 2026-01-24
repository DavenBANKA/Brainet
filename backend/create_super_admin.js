import bcrypt from 'bcrypt';
import { supabase } from './src/config/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Script pour créer le premier super admin
 * Usage: node create_super_admin.js
 */

async function createSuperAdmin() {
  try {
    console.log('🔐 Création du super admin...');

    // Informations du super admin
    const adminData = {
      name: 'Super Admin',
      email: 'lionesspretty7@gmail.com',
      password: 'malikapretty7'
    };

    // Vérifier si le super admin existe déjà
    const { data: existing } = await supabase
      .from('super_admins')
      .select('id')
      .eq('email', adminData.email)
      .single();

    if (existing) {
      console.log('⚠️  Un super admin avec cet email existe déjà');
      return;
    }

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(adminData.password, 10);

    // Créer le super admin
    const { data, error } = await supabase
      .from('super_admins')
      .insert({
        name: adminData.name,
        email: adminData.email,
        password_hash: passwordHash
      })
      .select()
      .single();

    if (error) throw error;

    console.log('✅ Super admin créé avec succès !');
    console.log('📧 Email:', adminData.email);
    console.log('🔑 Mot de passe:', adminData.password);
    console.log('⚠️  IMPORTANT: Changez ce mot de passe en production !');
    console.log('');
    console.log('Vous pouvez maintenant vous connecter sur:');
    console.log('POST http://localhost:3000/api/admin/login');
    console.log('');
    console.log('Body:');
    console.log(JSON.stringify({
      email: adminData.email,
      password: adminData.password
    }, null, 2));

  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }
}

createSuperAdmin();
