const fs = require('fs');

console.log('🔧 Correction complète de la syntaxe...\n');

function completeSyntaxFix() {
  try {
    const dashboardPath = 'src/pages/Dashboard.js';
    let content = fs.readFileSync(dashboardPath, 'utf8');
    
    console.log('📋 Analyse du fichier...');
    
    // Corrections spécifiques
    let corrections = 0;
    
    // 1. Corriger les fragments React mal formés
    if (content.includes('return (\n    <>\n      <div className="fb-dashboard-container">')) {
      console.log('✅ Structure principale correcte');
    } else {
      // Corriger la structure principale
      content = content.replace(
        /return \(\s*<>\s*<div className="fb-dashboard-container">/,
        'return (\n    <>\n      <div className="fb-dashboard-container">'
      );
      corrections++;
    }
    
    // 2. Vérifier la fermeture du loading return
    if (!content.includes('if (loading) {\n    return (')) {
      content = content.replace(
        /if \(loading\) \{\s*return \(/,
        'if (loading) {\n    return ('
      );
      corrections++;
    }
    
    // 3. Sauvegarder si des corrections ont été faites
    if (corrections > 0) {
      fs.writeFileSync(dashboardPath, content);
      console.log(`✅ ${corrections} corrections appliquées`);
    } else {
      console.log('✅ Aucune correction nécessaire');
    }
    
    // Vérification finale
    const finalContent = fs.readFileSync(dashboardPath, 'utf8');
    const hasValidStructure = finalContent.includes('return (\n    <>') && 
                             finalContent.includes('</>\n  );');
    
    console.log('\n📊 VÉRIFICATION FINALE:');
    console.log(`✅ Structure JSX valide: ${hasValidStructure ? 'OUI' : 'NON'}`);
    
    if (hasValidStructure) {
      console.log('\n🎉 SYNTAXE CORRIGÉE !');
      console.log('🚀 Testez avec: cd frontend && npm start');
    } else {
      console.log('\n⚠️  Problèmes persistants détectés');
    }
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

completeSyntaxFix();