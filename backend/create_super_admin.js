import bcrypt from 'bcrypt';
import { supabase } from './src/config/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Script pour crÉ©er le premier super admin
 * Usage: node create_super_admin.js
 */

async function createSuperAdmin() {
  try {
    console.log('ðŸ” CrÉ©ation du super admin...');

    // Le compte initial réutilise la table historique super_admins.
    // Les identifiants ne doivent jamais être écrits dans le dépôt.
    const adminData = {
      name: process.env.ADMIN_BOOTSTRAP_NAME || 'Super Admin',
      email: process.env.ADMIN_BOOTSTRAP_EMAIL,
      password: process.env.ADMIN_BOOTSTRAP_PASSWORD
    };

    if (!adminData.email || !adminData.password || adminData.password.length < 12) {
      throw new Error('ADMIN_BOOTSTRAP_EMAIL et ADMIN_BOOTSTRAP_PASSWORD (12 caractères minimum) sont requis');
    }

    // VÉ©rifier si le super admin existe dÉ©jÉ
    const { data: existing } = await supabase
      .from('super_admins')
      .select('id')
      .eq('email', adminData.email)
      .single();

    if (existing) {
      console.log('š ï¸  Un super admin avec cet email existe dÉ©jÉ ');
      return;
    }

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(adminData.password, 10);

    // CrÉ©er le super admin
    const { data, error } = await supabase
      .from('super_admins')
      .insert({
        name: adminData.name,
        email: adminData.email,
        password_hash: passwordHash,
        role: 'super_admin',
        status: 'active'
      })
      .select()
      .single();

    if (error) throw error;

    console.log('œ… Super admin crÉ©É© avec succÉ¨s !');
    console.log('ðŸ“§ Email:', adminData.email);
    console.log('Le mot de passe fourni par variable d’environnement n’est pas affiché.');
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
    console.error('Œ Erreur:', error.message);
  }
}

createSuperAdmin();
