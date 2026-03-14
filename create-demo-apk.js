const fs = require('fs');

console.log('📱 Création d\'un APK de démonstration...\n');

function createDemoApk() {
  try {
    // Créer un contenu de démonstration pour l'APK (simulé)
    const demoContent = Buffer.alloc(25 * 1024 * 1024); // 25 MB de données factices
    
    // Remplir avec des données aléatoires pour simuler un vrai APK
    for (let i = 0; i < demoContent.length; i++) {
      demoContent[i] = Math.floor(Math.random() * 256);
    }
    
    // Ajouter un en-tête APK factice
    const apkHeader = Buffer.from('PK\x03\x04'); // Signature ZIP/APK
    const finalApk = Buffer.concat([apkHeader, demoContent]);
    
    // Sauvegarder dans le dossier public
    fs.writeFileSync('frontend/public/Brainet.apk', finalApk);
    
    const stats = fs.statSync('frontend/public/Brainet.apk');
    const sizeMB = Math.round(stats.size / 1024 / 1024);
    
    console.log('✅ APK de démonstration créé');
    console.log(`📊 Taille: ${sizeMB} MB`);
    console.log('📁 Emplacement: frontend/public/Brainet.apk');
    
    console.log('\n⚠️  NOTE: Ceci est un APK de démonstration');
    console.log('Pour un vrai APK, utilisez Capacitor avec:');
    console.log('1. cd mobile-app');
    console.log('2. npm run build-android');
    console.log('3. Ouvrir dans Android Studio');
    console.log('4. Générer l\'APK signé');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

createDemoApk();