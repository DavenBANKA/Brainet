/**
 * Script de test pour l'upload de documents
 * Usage: node test-document-upload.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Test de validation des types de fichiers
function testFileTypeValidation() {
    console.log('🧪 Test de validation des types de fichiers...');
    
    const supportedExtensions = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf'];
    const testFiles = [
        'document.pdf',
        'presentation.pptx', 
        'spreadsheet.xlsx',
        'text.txt',
        'image.jpg', // Supporté mais pas document
        'video.mp4', // Supporté mais pas document
        'unknown.xyz' // Non supporté
    ];
    
    testFiles.forEach(filename => {
        const ext = path.extname(filename).toLowerCase();
        const isDocument = supportedExtensions.includes(ext);
        const isImage = filename.includes('.jpg') || filename.includes('.png');
        const isVideo = filename.includes('.mp4') || filename.includes('.webm');
        
        let type = 'unknown';
        if (isDocument) type = 'document';
        else if (isImage) type = 'image';
        else if (isVideo) type = 'video';
        
        console.log(`  ${filename} → ${type} ${isDocument || isImage || isVideo ? '✅' : '❌'}`);
    });
}

// Test de génération de clés de fichiers
function testFileKeyGeneration() {
    console.log('\n🔑 Test de génération de clés de fichiers...');
    
    const testFiles = [
        'Mon Document Important.pdf',
        'Présentation-2024.pptx',
        'données_financières.xlsx',
        'rapport final (version 2).docx'
    ];
    
    testFiles.forEach(filename => {
        const timestamp = Date.now();
        const randomId = Math.random().toString(36).substring(2, 15);
        const extension = path.extname(filename);
        const baseName = path.basename(filename, extension);
        
        const cleanBaseName = baseName
            .replace(/[^a-zA-Z0-9-_]/g, '_')
            .substring(0, 50);
        
        const key = `documents/${timestamp}_${randomId}_${cleanBaseName}${extension}`;
        
        console.log(`  ${filename}`);
        console.log(`    → ${key}`);
    });
}

// Test de configuration des variables d'environnement
function testEnvironmentConfig() {
    console.log('\n⚙️  Test de configuration des variables d\'environnement...');
    
    const requiredVars = [
        'CLOUDFLARE_R2_ENDPOINT',
        'CLOUDFLARE_R2_ACCESS_KEY_ID', 
        'CLOUDFLARE_R2_SECRET_ACCESS_KEY',
        'CLOUDFLARE_R2_BUCKET_NAME',
        'CLOUDFLARE_R2_PUBLIC_URL'
    ];
    
    // Charger le fichier .env.example pour vérifier la structure
    const envExamplePath = path.join(__dirname, 'backend', '.env.example');
    
    if (fs.existsSync(envExamplePath)) {
        const envContent = fs.readFileSync(envExamplePath, 'utf8');
        
        requiredVars.forEach(varName => {
            const hasVar = envContent.includes(varName);
            console.log(`  ${varName}: ${hasVar ? '✅' : '❌'}`);
        });
    } else {
        console.log('  ❌ Fichier .env.example non trouvé');
    }
}

// Test de structure des fichiers
function testFileStructure() {
    console.log('\n📁 Test de structure des fichiers...');
    
    const requiredFiles = [
        'backend/src/services/cloudflareR2Service.js',
        'backend/src/services/mediaCompression.js',
        'backend/src/routes/uploadRoutes.js',
        'frontend/src/components/SocialFeed.js',
        'frontend/src/components/DocumentPreview.css',
        'DOCUMENT_UPLOAD_SETUP.md'
    ];
    
    requiredFiles.forEach(filePath => {
        const fullPath = path.join(__dirname, filePath);
        const exists = fs.existsSync(fullPath);
        console.log(`  ${filePath}: ${exists ? '✅' : '❌'}`);
    });
}

// Exécuter tous les tests
function runAllTests() {
    console.log('🚀 Tests de la fonctionnalité d\'upload de documents\n');
    
    testFileTypeValidation();
    testFileKeyGeneration();
    testEnvironmentConfig();
    testFileStructure();
    
    console.log('\n✨ Tests terminés!');
    console.log('\n📖 Consultez DOCUMENT_UPLOAD_SETUP.md pour les instructions de configuration.');
}

runAllTests();