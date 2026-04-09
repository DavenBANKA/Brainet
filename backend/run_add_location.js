const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ ERREUR: Variables d\'environnement manquantes');
    console.error('Assurez-vous que SUPABASE_URL et SUPABASE_SERVICE_KEY sont définis dans .env');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runMigration() {
    console.log('🚀 Démarrage de la migration: Ajout de la colonne location');
    console.log('📍 Table cible: social_posts');
    console.log('');

    try {
        // Lire le fichier SQL
        const sqlPath = path.join(__dirname, 'add_location_column.sql');
        const sqlContent = fs.readFileSync(sqlPath, 'utf8');

        console.log('📄 Lecture du fichier SQL...');
        console.log('');

        // Exécuter la migration
        console.log('⚙️  Exécution de la migration...');
        const { data, error } = await supabase.rpc('exec_sql', { sql: sqlContent });

        if (error) {
            // Si la fonction exec_sql n'existe pas, essayer une approche alternative
            console.log('⚠️  Fonction exec_sql non disponible, utilisation de l\'approche alternative...');
            
            // Vérifier si la colonne existe
            const { data: columns, error: checkError } = await supabase
                .from('social_posts')
                .select('*')
                .limit(1);

            if (checkError) {
                throw checkError;
            }

            console.log('');
            console.log('📋 INSTRUCTIONS MANUELLES:');
            console.log('');
            console.log('La migration automatique n\'est pas disponible.');
            console.log('Veuillez exécuter le fichier SQL manuellement:');
            console.log('');
            console.log('1. Ouvrez votre Dashboard Supabase');
            console.log('2. Allez dans "SQL Editor"');
            console.log('3. Créez une nouvelle requête');
            console.log('4. Copiez-collez le contenu du fichier: backend/add_location_column.sql');
            console.log('5. Exécutez la requête');
            console.log('');
            console.log('Ou utilisez psql:');
            console.log(`psql "${supabaseUrl}" -f backend/add_location_column.sql`);
            console.log('');
            
            return;
        }

        console.log('✅ Migration exécutée avec succès!');
        console.log('');

        // Vérifier que la colonne a été ajoutée
        console.log('🔍 Vérification de la colonne...');
        const { data: verification, error: verifyError } = await supabase
            .from('social_posts')
            .select('location')
            .limit(1);

        if (verifyError) {
            console.log('⚠️  Impossible de vérifier la colonne:', verifyError.message);
        } else {
            console.log('✅ Colonne location vérifiée et accessible!');
        }

        console.log('');
        console.log('🎉 Migration terminée avec succès!');
        console.log('');
        console.log('📝 Résumé:');
        console.log('   - Colonne ajoutée: location (JSONB)');
        console.log('   - Index créé: idx_social_posts_location (GIN)');
        console.log('   - Valeur par défaut: NULL');
        console.log('');
        console.log('💡 Vous pouvez maintenant publier des posts avec localisation!');

    } catch (error) {
        console.error('');
        console.error('❌ ERREUR lors de la migration:');
        console.error(error.message);
        console.error('');
        console.error('📋 Solution:');
        console.error('Exécutez manuellement le fichier SQL dans votre Dashboard Supabase:');
        console.error('backend/add_location_column.sql');
        process.exit(1);
    }
}

// Exécuter la migration
runMigration();
