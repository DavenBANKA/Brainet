const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

console.log('🎨 Génération des icônes mobiles Brainet...\n');

// Créer les dossiers nécessaires
const createDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

// Fonction pour créer une icône SVG
function createIconSVG(size) {
  return `
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#2563eb;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#1d4ed8;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${size * 0.15}" fill="url(#grad)"/>
  <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="${size * 0.6}" font-weight="bold" 
        text-anchor="middle" dominant-baseline="central" fill="white">B</text>
</svg>`;
}

// Configurations des icônes
const iconConfigs = {
  android: [
    { size: 36, path: 'android/app/src/main/res/mipmap-ldpi/ic_launcher.png' },
    { size: 48, path: 'android/app/src/main/res/mipmap-mdpi/ic_launcher.png' },
    { size: 72, path: 'android/app/src/main/res/mipmap-hdpi/ic_launcher.png' },
    { size: 96, path: 'android/app/src/main/res/mipmap-xhdpi/ic_launcher.png' },
    { size: 144, path: 'android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png' },
    { size: 192, path: 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png' },
    { size: 512, path: 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_512.png' }
  ],
  ios: [
    { size: 20, path: 'ios/App/App/Assets.xcassets/AppIcon.appiconset/icon-20.png' },
    { size: 40, path: 'ios/App/App/Assets.xcassets/AppIcon.appiconset/icon-40.png' },
    { size: 58, path: 'ios/App/App/Assets.xcassets/AppIcon.appiconset/icon-58.png' },
    { size: 60, path: 'ios/App/App/Assets.xcassets/AppIcon.appiconset/icon-60.png' },
    { size: 80, path: 'ios/App/App/Assets.xcassets/AppIcon.appiconset/icon-80.png' },
    { size: 87, path: 'ios/App/App/Assets.xcassets/AppIcon.appiconset/icon-87.png' },
    { size: 120, path: 'ios/App/App/Assets.xcassets/AppIcon.appiconset/icon-120.png' },
    { size: 152, path: 'ios/App/App/Assets.xcassets/AppIcon.appiconset/icon-152.png' },
    { size: 167, path: 'ios/App/App/Assets.xcassets/AppIcon.appiconset/icon-167.png' },
    { size: 180, path: 'ios/App/App/Assets.xcassets/AppIcon.appiconset/icon-180.png' },
    { size: 1024, path: 'ios/App/App/Assets.xcassets/AppIcon.appiconset/icon-1024.png' }
  ]
};

async function generateIcons() {
  try {
    // Créer l'icône de base 1024x1024
    const baseSVG = createIconSVG(1024);
    const baseIcon = await sharp(Buffer.from(baseSVG))
      .png()
      .toBuffer();

    // Sauvegarder l'icône de base
    createDir('assets');
    fs.writeFileSync('assets/icon-1024.png', baseIcon);
    console.log('✅ Icône de base créée: assets/icon-1024.png');

    // Générer les icônes Android
    console.log('\n📱 Génération des icônes Android...');
    for (const config of iconConfigs.android) {
      const dir = path.dirname(config.path);
      createDir(dir);
      
      await sharp(baseIcon)
        .resize(config.size, config.size)
        .png()
        .toFile(config.path);
      
      console.log(`✅ ${config.size}x${config.size} → ${config.path}`);
    }

    // Générer les icônes iOS
    console.log('\n🍎 Génération des icônes iOS...');
    for (const config of iconConfigs.ios) {
      const dir = path.dirname(config.path);
      createDir(dir);
      
      await sharp(baseIcon)
        .resize(config.size, config.size)
        .png()
        .toFile(config.path);
      
      console.log(`✅ ${config.size}x${config.size} → ${config.path}`);
    }

    // Créer le fichier Contents.json pour iOS
    const contentsJson = {
      "images": [
        { "size": "20x20", "idiom": "iphone", "filename": "icon-40.png", "scale": "2x" },
        { "size": "20x20", "idiom": "iphone", "filename": "icon-60.png", "scale": "3x" },
        { "size": "29x29", "idiom": "iphone", "filename": "icon-58.png", "scale": "2x" },
        { "size": "29x29", "idiom": "iphone", "filename": "icon-87.png", "scale": "3x" },
        { "size": "40x40", "idiom": "iphone", "filename": "icon-80.png", "scale": "2x" },
        { "size": "40x40", "idiom": "iphone", "filename": "icon-120.png", "scale": "3x" },
        { "size": "60x60", "idiom": "iphone", "filename": "icon-120.png", "scale": "2x" },
        { "size": "60x60", "idiom": "iphone", "filename": "icon-180.png", "scale": "3x" },
        { "size": "20x20", "idiom": "ipad", "filename": "icon-20.png", "scale": "1x" },
        { "size": "20x20", "idiom": "ipad", "filename": "icon-40.png", "scale": "2x" },
        { "size": "29x29", "idiom": "ipad", "filename": "icon-29.png", "scale": "1x" },
        { "size": "29x29", "idiom": "ipad", "filename": "icon-58.png", "scale": "2x" },
        { "size": "40x40", "idiom": "ipad", "filename": "icon-40.png", "scale": "1x" },
        { "size": "40x40", "idiom": "ipad", "filename": "icon-80.png", "scale": "2x" },
        { "size": "76x76", "idiom": "ipad", "filename": "icon-76.png", "scale": "1x" },
        { "size": "76x76", "idiom": "ipad", "filename": "icon-152.png", "scale": "2x" },
        { "size": "83.5x83.5", "idiom": "ipad", "filename": "icon-167.png", "scale": "2x" },
        { "size": "1024x1024", "idiom": "ios-marketing", "filename": "icon-1024.png", "scale": "1x" }
      ],
      "info": {
        "version": 1,
        "author": "Brainet Icon Generator"
      }
    };

    const contentsPath = 'ios/App/App/Assets.xcassets/AppIcon.appiconset/Contents.json';
    createDir(path.dirname(contentsPath));
    fs.writeFileSync(contentsPath, JSON.stringify(contentsJson, null, 2));
    console.log('✅ Contents.json créé pour iOS');

    console.log('\n🎉 Toutes les icônes ont été générées avec succès!');
    console.log('📱 Android: Icônes adaptatives générées');
    console.log('🍎 iOS: Icônes pour tous les appareils générées');
    console.log('💾 Icône de base sauvée dans assets/icon-1024.png');

  } catch (error) {
    console.error('❌ Erreur lors de la génération des icônes:', error);
    process.exit(1);
  }
}

generateIcons();