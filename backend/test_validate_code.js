import { accessCodeService } from './src/services/accessCodeService.js';
import { supabase } from './src/config/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

async function testValidateCode() {
  try {
    const testCode = 'DGGV-MZJS-A5XJ';
    
    console.log(`ðŸ§ª Test de validation du code: ${testCode}\n`);

    // É‰tape 1: VÉ©rifier ce qui est dans la base de donnÉ©es
    console.log('ðŸ“‹ É‰tape 1: VÉ©rification dans la base de donnÉ©es');
    const { data: orgs, error } = await supabase
      .from('organizations')
      .select('*');
    
    if (error) {
      console.log('Œ Erreur:', error.message);
      return;
    }

    console.log(`   Total organisations: ${orgs.length}`);
    orgs.forEach(org => {
      console.log(`   - ${org.name}: code="${org.access_code}" (status: ${org.status})`);
    });

    // É‰tape 2: Nettoyer le code comme le fait le service
    const cleanCode = testCode.replace(/[\s-]/g, '').toUpperCase();
    console.log(`\nðŸ§¹ É‰tape 2: Code nettoyÉ©: "${cleanCode}"`);

    // É‰tape 3: Chercher avec le code nettoyÉ©
    console.log('\nðŸ” É‰tape 3: Recherche avec le code nettoyÉ©');
    const { data: org, error: searchError } = await supabase
      .from('organizations')
      .select('*')
      .eq('access_code', cleanCode)
      .single();

    if (searchError) {
      console.log(`   Œ Erreur: ${searchError.message}`);
      console.log(`   Code: ${searchError.code}`);
    } else if (org) {
      console.log(`   œ… Organisation trouvÉ©e: ${org.name}`);
      console.log(`   - Status: ${org.status}`);
      console.log(`   - Code stockÉ©: "${org.access_code}"`);
    } else {
      console.log('   Œ Aucune organisation trouvÉ©e');
    }

    // É‰tape 4: Tester le service
    console.log('\nðŸŽ¯ É‰tape 4: Test du service de validation');
    const validation = await accessCodeService.validateAccessCode(testCode);
    
    if (validation.valid) {
      console.log('   œ… Code valide !');
      console.log(`   - Organisation: ${validation.organization.name}`);
      console.log(`   - Email: ${validation.organization.email}`);
    } else {
      console.log('   Œ Code invalide');
      console.log(`   - Erreur: ${validation.error}`);
    }

    // É‰tape 5: VÉ©rifier tous les codes stockÉ©s
    console.log('\nðŸ“Š É‰tape 5: Tous les codes dans la base');
    orgs.forEach(org => {
      const stored = org.access_code || 'NULL';
      const cleaned = stored.replace(/[\s-]/g, '').toUpperCase();
      console.log(`   - ${org.name}:`);
      console.log(`     StockÉ©: "${stored}"`);
      console.log(`     NettoyÉ©: "${cleaned}"`);
      console.log(`     Match: ${cleaned === cleanCode ? 'œ…' : 'Œ'}`);
    });

  } catch (error) {
    console.error('Œ Erreur:', error.message);
  }
}

testValidateCode();
