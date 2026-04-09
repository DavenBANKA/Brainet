/**
 * Test des icônes dans le modal seulement
 * Vérifie que les boutons sont uniquement dans le popup avec des icônes
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function testModalOnlyIcons() {
    console.log('🧪 Test des icônes dans le modal seulement...\n');
    
    const socialFeedPath = path.join(__dirname, 'frontend', 'src', 'components', 'SocialFeed.js');
    
    if (!fs.existsSync(socialFeedPath)) {
        console.log('❌ Fichier SocialFeed.js non trouvé');
        return;
    }
    
    const content = fs.readFileSync(socialFeedPath, 'utf8');
    
    // Vérifier que la barre trigger a un seul bouton "Média"
    const triggerChecks = [
        {
            name: 'Barre trigger - Bouton unique "Média"',
            pattern: /trigger-right.*trigger-tool.*Média/s,
            expected: true
        },
        {
            name: 'Barre trigger - PAS de boutons séparés',
            pattern: /trigger-tools-separated/,
            expected: false
        },
        {
            name: 'Barre trigger - PAS de bouton noir',
            pattern: /trigger-tool-black/,
            expected: false
        }
    ];
    
    console.log('📱 Vérification de la barre trigger:');
    triggerChecks.forEach(check => {
        const found = check.pattern.test(content);
        const status = found === check.expected ? '✅' : '❌';
        console.log(`  ${status} ${check.name}`);
    });
    
    // Vérifier que le modal a les deux icônes
    const modalChecks = [
        {
            name: 'Modal - Container pour icônes',
            pattern: /modal-tools-icons/,
            expected: true
        },
        {
            name: 'Modal - Icône pour médias (ImageIcon)',
            pattern: /modal-tool-icon.*ImageIcon/s,
            expected: true
        },
        {
            name: 'Modal - Icône pour documents (FileText)',
            pattern: /modal-tool-icon.*FileText/s,
            expected: true
        },
        {
            name: 'Modal - PAS de texte "Photo/Vidéo"',
            pattern: /Photo\/Vidéo/,
            expected: false
        },
        {
            name: 'Modal - PAS de texte "Document"',
            pattern: /span.*Document.*span/,
            expected: false
        }
    ];
    
    console.log('\n🔧 Vérification du modal:');
    modalChecks.forEach(check => {
        const found = check.pattern.test(content);
        const status = found === check.expected ? '✅' : '❌';
        console.log(`  ${status} ${check.name}`);
    });
}

function testCSSStyles() {
    console.log('\n🎨 Vérification des styles CSS...');
    
    const cssPath = path.join(__dirname, 'frontend', 'src', 'components', 'DocumentPreview.css');
    
    if (!fs.existsSync(cssPath)) {
        console.log('  ❌ Fichier DocumentPreview.css non trouvé');
        return;
    }
    
    const cssContent = fs.readFileSync(cssPath, 'utf8');
    
    const styleChecks = [
        {
            name: 'Container modal-tools-icons',
            pattern: /\.modal-tools-icons/,
            expected: true
        },
        {
            name: 'Style modal-tool-icon',
            pattern: /\.modal-tool-icon/,
            expected: true
        },
        {
            name: 'Couleur douce (pas noir)',
            pattern: /#6c757d/,
            expected: true
        },
        {
            name: 'Couleur hover bleue',
            pattern: /#378fe9/,
            expected: true
        },
        {
            name: 'Background gris clair',
            pattern: /#f8f9fa/,
            expected: true
        },
        {
            name: 'PAS de styles noirs',
            pattern: /color:\s*#1a1a1a/,
            expected: false
        }
    ];
    
    styleChecks.forEach(check => {
        const found = check.pattern.test(cssContent);
        const status = found === check.expected ? '✅' : '❌';
        console.log(`  ${status} ${check.name}`);
    });
}

function testIconSizes() {
    console.log('\n📏 Vérification des tailles d\'icônes...');
    
    const socialFeedPath = path.join(__dirname, 'frontend', 'src', 'components', 'SocialFeed.js');
    const content = fs.readFileSync(socialFeedPath, 'utf8');
    
    // Extraire les tailles d'icônes
    const iconSizes = content.match(/size=\{(\d+)\}/g) || [];
    const modalIconSizes = [];
    
    // Chercher spécifiquement dans la section modal
    const modalSection = content.match(/modal-tools-icons[\s\S]*?<\/div>/);
    if (modalSection) {
        const modalSizes = modalSection[0].match(/size=\{(\d+)\}/g) || [];
        modalSizes.forEach(size => {
            const num = size.match(/\d+/)[0];
            modalIconSizes.push(parseInt(num));
        });
    }
    
    console.log(`  Tailles d'icônes dans le modal: ${modalIconSizes.join(', ')}`);
    
    const expectedSize = 20;
    const allCorrectSize = modalIconSizes.every(size => size === expectedSize);
    console.log(`  ${allCorrectSize ? '✅' : '❌'} Toutes les icônes font ${expectedSize}px`);
}

function runTests() {
    console.log('🚀 Test des icônes dans le modal seulement\n');
    
    testModalOnlyIcons();
    testCSSStyles();
    testIconSizes();
    
    console.log('\n✨ Tests terminés!\n');
    console.log('📝 Résumé des modifications:');
    console.log('  • Barre trigger: Un seul bouton "Média" (comme avant)');
    console.log('  • Modal popup: Deux icônes séparées sans texte');
    console.log('  • Couleurs: Gris doux avec hover bleu (pas noir)');
    console.log('  • Design: Icônes dans des carrés avec bordure subtile');
}

runTests();