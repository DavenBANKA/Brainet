const fs = require('fs');

console.log('🔍 Recherche de l\'erreur JSX...\n');

function findJsxError() {
  try {
    const dashboardPath = 'src/pages/Dashboard.js';
    const content = fs.readFileSync(dashboardPath, 'utf8');
    const lines = content.split('\n');
    
    console.log('📋 Analyse des balises JSX...');
    
    let stack = [];
    let errors = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNum = i + 1;
      
      // Ignorer les commentaires
      if (line.trim().startsWith('//') || line.trim().startsWith('/*')) {
        continue;
      }
      
      // Chercher les balises ouvrantes
      const openTags = line.match(/<([a-zA-Z][a-zA-Z0-9]*)[^>]*(?<!\/)\>/g);
      if (openTags) {
        openTags.forEach(tag => {
          const tagName = tag.match(/<([a-zA-Z][a-zA-Z0-9]*)/)[1];
          stack.push({ tag: tagName, line: lineNum, fullTag: tag });
        });
      }
      
      // Chercher les balises fermantes
      const closeTags = line.match(/<\/([a-zA-Z][a-zA-Z0-9]*)\>/g);
      if (closeTags) {
        closeTags.forEach(closeTag => {
          const tagName = closeTag.match(/<\/([a-zA-Z][a-zA-Z0-9]*)/)[1];
          
          // Vérifier si on a une balise ouverte correspondante
          let found = false;
          for (let j = stack.length - 1; j >= 0; j--) {
            if (stack[j].tag === tagName) {
              stack.splice(j, 1);
              found = true;
              break;
            }
          }
          
          if (!found) {
            errors.push(`Ligne ${lineNum}: Balise fermante ${closeTag} sans ouverture`);
          }
        });
      }
      
      // Chercher les balises auto-fermantes
      const selfClosingTags = line.match(/<[a-zA-Z][a-zA-Z0-9]*[^>]*\/\>/g);
      if (selfClosingTags) {
        // Ces balises n'affectent pas la pile
      }
    }
    
    console.log('\n📊 RÉSULTATS:');
    
    if (errors.length > 0) {
      console.log('❌ ERREURS DÉTECTÉES:');
      errors.forEach(error => console.log(`   ${error}`));
    }
    
    if (stack.length > 0) {
      console.log('❌ BALISES NON FERMÉES:');
      stack.forEach(item => {
        console.log(`   Ligne ${item.line}: <${item.tag}> non fermée`);
      });
    }
    
    if (errors.length === 0 && stack.length === 0) {
      console.log('✅ Aucune erreur JSX détectée');
    }
    
    // Vérifier spécifiquement autour de la ligne 626
    console.log('\n🔍 CONTEXTE LIGNE 626:');
    for (let i = 620; i <= 630 && i < lines.length; i++) {
      const marker = i === 625 ? '→' : ' ';
      console.log(`${marker} ${i + 1}: ${lines[i]}`);
    }
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

findJsxError();