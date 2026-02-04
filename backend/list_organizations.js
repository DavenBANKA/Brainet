import { supabase } from './src/config/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

async function listOrganizations() {
  try {
    console.log('ðŸ“‹ Liste des organisations\n');

    const { data: organizations, error } = await supabase
      .from('organizations')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.log('Œ Erreur:', error.message);
      process.exit(1);
    }

    if (!organizations || organizations.length === 0) {
      console.log('„¹ï¸  Aucune organisation trouvÉ©e');
      process.exit(0);
    }

    console.log(`Total: ${organizations.length} organisation(s)\n`);

    organizations.forEach((org, index) => {
      console.log(`${index + 1}. ${org.name}`);
      console.log(`   - ID: ${org.id}`);
      console.log(`   - Email: ${org.email}`);
      console.log(`   - Statut: ${org.status}`);
      console.log(`   - Code d'accÉ¨s: ${org.access_code || 'Non gÉ©nÉ©rÉ©'}`);
      console.log(`   - TÉ©lÉ©phone: ${org.phone || 'Non renseignÉ©'}`);
      console.log(`   - CrÉ©É© le: ${new Date(org.created_at).toLocaleString('fr-FR')}`);
      
      if (org.status === 'pending') {
        console.log(`   š ï¸  En attente d'approbation`);
      } else if (org.status === 'active') {
        console.log(`   œ… Actif`);
      } else if (org.status === 'rejected') {
        console.log(`   Œ RejetÉ©`);
      } else if (org.status === 'suspended') {
        console.log(`   ðŸš« Suspendu`);
      }
      
      console.log('');
    });

    console.log('\nðŸ’¡ Pour corriger le mot de passe d\'une organisation:');
    console.log('   node fix_organization_password.js <email> <nouveau_mot_de_passe>');

  } catch (error) {
    console.error('Œ Erreur:', error.message);
    process.exit(1);
  }
}

listOrganizations();
