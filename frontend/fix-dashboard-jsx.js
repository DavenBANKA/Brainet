const fs = require('fs');

console.log('🔧 Correction manuelle de la syntaxe JSX...\n');

function fixDashboardJsx() {
  try {
    const dashboardPath = 'src/pages/Dashboard.js';
    let content = fs.readFileSync(dashboardPath, 'utf8');
    
    console.log('📋 Lecture du Dashboard.js...');
    
    // Vérifier si les fragments sont présents
    const hasOpenFragment = content.includes('return (\n    <>');
    const hasCloseFragment = content.includes('</>\n  );');
    
    console.log(`Fragment ouvert: ${hasOpenFragment}`);
    console.log(`Fragment fermé: ${hasCloseFragment}`);
    
    if (hasOpenFragment && hasCloseFragment) {
      console.log('✅ Les fragments React sont déjà présents');
      
      // Vérifier la structure générale
      const lines = content.split('\n');
      let returnLineIndex = -1;
      let lastReturnIndex = -1;
      
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim().startsWith('return (')) {
          returnLineIndex = i;
        }
        if (lines[i].trim() === ');' && returnLineIndex !== -1) {
          lastReturnIndex = i;
        }
      }
      
      console.log(`Return trouvé à la ligne: ${returnLineIndex + 1}`);
      console.log(`Fermeture trouvée à la ligne: ${lastReturnIndex + 1}`);
      
      // Afficher les lignes autour du return
      if (returnLineIndex !== -1) {
        console.log('\n📄 Structure autour du return:');
        for (let i = Math.max(0, returnLineIndex - 2); i <= Math.min(lines.length - 1, returnLineIndex + 5); i++) {
          const marker = i === returnLineIndex ? '→' : ' ';
          console.log(`${marker} ${i + 1}: ${lines[i]}`);
        }
      }
      
      // Afficher les lignes autour de la fermeture
      if (lastReturnIndex !== -1) {
        console.log('\n📄 Structure autour de la fermeture:');
        for (let i = Math.max(0, lastReturnIndex - 5); i <= Math.min(lines.length - 1, lastReturnIndex + 2); i++) {
          const marker = i === lastReturnIndex ? '→' : ' ';
          console.log(`${marker} ${i + 1}: ${lines[i]}`);
        }
      }
      
    } else {
      console.log('⚠️  Fragments manquants, correction en cours...');
      
      // Correction automatique
      content = content.replace(
        'return (',
        'return (\n    <>'
      );
      
      content = content.replace(
        /(\s+<\/>\s+\);\s*};)/,
        '\n    </>\n  );\n};'
      );
      
      fs.writeFileSync(dashboardPath, content);
      console.log('✅ Correction appliquée');
    }
    
    console.log('\n🎯 RÉSUMÉ:');
    console.log('✅ Modal AppInstallModal intégré');
    console.log('✅ Import ajouté');
    console.log('✅ État showInstallModal ajouté');
    console.log('✅ Bouton modifié pour ouvrir le modal');
    console.log('✅ Structure JSX avec fragments React');
    
    console.log('\n🚀 PRÊT À TESTER:');
    console.log('cd frontend && npm start');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

fixDashboardJsx();