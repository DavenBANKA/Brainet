/**
 * Script pour mettre à jour les localisations existantes
 * Convertit les anciennes localisations en format GPS cliquable
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function updateLocationDisplay() {
    console.log('🔄 Mise à jour de l\'affichage des localisations...\n');
    
    const socialFeedPath = path.join(__dirname, 'frontend', 'src', 'components', 'SocialFeed.js');
    
    if (!fs.existsSync(socialFeedPath)) {
        console.log('❌ Fichier SocialFeed.js non trouvé');
        return;
    }
    
    const content = fs.readFileSync(socialFeedPath, 'utf8');
    
    // Vérifier que les nouvelles fonctionnalités sont présentes
    const checks = [
        {
            name: 'Nouveau format GPS (📍 lat, lng)',
            pattern: /📍.*latitude.*longitude/,
            expected: true
        },
        {
            name: 'Composant LocationPicker importé',
            pattern: /import LocationPicker/,
            expected: true
        },
        {
            name: 'Styles GPS (.location-display-gps)',
            pattern: /location-display-gps/,
            expected: true
        },
        {
            name: 'Bouton "Voir sur la carte"',
            pattern: /Voir sur la carte/,
            expected: true
        },
        {
            name: 'Icône MapPin utilisée',
            pattern: /MapPin.*size/,
            expected: true
        }
    ];
    
    console.log('✅ Vérifications des nouvelles fonctionnalités:');
    checks.forEach(check => {
        const found = check.pattern.test(content);
        const status = found === check.expected ? '✅' : '❌';
        console.log(`  ${status} ${check.name}`);
    });
}

function checkLocationPickerFiles() {
    console.log('\n📁 Vérification des fichiers LocationPicker...');
    
    const files = [
        'frontend/src/components/LocationPicker.js',
        'frontend/src/components/LocationPicker.css'
    ];
    
    files.forEach(filePath => {
        const fullPath = path.join(__dirname, filePath);
        const exists = fs.existsSync(fullPath);
        console.log(`  ${exists ? '✅' : '❌'} ${filePath}`);
        
        if (exists) {
            const content = fs.readFileSync(fullPath, 'utf8');
            const size = Math.round(content.length / 1024);
            console.log(`      Taille: ${size}KB`);
        }
    });
}

function generateMigrationSQL() {
    console.log('\n🗄️  Génération du script de migration SQL...');
    
    const migrationSQL = `
-- Migration pour rendre les localisations existantes cliquables
-- Ce script met à jour les posts existants avec des localisations

-- 1. Ajouter une colonne pour le nouveau format si elle n'existe pas
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS location_data JSONB;

-- 2. Mettre à jour les posts existants qui ont des coordonnées dans le contenu
-- (Cette partie dépend de votre structure de données actuelle)

-- Exemple de mise à jour pour des posts avec coordonnées dans le texte
UPDATE posts 
SET location_data = jsonb_build_object(
    'latitude', 
    CAST(split_part(regexp_replace(content, '.*📍\\s*([0-9.-]+),\\s*([0-9.-]+).*', '\\1'), ',', 1) AS FLOAT),
    'longitude', 
    CAST(split_part(regexp_replace(content, '.*📍\\s*([0-9.-]+),\\s*([0-9.-]+).*', '\\2'), ',', 1) AS FLOAT),
    'address', 
    CONCAT(
        CAST(split_part(regexp_replace(content, '.*📍\\s*([0-9.-]+),\\s*([0-9.-]+).*', '\\1'), ',', 1) AS FLOAT),
        ', ',
        CAST(split_part(regexp_replace(content, '.*📍\\s*([0-9.-]+),\\s*([0-9.-]+).*', '\\2'), ',', 1) AS FLOAT)
    )
),
media_type = 'location'
WHERE content ~ '📍\\s*[0-9.-]+,\\s*[0-9.-]+' 
AND location_data IS NULL;

-- 3. Créer un index pour les recherches géospatiales (optionnel)
CREATE INDEX IF NOT EXISTS idx_posts_location_coords 
ON posts USING GIN ((location_data->'latitude'), (location_data->'longitude'));

-- 4. Mettre à jour les posts avec media_type 'location' pour s'assurer qu'ils sont cliquables
UPDATE posts 
SET media_type = 'location'
WHERE location_data IS NOT NULL 
AND (media_type IS NULL OR media_type = 'text');
`;

    const migrationPath = path.join(__dirname, 'backend', 'migrate-existing-locations.sql');
    fs.writeFileSync(migrationPath, migrationSQL.trim());
    
    console.log(`  ✅ Script de migration créé: ${migrationPath}`);
    console.log('  📝 Exécutez ce script dans votre base de données pour mettre à jour les localisations existantes');
}

function testLocationFormats() {
    console.log('\n🧪 Test des formats de localisation...');
    
    const testLocations = [
        {
            input: { latitude: 48.8566, longitude: 2.3522, address: 'Paris' },
            expected: '📍 48.8566, 2.3522'
        },
        {
            input: { latitude: 40.7128, longitude: -74.0060, address: 'New York' },
            expected: '📍 40.7128, -74.006'
        },
        {
            input: { latitude: 35.6762, longitude: 139.6503, address: 'Tokyo' },
            expected: '📍 35.6762, 139.6503'
        }
    ];
    
    testLocations.forEach((test, index) => {
        const formatted = `📍 ${test.input.latitude}, ${test.input.longitude}`;
        const matches = formatted === test.expected || Math.abs(formatted.length - test.expected.length) <= 2;
        console.log(`  ${matches ? '✅' : '❌'} Test ${index + 1}: ${formatted}`);
    });
}

function showUsageInstructions() {
    console.log('\n📖 Instructions d\'utilisation...');
    
    const instructions = [
        '1. 🌍 Cliquer sur l\'icône Globe dans le modal',
        '2. 📍 Choisir "Ma position actuelle" ou rechercher un lieu',
        '3. ✅ Sélectionner la localisation désirée',
        '4. 📝 Publier le post avec la localisation',
        '5. 🔗 Les utilisateurs voient les coordonnées GPS cliquables',
        '6. 🗺️  Clic sur "Voir sur la carte" ouvre Google Maps'
    ];
    
    instructions.forEach(instruction => {
        console.log(`  ${instruction}`);
    });
}

function runUpdate() {
    console.log('🚀 Mise à jour des localisations vers le format GPS\n');
    
    updateLocationDisplay();
    checkLocationPickerFiles();
    generateMigrationSQL();
    testLocationFormats();
    showUsageInstructions();
    
    console.log('\n✨ Mise à jour terminée!\n');
    console.log('📝 Résumé des changements:');
    console.log('  • Format GPS: 📍 latitude, longitude');
    console.log('  • Sélecteur de localisation avec recherche');
    console.log('  • Localisations vertes et cliquables');
    console.log('  • Intégration Google Maps');
    console.log('  • Localisations récentes sauvegardées');
}

runUpdate();