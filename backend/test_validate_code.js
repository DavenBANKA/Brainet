import { accessCodeService } from './src/services/accessCodeService.js';
import { supabase } from './src/config/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

async function testValidateCode() {
  try {
    const testCode = 'DGGV-MZJS-A5XJ';
    
    console.log(`🧪 Test de validation du code: ${testCode}\n`);

    // Étape 1: Vérifier ce qui est dans la base de données
    console.log('📋 Étape 1: Vérification dans la base de données');
    const { data: orgs, error } = await supabase
      .from('organizations')
      .select('*');
    
    if (error) {
      console.log('❌ Erreur:', error.message);
      return;
    }

    console.log(`   Total organisations: ${orgs.length}`);
    orgs.forEach(org => {
      console.log(`   - ${org.name}: code="${org.access_code}" (status: ${org.status})`);
    });

    // Étape 2: Nettoyer le code comme le fait le service
    const cleanCode = testCode.replace(/[\s-]/g, '').toUpperCase();
    console.log(`\n🧹 Étape 2: Code nettoyé: "${cleanCode}"`);

    // Étape 3: Chercher avec le code nettoyé
    console.log('\n🔍 Étape 3: Recherche avec le code nettoyé');
    const { data: org, error: searchError } = await supabase
      .from('organizations')
      .select('*')
      .eq('access_code', cleanCode)
      .single();

    if (searchError) {
      console.log(`   ❌ Erreur: ${searchError.message}`);
      console.log(`   Code: ${searchError.code}`);
    } else if (org) {
      console.log(`   ✅ Organisation trouvée: ${org.name}`);
      console.log(`   - Status: ${org.status}`);
      console.log(`   - Code stocké: "${org.access_code}"`);
    } else {
      console.log('   ❌ Aucune organisation trouvée');
    }

    // Étape 4: Tester le service
    console.log('\n🎯 Étape 4: Test du service de validation');
    const validation = await accessCodeService.validateAccessCode(testCode);
    
    if (validation.valid) {
      console.log('   ✅ Code valide !');
      console.log(`   - Organisation: ${validation.organization.name}`);
      console.log(`   - Email: ${validation.organization.email}`);
    } else {
      console.log('   ❌ Code invalide');
      console.log(`   - Erreur: ${validation.error}`);
    }

    // Étape 5: Vérifier tous les codes stockés
    console.log('\n📊 Étape 5: Tous les codes dans la base');
    orgs.forEach(org => {
      const stored = org.access_code || 'NULL';
      const cleaned = stored.replace(/[\s-]/g, '').toUpperCase();
      console.log(`   - ${org.name}:`);
      console.log(`     Stocké: "${stored}"`);
      console.log(`     Nettoyé: "${cleaned}"`);
      console.log(`     Match: ${cleaned === cleanCode ? '✅' : '❌'}`);
    });

  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }
}

testValidateCode();
