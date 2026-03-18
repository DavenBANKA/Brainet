const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

console.log('🌟 Génération des écrans de démarrage Brainet...\n');

// Créer les dossiers nécessaires
const createDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

// Fonction pour créer un splash screen SVG
function createSplashSVG(width, height) {
  const logoSize = Math.min(width, height) * 0.3;
  const centerX = width / 2;
  const centerY = height / 2;
  
  return `
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#2563eb;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#1d4ed8;stop-opacity:1" />
    </linearGradient>
    <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#ffffff;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#f8fafc;stop-opacity:1" />
    </linearGradient>
  </defs>
  
  <!-- Background -->
  <rect width="${width}" height="${height}" fill="url(#bgGrad)"/>
  
  <!-- Logo Circle Background -->
  <circle cx="${centerX}" cy="${centerY}" r="${logoSize * 0.7}" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.2)" stroke-width="2"/>
  
  <!-- Logo B -->
  <text x="${centerX}" y="${centerY}" font-family="Arial, sans-serif" font-size="${logoSize}" font-weight="bold" 
        text-anchor="middle" dominant-baseline="central" fill="url(#logoGrad)">B</text>
  
  <!-- App Name -->
  <text x="${centerX}" y="${centerY + logoSize * 0.8}" font-family="Arial, sans-serif" font-size="${logoSize * 0.15}" font-weight="300" 
        text-anchor="middle" dominant-baseline="central" fill="rgba(255,255,255,0.9)">BRAINET</text>
</svg>`;
}

// Configurations des splash screens
const splashConfigs = {
  android: [
    { width: 320, height: 480, path: 'android/app/src/main/res/drawable-land-ldpi/splash.png' },
    { width: 480, height: 320, path: 'android/app/src/main/res/drawable-port-ldpi/splash.png' },
    { width: 480, height: 800, path: 'android/app/src/main/res/drawable-land-mdpi/splash.png' },
    { width: 800, height: 480, path: 'android/app/src/main/res/drawable-port-mdpi/splash.png' },
    { width: 800, height: 1280, path: 'android/app/src/main/res/drawable-land-hdpi/splash.png' },
    { width: 1280, height: 800, path: 'android/app/src/main/res/drawable-port-hdpi/splash.png' },
    { width: 1280, height: 1920, path: 'android/app/src/main/res/drawable-land-xhdpi/splash.png' },
    { width: 1920, height: 1280, path: 'android/app/src/main/res/drawable-port-xhdpi/splash.png' },
    { width: 1920, height: 2560, path: 'android/app/src/main/res/drawable-land-xxhdpi/splash.png' },
    { width: 2560, height: 1920, path: 'android/app/src/main/res/drawable-port-xxhdpi/splash.png' },
    { width: 2560, height: 3840, path: 'android/app/src/main/res/drawable-land-xxxhdpi/splash.png' },
    { width: 3840, height: 2560, path: 'android/app/src/main/res/drawable-port-xxxhdpi/splash.png' }
  ],
  ios: [
    { width: 1125, height: 2436, path: 'ios/App/App/Assets.xcassets/Splash.imageset/splash-1125x2436.png' },
    { width: 1242, height: 2208, path: 'ios/App/App/Assets.xcassets/Splash.imageset/splash-1242x2208.png' },
    { width: 1242, height: 2688, path: 'ios/App/App/Assets.xcassets/Splash.imageset/splash-1242x2688.png' },
    { width: 1536, height: 2048, path: 'ios/App/App/Assets.xcassets/Splash.imageset/splash-1536x2048.png' },
    { width: 1668, height: 2224, path: 'ios/App/App/Assets.xcassets/Splash.imageset/splash-1668x2224.png' },
    { width: 1668, height: 2388, path: 'ios/App/App/Assets.xcassets/Splash.imageset/splash-1668x2388.png' },
    { width: 2048, height: 2732, path: 'ios/App/App/Assets.xcassets/Splash.imageset/splash-2048x2732.png' }
  ]
};

async function generateSplashScreens() {
  try {
    // Générer les splash screens Android
    console.log('📱 Génération des splash screens Android...');
    for (const config of splashConfigs.android) {
      const dir = path.dirname(config.path);
      createDir(dir);
      
      const splashSVG = createSplashSVG(config.width, config.height);
      await sharp(Buffer.from(splashSVG))
        .png()
        .toFile(config.path);
      
      console.log(`✅ ${config.width}x${config.height} → ${config.path}`);
    }

    // Générer les splash screens iOS
    console.log('\n🍎 Génération des splash screens iOS...');
    for (const config of splashConfigs.ios) {
      const dir = path.dirname(config.path);
      createDir(dir);
      
      const splashSVG = createSplashSVG(config.width, config.height);
      await sharp(Buffer.from(splashSVG))
        .png()
        .toFile(config.path);
      
      console.log(`✅ ${config.width}x${config.height} → ${config.path}`);
    }

    // Créer le fichier Contents.json pour iOS Splash
    const splashContentsJson = {
      "images": [
        { "idiom": "iphone", "filename": "splash-1125x2436.png", "scale": "3x" },
        { "idiom": "iphone", "filename": "splash-1242x2208.png", "scale": "3x" },
        { "idiom": "iphone", "filename": "splash-1242x2688.png", "scale": "3x" },
        { "idiom": "ipad", "filename": "splash-1536x2048.png", "scale": "2x" },
        { "idiom": "ipad", "filename": "splash-1668x2224.png", "scale": "2x" },
        { "idiom": "ipad", "filename": "splash-1668x2388.png", "scale": "2x" },
        { "idiom": "ipad", "filename": "splash-2048x2732.png", "scale": "2x" }
      ],
      "info": {
        "version": 1,
        "author": "Brainet Splash Generator"
      }
    };

    const splashContentsPath = 'ios/App/App/Assets.xcassets/Splash.imageset/Contents.json';
    createDir(path.dirname(splashContentsPath));
    fs.writeFileSync(splashContentsPath, JSON.stringify(splashContentsJson, null, 2));
    console.log('✅ Contents.json créé pour iOS Splash');

    // Créer un splash screen de base
    createDir('assets');
    const baseSplash = createSplashSVG(1242, 2688);
    await sharp(Buffer.from(baseSplash))
      .png()
      .toFile('assets/splash-base.png');
    console.log('✅ Splash de base sauvé: assets/splash-base.png');

    console.log('\n🎉 Tous les écrans de démarrage ont été générés!');
    console.log('📱 Android: Splash screens adaptatifs pour toutes les densités');
    console.log('🍎 iOS: Splash screens pour tous les appareils');
    console.log('🌟 Design: Logo Brainet sur fond dégradé bleu');

  } catch (error) {
    console.error('❌ Erreur lors de la génération des splash screens:', error);
    process.exit(1);
  }
}

generateSplashScreens();