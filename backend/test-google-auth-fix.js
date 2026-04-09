import { supabase } from './src/config/supabase.js';
import fs from 'fs';

async function testGoogleAuthFix() {
    console.log('🔧 Test et correction de l\'authentification Google\n');

    try {
        // 1. Vérifier la structure de la table students
        console.log('📋 Vérification de la structure de la table students...');
        
        const { data: columns, error: columnsError } = await supabase
            .rpc('get_table_columns', { table_name: 'students' });

        if (columnsError) {
            console.log('⚠️  Impossible de vérifier les colonnes, application du schéma...');
            
            // Lire et exécuter le script SQL
            const sqlScript = fs.readFileSync('./fix-firebase-auth-schema.sql', 'utf8');
            console.log('📝 Application du schéma de correction...');
            
            // Note: Supabase ne permet pas l'exécution directe de scripts SQL complexes
            // Il faut les exécuter manuellement dans l'interface Supabase
            console.log('⚠️  Veuillez exécuter le script fix-firebase-auth-schema.sql dans Supabase SQL Editor');
        } else {
            console.log('✅ Structure de table vérifiée');
        }

        // 2. Tester la création d'un profil Firebase
        console.log('\n🧪 Test de création de profil Firebase...');
        
        const testUser = {
            uid: 'test-firebase-uid-' + Date.now(),
            email: 'test.google@example.com',
            firstName: 'Jean',
            lastName: 'Dupont',
            displayName: 'Jean Dupont',
            photoURL: 'https://example.com/avatar.jpg',
            provider: 'google'
        };

        const { data: newStudent, error: createError } = await supabase
            .from('students')
            .insert({
                uid: testUser.uid,
                first_name: testUser.firstName,
                last_name: testUser.lastName,
                email: testUser.email,
                avatar_url: testUser.photoURL,
                auth_provider: testUser.provider,
                organization_id: null
            })
            .select()
            .single();

        if (createError) {
            console.log('❌ Erreur création profil test:', createError.message);
            
            if (createError.message.includes('column "uid" of relation "students" does not exist')) {
                console.log('\n🔧 Solution: Exécutez le script SQL suivant dans Supabase:');
                console.log('ALTER TABLE students ADD COLUMN uid VARCHAR(255) UNIQUE;');
                console.log('ALTER TABLE students ADD COLUMN auth_provider VARCHAR(50) DEFAULT \'email\';');
                console.log('ALTER TABLE students ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;');
            }
        } else {
            console.log('✅ Profil test créé avec succès:', {
                uid: newStudent.uid,
                name: `${newStudent.first_name} ${newStudent.last_name}`,
                email: newStudent.email
            });

            // Nettoyer le test
            await supabase.from('students').delete().eq('uid', testUser.uid);
            console.log('🧹 Profil test supprimé');
        }

        // 3. Vérifier les étudiants existants sans uid
        console.log('\n📊 Vérification des étudiants existants...');
        
        const { data: studentsWithoutUid, error: checkError } = await supabase
            .from('students')
            .select('id, first_name, last_name, email, uid')
            .is('uid', null)
            .limit(5);

        if (checkError) {
            console.log('⚠️  Erreur vérification étudiants:', checkError.message);
        } else if (studentsWithoutUid && studentsWithoutUid.length > 0) {
            console.log(`⚠️  ${studentsWithoutUid.length} étudiant(s) sans UID trouvé(s):`);
            studentsWithoutUid.forEach(student => {
                console.log(`   - ${student.first_name} ${student.last_name} (${student.email})`);
            });
            
            console.log('\n🔧 Pour corriger, exécutez:');
            console.log('UPDATE students SET uid = id::text WHERE uid IS NULL;');
        } else {
            console.log('✅ Tous les étudiants ont un UID');
        }

        // 4. Statistiques
        console.log('\n📈 Statistiques des étudiants:');
        
        const { data: stats, error: statsError } = await supabase
            .from('students')
            .select('auth_provider, count(*)', { count: 'exact' });

        if (!statsError && stats) {
            const totalCount = await supabase
                .from('students')
                .select('*', { count: 'exact', head: true });
            
            console.log(`   Total: ${totalCount.count || 0} étudiant(s)`);
            
            // Compter par provider
            const { data: providerStats } = await supabase
                .from('students')
                .select('auth_provider')
                .not('auth_provider', 'is', null);

            const providers = {};
            providerStats?.forEach(s => {
                providers[s.auth_provider || 'email'] = (providers[s.auth_provider || 'email'] || 0) + 1;
            });

            Object.entries(providers).forEach(([provider, count]) => {
                console.log(`   ${provider}: ${count} étudiant(s)`);
            });
        }

        console.log('\n✨ Test terminé !');
        console.log('\n📋 Actions recommandées:');
        console.log('1. Exécuter fix-firebase-auth-schema.sql dans Supabase SQL Editor');
        console.log('2. Redémarrer le serveur backend');
        console.log('3. Tester la connexion Google sur le frontend');
        console.log('4. Vérifier que les profils se créent automatiquement');

    } catch (error) {
        console.error('❌ Erreur lors du test:', error);
    }
}

testGoogleAuthFix().catch(console.error);