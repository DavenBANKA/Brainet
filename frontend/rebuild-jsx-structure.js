const fs = require('fs');

console.log('🔧 Reconstruction de la structure JSX...\n');

function rebuildJsxStructure() {
  try {
    const dashboardPath = 'src/pages/Dashboard.js';
    let content = fs.readFileSync(dashboardPath, 'utf8');
    
    console.log('📋 Analyse de la structure...');
    
    // Trouver le return principal
    const lines = content.split('\n');
    let mainReturnIndex = -1;
    let endReturnIndex = -1;
    
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim() === 'return (' && i > 200) { // Return principal après ligne 200
        mainReturnIndex = i;
        break;
      }
    }
    
    // Trouver la fermeture
    for (let i = lines.length - 1; i >= 0; i--) {
      if (lines[i].trim() === ');' && lines[i-1].trim() === '</>') {
        endReturnIndex = i;
        break;
      }
    }
    
    console.log(`Return principal trouvé à la ligne: ${mainReturnIndex + 1}`);
    console.log(`Fermeture trouvée à la ligne: ${endReturnIndex + 1}`);
    
    if (mainReturnIndex !== -1 && endReturnIndex !== -1) {
      // Vérifier que la structure est correcte
      const jsxContent = lines.slice(mainReturnIndex, endReturnIndex + 1);
      const hasFragment = jsxContent.some(line => line.includes('<>'));
      const hasCloseFragment = jsxContent.some(line => line.includes('</>'));
      const hasModal = jsxContent.some(line => line.includes('<AppInstallModal'));
      
      console.log(`Fragment ouvert: ${hasFragment}`);
      console.log(`Fragment fermé: ${hasCloseFragment}`);
      console.log(`Modal présent: ${hasModal}`);
      
      if (hasFragment && hasCloseFragment && hasModal) {
        console.log('✅ Structure JSX correcte');
        
        // Vérifier les parenthèses
        let openParens = 0;
        let closeParens = 0;
        
        jsxContent.forEach(line => {
          openParens += (line.match(/\(/g) || []).length;
          closeParens += (line.match(/\)/g) || []).length;
        });
        
        console.log(`Parenthèses ouvertes: ${openParens}`);
        console.log(`Parenthèses fermées: ${closeParens}`);
        
        if (openParens === closeParens) {
          console.log('✅ Parenthèses équilibrées');
          console.log('\n🎉 STRUCTURE JSX VALIDE !');
          console.log('🚀 Le fichier devrait compiler correctement');
        } else {
          console.log('❌ Parenthèses déséquilibrées');
          console.log('🔧 Correction nécessaire...');
        }
      } else {
        console.log('❌ Structure JSX incomplète');
      }
    } else {
      console.log('❌ Impossible de localiser la structure JSX');
    }
    
    console.log('\n📋 POUR TESTER:');
    console.log('cd frontend && npm start');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

rebuildJsxStructure();