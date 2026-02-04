import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { supabase } from './src/config/supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '.env') });

async function listPendingOrganizations() {
  try {
    console.log('\nðŸ“‹ Liste des organisations en attente d\'approbation:\n');

    const { data: orgs, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Œ Erreur:', error.message);
      process.exit(1);
    }

    if (!orgs || orgs.length === 0) {
      console.log('Aucune organisation en attente.\n');
      
      // Afficher toutes les organisations
      console.log('ðŸ“‹ Toutes les organisations:\n');
      const { data: allOrgs, error: allError } = await supabase
        .from('organizations')
        .select('*')
        .order('created_at', { ascending: false });

      if (allError) {
        console.error('Œ Erreur:', allError.message);
        process.exit(1);
      }

      if (!allOrgs || allOrgs.length === 0) {
        console.log('Aucune organisation trouvÉ©e.\n');
      } else {
        allOrgs.forEach((org, index) => {
          console.log(`${index + 1}. ${org.name}`);
          console.log(`   Email: ${org.email}`);
          console.log(`   Statut: ${org.status}`);
          console.log(`   Code d'accÉ¨s: ${org.access_code}`);
          console.log(`   CrÉ©É© le: ${new Date(org.created_at).toLocaleString()}`);
          console.log('');
        });
      }
      process.exit(0);
    }

    orgs.forEach((org, index) => {
      console.log(`${index + 1}. ${org.name}`);
      console.log(`   Email: ${org.email}`);
      console.log(`   TÉ©lÉ©phone: ${org.phone || 'N/A'}`);
      console.log(`   SIRET: ${org.siret || 'N/A'}`);
      console.log(`   CrÉ©É© le: ${new Date(org.created_at).toLocaleString()}`);
      console.log('');
    });

    console.log(`\nTotal: ${orgs.length} organisation(s) en attente\n`);
    console.log('Pour approuver une organisation, utilisez:');
    console.log('node approve_organization.js <email>\n');

  } catch (error) {
    console.error('Œ Erreur:', error.message);
    process.exit(1);
  }
}

listPendingOrganizations();
