import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { supabase } from './src/config/supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '.env') });

async function approveOrganization() {
  try {
    // Demander l'email de l'organisation
    const email = process.argv[2];
    
    if (!email) {
      console.log('Usage: node approve_organization.js <email>');
      console.log('Exemple: node approve_organization.js test@entreprise.com');
      process.exit(1);
    }

    console.log(`\nRecherche de l'organisation avec l'email: ${email}...`);

    // RÉ©cupÉ©rer l'organisation
    const { data: org, error: orgError } = await supabase
      .from('organizations')
      .select('*')
      .eq('email', email)
      .single();

    if (orgError || !org) {
      console.error('Œ Organisation non trouvÉ©e');
      process.exit(1);
    }

    console.log(`\nœ… Organisation trouvÉ©e:`);
    console.log(`   - Nom: ${org.name}`);
    console.log(`   - Email: ${org.email}`);
    console.log(`   - Statut actuel: ${org.status}`);
    console.log(`   - Code d'accÉ¨s: ${org.access_code}`);

    if (org.status === 'approved') {
      console.log('\nš ï¸  Cette organisation est dÉ©jÉ  approuvÉ©e!');
      process.exit(0);
    }

    // Approuver l'organisation
    const { data: updated, error: updateError } = await supabase
      .from('organizations')
      .update({ status: 'approved' })
      .eq('id', org.id)
      .select()
      .single();

    if (updateError) {
      console.error('Œ Erreur lors de l\'approbation:', updateError.message);
      process.exit(1);
    }

    console.log('\nœ… Organisation approuvÉ©e avec succÉ¨s!');
    console.log('\nVous pouvez maintenant vous connecter avec:');
    console.log(`   - Email: ${updated.email}`);
    console.log(`   - Mot de passe: [celui que vous avez choisi]`);
    console.log(`   - Code d'accÉ¨s pour les É©tudiants: ${updated.access_code}`);

  } catch (error) {
    console.error('Œ Erreur:', error.message);
    process.exit(1);
  }
}

approveOrganization();
