#!/usr/bin/env node

/**
 * Debug Mobile Icons Deep - Diagnostic approfondi des icônes mobiles
 * 
 * Ce script effectue un diagnostic complet pour s'assurer que les icônes
 * de notification et de compte sont correctement configurées sur mobile.
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Debug Mobile Icons Deep - Diagnostic approfondi...\n');

// Chemins des fichiers
const cssPath = path.join(__dirname, 'src/components/DashboardLayout.css');
const jsPath = path.join(__dirname, 'src/components/DashboardLayout.js');

// Lire les fichiers
const cssContent = fs.readFileSync(cssPath, 'utf8');
const jsContent = fs.readFileSync(jsPath, 'utf8');

console.log('📊 ANALYSE COMPLÈTE DES BREAKPOINTS\n');

// Analyser tous les breakpoints dans le CSS
const breakpoints = [];
const breakpointRegex = /@media\s*\([^)]*max-width:\s*(\d+)px[^)]*\)/g;
let match;

while ((match = breakpointRegex.exec(cssContent)) !== null) {
    breakpoints.push(parseInt(match[1]));
}

const uniqueBreakpoints = [...new Set(breakpoints)].sort((a, b) => a - b);

console.log('🎯 Breakpoints trouvés dans le CSS :');
uniqueBreakpoints.forEach(bp => {
    const count = breakpoints.filter(b => b === bp).length;
    const type = bp <= 375 ? 'Très petit mobile' : 
                 bp <= 480 ? 'Petit mobile' :
                 bp <= 768 ? 'Mobile standard' :
                 bp <= 1024 ? 'Tablette' : 'Desktop';
    console.log(`   📱 ${bp}px (${count}x) - ${type}`);
});

console.log('\n📋 VÉRIFICATION DES STYLES CRITIQUES\n');

const criticalChecks = [
    {
        name: 'Breakpoint mobile principal (768px)',
        test: cssContent.includes('@media (max-width: 768px)'),
        critical: true
    },
    {
        name: 'Styles mobile-notification-btn avec !important',
        test: cssContent.includes('.mobile-notification-btn') && 
              cssContent.includes('display: flex !important'),
        critical: true
    },
    {
        name: 'Styles mobile-profile avec !important',
        test: cssContent.includes('.mobile-profile') && 
              cssContent.includes('width: 36px !important'),
        critical: true
    },
    {
        name: 'Nav-right visible sur mobile',
        test: cssContent.includes('.nav-right') && 
              cssContent.includes('visibility: visible !important'),
        critical: true
    },
    {
        name: 'Z-index élevé pour notification',
        test: cssContent.includes('z-index: 9999'),
        critical: false
    },
    {
        name: 'Breakpoints adaptatifs (480px, 375px)',
        test: cssContent.includes('@media (max-width: 480px)') && 
              cssContent.includes('@media (max-width: 375px)'),
        critical: false
    },
    {
        name: 'Spécificité CSS maximale',
        test: cssContent.includes('.fb-top-nav .nav-container-elite .nav-right'),
        critical: false
    }
];

let criticalIssues = 0;

criticalChecks.forEach(check => {
    const status = check.test ? '✅' : (check.critical ? '🚨' : '⚠️');
    const priority = check.critical ? 'CRITIQUE' : 'Optionnel';
    console.log(`   ${status} ${check.name} (${priority})`);
    
    if (!check.test && check.critical) {
        criticalIssues++;
    }
});

console.log('\n🔧 VÉRIFICATION JAVASCRIPT\n');

const jsChecks = [
    {
        name: 'Détection mobile 768px (état initial)',
        test: jsContent.includes('useState(window.innerWidth <= 768)'),
        critical: true
    },
    {
        name: 'Listener resize 768px',
        test: jsContent.includes('window.innerWidth <= 768') && 
              !jsContent.includes('window.innerWidth <= 1024'),
        critical: true
    },
    {
        name: 'Condition isMobile pour notification',
        test: jsContent.includes('isMobile ?') && 
              jsContent.includes('mobile-notification-btn'),
        critical: true
    },
    {
        name: 'Styles inline de sécurité',
        test: jsContent.includes('zIndex: \'9999\'') && 
              jsContent.includes('visibility: \'visible\''),
        critical: false
    },
    {
        name: 'Handler notification mobile',
        test: jsContent.includes('handleMobileNotificationClick'),
        critical: false
    }
];

jsChecks.forEach(check => {
    const status = check.test ? '✅' : (check.critical ? '🚨' : '⚠️');
    const priority = check.critical ? 'CRITIQUE' : 'Optionnel';
    console.log(`   ${status} ${check.name} (${priority})`);
    
    if (!check.test && check.critical) {
        criticalIssues++;
    }
});

console.log('\n📐 ANALYSE DES TAILLES D\'ICÔNES\n');

// Extraire les tailles d'icônes du CSS
const iconSizes = {
    notification: [],
    profile: []
};

// Rechercher les tailles de notification
const notifSizeRegex = /\.mobile-notification-btn[^}]*width:\s*(\d+)px/g;
while ((match = notifSizeRegex.exec(cssContent)) !== null) {
    iconSizes.notification.push(parseInt(match[1]));
}

// Rechercher les tailles de profil
const profileSizeRegex = /\.mobile-profile[^}]*width:\s*(\d+)px/g;
while ((match = profileSizeRegex.exec(cssContent)) !== null) {
    iconSizes.profile.push(parseInt(match[1]));
}

console.log('🔔 Tailles bouton notification :', iconSizes.notification.join('px, ') + 'px');
console.log('👤 Tailles avatar profil :', iconSizes.profile.join('px, ') + 'px');

console.log('\n🎯 RÉSUMÉ DU DIAGNOSTIC\n');

if (criticalIssues === 0) {
    console.log('✅ DIAGNOSTIC RÉUSSI - Aucun problème critique détecté !');
    console.log('\n🚀 Configuration mobile optimale :');
    console.log('   • Breakpoints CSS cohérents');
    console.log('   • Logique JavaScript correcte');
    console.log('   • Styles forcés avec !important');
    console.log('   • Icônes adaptatives configurées');
    
    console.log('\n📱 Les icônes devraient être visibles sur :');
    console.log('   • iPhone SE (375px) et plus petits');
    console.log('   • iPhone 12/13/14 (390-428px)');
    console.log('   • iPad Mini (768px) et tablettes');
    
} else {
    console.log(`🚨 ${criticalIssues} PROBLÈME(S) CRITIQUE(S) DÉTECTÉ(S) !`);
    console.log('\n🔧 Actions recommandées :');
    console.log('   1. Corriger les problèmes critiques marqués 🚨');
    console.log('   2. Relancer le script de correction');
    console.log('   3. Vider le cache du navigateur');
    console.log('   4. Tester sur un vrai appareil mobile');
}

console.log('\n📊 STATISTIQUES TECHNIQUES\n');
console.log(`📄 Taille fichier CSS : ${(cssContent.length / 1024).toFixed(1)} KB`);
console.log(`📄 Taille fichier JS : ${(jsContent.length / 1024).toFixed(1)} KB`);
console.log(`🎯 Breakpoints uniques : ${uniqueBreakpoints.length}`);
console.log(`🔔 Tailles notification : ${iconSizes.notification.length}`);
console.log(`👤 Tailles profil : ${iconSizes.profile.length}`);

// Créer un rapport détaillé
const report = {
    timestamp: new Date().toISOString(),
    criticalIssues,
    breakpoints: uniqueBreakpoints,
    iconSizes,
    checks: {
        css: criticalChecks.map(c => ({ name: c.name, passed: c.test, critical: c.critical })),
        js: jsChecks.map(c => ({ name: c.name, passed: c.test, critical: c.critical }))
    }
};

fs.writeFileSync(
    path.join(__dirname, 'mobile-icons-diagnostic-report.json'),
    JSON.stringify(report, null, 2)
);

console.log('\n📋 Rapport détaillé sauvegardé : mobile-icons-diagnostic-report.json');

console.log('\n💡 CONSEILS DE DÉPANNAGE\n');
console.log('Si les icônes ne sont toujours pas visibles :');
console.log('   1. 🔄 Vider le cache navigateur (Ctrl+Shift+R)');
console.log('   2. 📱 Tester en mode développeur mobile');
console.log('   3. 🔍 Inspecter l\'élément avec les outils dev');
console.log('   4. 📐 Vérifier la largeur réelle de l\'écran');
console.log('   5. 🎯 Chercher des erreurs JavaScript dans la console');

console.log('\n🔧 Commandes de test utiles :');
console.log('   • window.innerWidth (dans la console)');
console.log('   • document.querySelector(\'.mobile-notification-btn\')');
console.log('   • getComputedStyle(element).display');
console.log('   • getComputedStyle(element).visibility');