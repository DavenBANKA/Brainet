const pngToIco = require('png-to-ico').default || require('png-to-ico');
const fs = require('fs');

console.log('🔄 Conversion PNG vers ICO...\n');

async function createProperIco() {
  try {
    const pngPath = 'assets/icon.png';
    const icoPath = 'assets/icon.ico';
    
    if (!fs.existsSync(pngPath)) {
      console.log('❌ Fichier PNG non trouvé:', pngPath);
      return;
    }
    
    console.log('📂 Lecture du PNG:', pngPath);
    
    // Convertir PNG vers ICO
    const buf = await pngToIco(pngPath);
    fs.writeFileSync(icoPath, buf);
    
    console.log('✅ ICO créé avec succès:', icoPath);
    
    // Mettre à jour la configuration pour utiliser ICO
    console.log('⚙️  Mise à jour de la configuration...');
    
    const packagePath = 'package.json';
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    // Revenir à ICO
    packageJson.build.icon = 'assets/icon.ico';
    packageJson.build.win.icon = 'assets/icon.ico';
    packageJson.build.nsis.installerIcon = 'assets/icon.ico';
    packageJson.build.nsis.uninstallerIcon = 'assets/icon.ico';
    packageJson.build.nsis.installerHeaderIcon = 'assets/icon.ico';
    
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
    
    console.log('✅ Configuration mise à jour pour ICO');
    
    // Vérifier les tailles
    const pngStats = fs.statSync(pngPath);
    const icoStats = fs.statSync(icoPath);
    
    console.log('📊 PNG:', Math.round(pngStats.size / 1024), 'KB');
    console.log('📊 ICO:', Math.round(icoStats.size / 1024), 'KB');
    
    console.log('\n🎉 Icône ICO prête!');
    console.log('🚀 Lancez: npm run build-win');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

createProperIco();