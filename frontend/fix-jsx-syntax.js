const fs = require('fs');

console.log('🔧 Vérification de la syntaxe JSX...\n');

function checkJsxSyntax() {
  try {
    const dashboardPath = 'src/pages/Dashboard.js';
    const content = fs.readFileSync(dashboardPath, 'utf8');
    
    console.log('📋 Vérification du Dashboard.js...');
    
    // Vérifier la structure JSX
    const hasFragment = content.includes('return (\n    <>');
    const hasClosingFragment = content.includes('</>\n  );');
    const hasModal = content.includes('<AppInstallModal');
    const hasImport = content.includes('import AppInstallModal');
    
    console.log(`✅ Fragment React ouvert: ${hasFragment ? 'OUI' : 'NON'}`);
    console.log(`✅ Fragment React fermé: ${hasClosingFragment ? 'OUI' : 'NON'}`);
    console.log(`✅ Modal présent: ${hasModal ? 'OUI' : 'NON'}`);
    console.log(`✅ Import modal: ${hasImport ? 'OUI' : 'NON'}`);
    
    // Compter les balises ouvertes et fermées
    const openTags = (content.match(/<[^/][^>]*>/g) || []).length;
    const closeTags = (content.match(/<\/[^>]*>/g) || []).length;
    const selfClosingTags = (content.match(/<[^>]*\/>/g) || []).length;
    
    console.log(`\n📊 Analyse des balises:`);
    console.log(`   Balises ouvertes: ${openTags}`);
    console.log(`   Balises fermées: ${closeTags}`);
    console.log(`   Balises auto-fermantes: ${selfClosingTags}`);
    
    // Vérifier l'équilibre
    const expectedClosed = openTags - selfClosingTags;
    const balanced = closeTags === expectedClosed;
    
    console.log(`   Équilibre: ${balanced ? '✅ OUI' : '❌ NON'}`);
    
    if (hasFragment && hasClosingFragment && hasModal && hasImport && balanced) {
      console.log('\n🎉 SYNTAXE JSX CORRECTE !');
      console.log('✅ Le Dashboard devrait compiler sans erreur');
      console.log('✅ Le modal est correctement intégré');
      console.log('✅ Structure JSX valide');
    } else {
      console.log('\n⚠️  PROBLÈMES DÉTECTÉS:');
      if (!hasFragment) console.log('❌ Fragment React manquant au début');
      if (!hasClosingFragment) console.log('❌ Fragment React manquant à la fin');
      if (!hasModal) console.log('❌ Modal manquant');
      if (!hasImport) console.log('❌ Import modal manquant');
      if (!balanced) console.log('❌ Balises JSX déséquilibrées');
    }
    
    console.log('\n📋 POUR TESTER:');
    console.log('1. cd frontend');
    console.log('2. npm start');
    console.log('3. Vérifier que la compilation réussit');
    console.log('4. Aller au dashboard');
    console.log('5. Cliquer sur "Installer l\'App"');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

checkJsxSyntax();