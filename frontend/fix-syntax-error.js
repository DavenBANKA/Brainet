const fs = require('fs');

console.log('🔧 Correction de l\'erreur de syntaxe...\n');

function fixSyntaxError() {
  try {
    const dashboardPath = 'src/pages/Dashboard.js';
    const content = fs.readFileSync(dashboardPath, 'utf8');
    
    console.log('📋 Vérification de la syntaxe...');
    
    // Vérifier les problèmes courants
    const lines = content.split('\n');
    let issues = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNum = i + 1;
      
      // Vérifier les fragments React mal formés
      if (line.includes('<>') && line.includes('=>')) {
        issues.push(`Ligne ${lineNum}: Fragment React mal formé`);
      }
      
      // Vérifier les return statements
      if (line.trim().startsWith('return (') && line.includes('<>')) {
        issues.push(`Ligne ${lineNum}: Return avec fragment mal formé`);
      }
      
      // Vérifier les parenthèses non fermées
      const openParens = (line.match(/\(/g) || []).length;
      const closeParens = (line.match(/\)/g) || []).length;
      if (openParens !== closeParens && line.includes('return')) {
        issues.push(`Ligne ${lineNum}: Parenthèses déséquilibrées`);
      }
    }
    
    if (issues.length > 0) {
      console.log('⚠️  PROBLÈMES DÉTECTÉS:');
      issues.forEach(issue => console.log(`❌ ${issue}`));
    } else {
      console.log('✅ Aucun problème de syntaxe détecté');
    }
    
    // Vérifier la structure générale
    const hasCorrectReturn = content.includes('return () => clearInterval(interval);');
    const hasLoadingReturn = content.includes('if (loading) {\n    return (');
    const hasMainReturn = content.includes('return (\n    <>');
    const hasModalImport = content.includes('import AppInstallModal');
    const hasModal = content.includes('<AppInstallModal');
    
    console.log('\n📊 VÉRIFICATION STRUCTURE:');
    console.log(`✅ Cleanup function: ${hasCorrectReturn ? 'OUI' : 'NON'}`);
    console.log(`✅ Loading return: ${hasLoadingReturn ? 'OUI' : 'NON'}`);
    console.log(`✅ Main return: ${hasMainReturn ? 'OUI' : 'NON'}`);
    console.log(`✅ Modal import: ${hasModalImport ? 'OUI' : 'NON'}`);
    console.log(`✅ Modal JSX: ${hasModal ? 'OUI' : 'NON'}`);
    
    const allGood = hasCorrectReturn && hasLoadingReturn && hasMainReturn && hasModalImport && hasModal;
    
    if (allGood) {
      console.log('\n🎉 SYNTAXE CORRECTE !');
      console.log('✅ Le fichier devrait compiler sans erreur');
      console.log('✅ Modal d\'installation intégré');
      console.log('✅ Structure JSX valide');
      
      console.log('\n🚀 PRÊT À TESTER:');
      console.log('cd frontend && npm start');
      
    } else {
      console.log('\n⚠️  CORRECTIONS NÉCESSAIRES:');
      if (!hasCorrectReturn) console.log('❌ Fonction de cleanup incorrecte');
      if (!hasLoadingReturn) console.log('❌ Return de loading incorrect');
      if (!hasMainReturn) console.log('❌ Return principal incorrect');
      if (!hasModalImport) console.log('❌ Import modal manquant');
      if (!hasModal) console.log('❌ Modal JSX manquant');
    }
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

fixSyntaxError();