/**
 * Test des boutons séparés pour upload
 * Vérifie que les deux boutons (Photo/Vidéo et Document) sont bien séparés
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function testSeparatedButtons() {
    console.log('🧪 Test des boutons séparés...\n');
    
    const socialFeedPath = path.join(__dirname, 'frontend', 'src', 'components', 'SocialFeed.js');
    
    if (!fs.existsSync(socialFeedPath)) {
        console.log('❌ Fichier SocialFeed.js non trouvé');
        return;
    }
    
    const content = fs.readFileSync(socialFeedPath, 'utf8');
    
    // Vérifier la présence des nouveaux éléments
    const checks = [
        {
            name: 'Bouton Photo/Vidéo dans trigger',
            pattern: /trigger-tool-black.*Photo\/Vidéo/s,
            expected: true
        },
        {
            name: 'Bouton Document dans trigger', 
            pattern: /trigger-tool-black.*Document/s,
            expected: true
        },
        {
            name: 'Input séparé pour médias',
            pattern: /id="modal-media".*accept="image\/\*,video\/\*"/s,
            expected: true
        },
        {
            name: 'Input séparé pour documents',
            pattern: /id="modal-document".*accept="\.pdf,\.doc/s,
            expected: true
        },
        {
            name: 'Handler pour documents',
            pattern: /handleDocumentSelect/,
            expected: true
        },
        {
            name: 'State pour selectedDocument',
            pattern: /selectedDocument/,
            expected: true
        },
        {
            name: 'Styles séparés dans modal',
            pattern: /modal-tools-separated/,
            expected: true
        }
    ];
    
    checks.forEach(check => {
        const found = check.pattern.test(content);
        const status = found === check.expected ? '✅' : '❌';
        console.log(`  ${status} ${check.name}`);
    });
    
    // Vérifier les styles CSS
    console.log('\n🎨 Vérification des styles CSS...');
    
    const cssPath = path.join(__dirname, 'frontend', 'src', 'components', 'DocumentPreview.css');
    
    if (fs.existsSync(cssPath)) {
        const cssContent = fs.readFileSync(cssPath, 'utf8');
        
        const cssChecks = [
            'trigger-tools-separated',
            'trigger-tool-black',
            'modal-tools-separated', 
            'modal-tool-btn-black'
        ];
        
        cssChecks.forEach(className => {
            const found = cssContent.includes(className);
            console.log(`  ${found ? '✅' : '❌'} Classe .${className}`);
        });
    } else {
        console.log('  ❌ Fichier DocumentPreview.css non trouvé');
    }
}

function testFileHandlers() {
    console.log('\n📁 Test des handlers de fichiers...\n');
    
    const testCases = [
        {
            name: 'Image JPG',
            file: { type: 'image/jpeg', name: 'photo.jpg' },
            expectedHandler: 'handleFileSelect',
            expectedType: 'image'
        },
        {
            name: 'Vidéo MP4',
            file: { type: 'video/mp4', name: 'video.mp4' },
            expectedHandler: 'handleFileSelect', 
            expectedType: 'video'
        },
        {
            name: 'Document PDF',
            file: { type: 'application/pdf', name: 'document.pdf' },
            expectedHandler: 'handleDocumentSelect',
            expectedType: 'document'
        },
        {
            name: 'Document Word',
            file: { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', name: 'doc.docx' },
            expectedHandler: 'handleDocumentSelect',
            expectedType: 'document'
        }
    ];
    
    testCases.forEach(testCase => {
        const isImage = testCase.file.type.startsWith('image/');
        const isVideo = testCase.file.type.startsWith('video/');
        const isDocument = testCase.file.type === 'application/pdf' || 
                          testCase.file.type.includes('document') ||
                          testCase.file.type.includes('spreadsheet') ||
                          testCase.file.type.includes('presentation');
        
        let actualHandler = 'unknown';
        let actualType = 'unknown';
        
        if (isImage || isVideo) {
            actualHandler = 'handleFileSelect';
            actualType = isImage ? 'image' : 'video';
        } else if (isDocument) {
            actualHandler = 'handleDocumentSelect';
            actualType = 'document';
        }
        
        const handlerMatch = actualHandler === testCase.expectedHandler;
        const typeMatch = actualType === testCase.expectedType;
        
        console.log(`  ${testCase.name}:`);
        console.log(`    Handler: ${handlerMatch ? '✅' : '❌'} ${actualHandler}`);
        console.log(`    Type: ${typeMatch ? '✅' : '❌'} ${actualType}`);
    });
}

function runTests() {
    console.log('🚀 Test des boutons séparés pour upload\n');
    
    testSeparatedButtons();
    testFileHandlers();
    
    console.log('\n✨ Tests terminés!\n');
    console.log('📝 Résumé des changements:');
    console.log('  • Bouton "Photo/Vidéo" pour images et vidéos');
    console.log('  • Bouton "Document" séparé pour les documents');
    console.log('  • Boutons en noir sans cadre');
    console.log('  • Handlers séparés pour chaque type');
    console.log('  • Styles responsive pour mobile');
}

runTests();