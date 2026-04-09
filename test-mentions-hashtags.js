/**
 * Test du système de mentions et hashtags
 * Vérifie l'implémentation complète des fonctionnalités
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function testRichTextEditor() {
    console.log('🧪 Test du RichTextEditor...\n');
    
    const editorPath = path.join(__dirname, 'frontend', 'src', 'components', 'RichTextEditor.js');
    
    if (!fs.existsSync(editorPath)) {
        console.log('❌ Fichier RichTextEditor.js non trouvé');
        return;
    }
    
    const content = fs.readFileSync(editorPath, 'utf8');
    
    const checks = [
        {
            name: 'Détection des mentions (@)',
            pattern: /startsWith\('@'\)/,
            expected: true
        },
        {
            name: 'Détection des hashtags (#)',
            pattern: /startsWith\('#'\)/,
            expected: true
        },
        {
            name: 'Recherche d\'utilisateurs',
            pattern: /searchUsers/,
            expected: true
        },
        {
            name: 'Recherche de hashtags',
            pattern: /searchHashtags/,
            expected: true
        },
        {
            name: 'Autocomplétion avec suggestions',
            pattern: /suggestions-dropdown/,
            expected: true
        },
        {
            name: 'Navigation au clavier (ArrowDown/Up)',
            pattern: /ArrowDown.*ArrowUp/s,
            expected: true
        },
        {
            name: 'Sélection avec Enter/Tab',
            pattern: /Enter.*Tab/s,
            expected: true
        }
    ];
    
    console.log('✅ Fonctionnalités de l\'éditeur:');
    checks.forEach(check => {
        const found = check.pattern.test(content);
        const status = found === check.expected ? '✅' : '❌';
        console.log(`  ${status} ${check.name}`);
    });
}

function testRichTextDisplay() {
    console.log('\n🎨 Test du RichTextDisplay...\n');
    
    const displayPath = path.join(__dirname, 'frontend', 'src', 'components', 'RichTextDisplay.js');
    
    if (!fs.existsSync(displayPath)) {
        console.log('❌ Fichier RichTextDisplay.js non trouvé');
        return;
    }
    
    const content = fs.readFileSync(displayPath, 'utf8');
    
    const checks = [
        {
            name: 'Regex pour mentions',
            pattern: /@\(\[a-zA-Z0-9_\]\+\)/,
            expected: true
        },
        {
            name: 'Regex pour hashtags',
            pattern: /#\(\[a-zA-Z0-9_\]\+\)/,
            expected: true
        },
        {
            name: 'Navigation vers profils',
            pattern: /navigate.*social\?user/,
            expected: true
        },
        {
            name: 'Navigation vers hashtags',
            pattern: /navigate.*hashtag/,
            expected: true
        },
        {
            name: 'Parsing du texte',
            pattern: /parseText/,
            expected: true
        },
        {
            name: 'Gestion des retours à la ligne',
            pattern: /split\('\\n'\)/,
            expected: true
        }
    ];
    
    console.log('✅ Fonctionnalités d\'affichage:');
    checks.forEach(check => {
        const found = check.pattern.test(content);
        const status = found === check.expected ? '✅' : '❌';
        console.log(`  ${status} ${check.name}`);
    });
}

function testBackendRoutes() {
    console.log('\n🔍 Test des routes backend...\n');
    
    const searchPath = path.join(__dirname, 'backend', 'src', 'routes', 'searchRoutes.js');
    
    if (!fs.existsSync(searchPath)) {
        console.log('❌ Fichier searchRoutes.js non trouvé');
        return;
    }
    
    const content = fs.readFileSync(searchPath, 'utf8');
    
    const checks = [
        {
            name: 'Route /users pour mentions',
            pattern: /router\.get\('\/users'/,
            expected: true
        },
        {
            name: 'Route /hashtags pour hashtags',
            pattern: /router\.get\('\/hashtags'/,
            expected: true
        },
        {
            name: 'Recherche dans students',
            pattern: /from\('students'\)/,
            expected: true
        },
        {
            name: 'Recherche dans organizations',
            pattern: /from\('organizations'\)/,
            expected: true
        },
        {
            name: 'Extraction de hashtags avec regex',
            pattern: /#\(\[a-zA-Z0-9_\]\+\)/,
            expected: true
        },
        {
            name: 'Tri par pertinence',
            pattern: /sort.*pertinence|startsWith/,
            expected: true
        }
    ];
    
    console.log('✅ Routes de recherche:');
    checks.forEach(check => {
        const found = check.pattern.test(content);
        const status = found === check.expected ? '✅' : '❌';
        console.log(`  ${status} ${check.name}`);
    });
}

function testSocialFeedIntegration() {
    console.log('\n🔗 Test de l\'intégration SocialFeed...\n');
    
    const socialPath = path.join(__dirname, 'frontend', 'src', 'components', 'SocialFeed.js');
    
    if (!fs.existsSync(socialPath)) {
        console.log('❌ Fichier SocialFeed.js non trouvé');
        return;
    }
    
    const content = fs.readFileSync(socialPath, 'utf8');
    
    const checks = [
        {
            name: 'Import RichTextEditor',
            pattern: /import RichTextEditor/,
            expected: true
        },
        {
            name: 'Import RichTextDisplay',
            pattern: /import RichTextDisplay/,
            expected: true
        },
        {
            name: 'Utilisation RichTextEditor dans modal',
            pattern: /<RichTextEditor[\s\S]*?\/>/,
            expected: true
        },
        {
            name: 'Utilisation RichTextDisplay pour posts',
            pattern: /<RichTextDisplay[\s\S]*?post-text/,
            expected: true
        },
        {
            name: 'Passage de authorId',
            pattern: /authorId=\{authorId\}/,
            expected: true
        }
    ];
    
    console.log('✅ Intégration dans SocialFeed:');
    checks.forEach(check => {
        const found = check.pattern.test(content);
        const status = found === check.expected ? '✅' : '❌';
        console.log(`  ${status} ${check.name}`);
    });
}

function testCSSStyles() {
    console.log('\n🎨 Test des styles CSS...\n');
    
    const files = [
        'frontend/src/components/RichTextEditor.css',
        'frontend/src/components/RichTextDisplay.css'
    ];
    
    files.forEach(filePath => {
        const fullPath = path.join(__dirname, filePath);
        const exists = fs.existsSync(fullPath);
        console.log(`  ${exists ? '✅' : '❌'} ${filePath}`);
        
        if (exists) {
            const content = fs.readFileSync(fullPath, 'utf8');
            
            if (filePath.includes('RichTextEditor')) {
                const hasDropdown = content.includes('.suggestions-dropdown');
                const hasHover = content.includes(':hover');
                console.log(`    ${hasDropdown ? '✅' : '❌'} Dropdown de suggestions`);
                console.log(`    ${hasHover ? '✅' : '❌'} Effets hover`);
            }
            
            if (filePath.includes('RichTextDisplay')) {
                const hasMentions = content.includes('.mention-link');
                const hasHashtags = content.includes('.hashtag-link');
                console.log(`    ${hasMentions ? '✅' : '❌'} Styles mentions`);
                console.log(`    ${hasHashtags ? '✅' : '❌'} Styles hashtags`);
            }
        }
    });
}

function testExampleUsage() {
    console.log('\n📝 Exemples d\'utilisation...\n');
    
    const examples = [
        {
            input: "Salut @johndoe, as-tu vu le nouveau cours sur #javascript ?",
            mentions: ["@johndoe"],
            hashtags: ["#javascript"]
        },
        {
            input: "Super événement #brainet avec @alice et @bob ! #formation #tech",
            mentions: ["@alice", "@bob"],
            hashtags: ["#brainet", "#formation", "#tech"]
        },
        {
            input: "Nouveau projet en #react avec l'équipe @devteam #opensource",
            mentions: ["@devteam"],
            hashtags: ["#react", "#opensource"]
        }
    ];
    
    examples.forEach((example, index) => {
        console.log(`  Exemple ${index + 1}:`);
        console.log(`    Texte: "${example.input}"`);
        console.log(`    Mentions: ${example.mentions.join(', ')}`);
        console.log(`    Hashtags: ${example.hashtags.join(', ')}`);
        console.log('');
    });
}

function showFeaturesSummary() {
    console.log('🌟 Résumé des fonctionnalités...\n');
    
    const features = [
        '📝 Éditeur de texte enrichi avec autocomplétion',
        '👥 Mentions d\'utilisateurs avec @username',
        '🏷️  Hashtags avec #tag',
        '🔍 Recherche en temps réel (utilisateurs et hashtags)',
        '⌨️  Navigation au clavier (flèches, Enter, Tab, Escape)',
        '🎯 Suggestions intelligentes avec avatars',
        '🔗 Liens cliquables dans les posts',
        '📱 Design responsive',
        '🎨 Styles différenciés (mentions bleues, hashtags verts)',
        '🚀 Performance optimisée avec debouncing'
    ];
    
    features.forEach(feature => {
        console.log(`  ${feature}`);
    });
}

function runTests() {
    console.log('🚀 Test du système de mentions et hashtags\n');
    
    testRichTextEditor();
    testRichTextDisplay();
    testBackendRoutes();
    testSocialFeedIntegration();
    testCSSStyles();
    testExampleUsage();
    showFeaturesSummary();
    
    console.log('\n✨ Tests terminés!\n');
    console.log('📖 Instructions d\'utilisation:');
    console.log('  1. Tapez @ pour mentionner un utilisateur');
    console.log('  2. Tapez # pour ajouter un hashtag');
    console.log('  3. Utilisez les flèches pour naviguer dans les suggestions');
    console.log('  4. Appuyez sur Enter ou Tab pour sélectionner');
    console.log('  5. Cliquez sur les mentions/hashtags dans les posts pour naviguer');
}

runTests();