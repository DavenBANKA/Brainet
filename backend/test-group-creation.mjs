import { supabase } from './src/config/supabase.js';

/**
 * Script de test pour vérifier la création de groupes
 * Teste que le créateur est automatiquement membre
 */

console.log('🧪 Test de Création de Groupes');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

async function testGroupCreation() {
    try {
        // Étape 1: Trouver un étudiant de test
        console.log('1️⃣ Recherche d\'un étudiant de test...');
        const { data: students, error: studentsError } = await supabase
            .from('students')
            .select('id, uid, first_name, last_name, email')
            .limit(1);

        if (studentsError) {
            console.error('❌ Erreur:', studentsError);
            return;
        }

        if (!students || students.length === 0) {
            console.log('❌ Aucun étudiant trouvé dans la base de données');
            console.log('💡 Créez d\'abord un compte étudiant pour tester');
            return;
        }

        const testStudent = students[0];
        console.log(`   ✅ Étudiant trouvé: ${testStudent.first_name} ${testStudent.last_name} (${testStudent.email})`);
        console.log(`   📝 ID: ${testStudent.id}\n`);

        // Étape 2: Créer un groupe de test
        const testGroupName = `Test Groupe ${Date.now()}`;
        console.log('2️⃣ Création d\'un groupe de test...');
        console.log(`   📝 Nom: ${testGroupName}`);

        const { data: newGroup, error: createError } = await supabase
            .from('organization_groups')
            .insert({
                name: testGroupName,
                description: 'Groupe créé automatiquement pour tester la fonctionnalité',
                type: 'public',
                created_by: testStudent.id
            })
            .select()
            .single();

        if (createError) {
            console.error('❌ Erreur création:', createError);
            return;
        }

        console.log(`   ✅ Groupe créé: ${newGroup.id}\n`);

        // Attendre un peu pour que les triggers s'exécutent
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Étape 3: Vérifier que le créateur est membre
        console.log('3️⃣ Vérification de l\'appartenance...');
        const { data: membership, error: membershipError } = await supabase
            .from('student_groups')
            .select('*')
            .eq('group_id', newGroup.id)
            .eq('student_id', testStudent.id)
            .maybeSingle();

        if (membershipError) {
            console.error('❌ Erreur vérification:', membershipError);
        }

        if (membership) {
            console.log('   ✅ Le créateur est bien membre du groupe!');
            console.log(`   📝 Status: ${membership.status}`);
            console.log(`   📅 Rejoint le: ${membership.joined_at}\n`);
        } else {
            console.log('   ❌ Le créateur N\'EST PAS membre du groupe!');
            console.log('   ⚠️  Le bug n\'est pas corrigé\n');
        }

        // Étape 4: Vérifier via l'API de liste des groupes
        console.log('4️⃣ Vérification via la liste des groupes...');
        const { data: userGroups, error: listError } = await supabase
            .from('student_groups')
            .select(`
                group_id,
                organization_groups (
                    id,
                    name,
                    type
                )
            `)
            .eq('student_id', testStudent.id);

        if (listError) {
            console.error('❌ Erreur liste:', listError);
        } else {
            const foundGroup = userGroups.find(g => g.group_id === newGroup.id);
            if (foundGroup) {
                console.log('   ✅ Le groupe apparaît dans la liste des groupes de l\'utilisateur!');
                console.log(`   📝 Nom: ${foundGroup.organization_groups.name}\n`);
            } else {
                console.log('   ❌ Le groupe N\'apparaît PAS dans la liste!\n');
            }
        }

        // Étape 5: Nettoyer (supprimer le groupe de test)
        console.log('5️⃣ Nettoyage...');
        
        // Supprimer l'appartenance
        await supabase
            .from('student_groups')
            .delete()
            .eq('group_id', newGroup.id);

        // Supprimer le groupe
        const { error: deleteError } = await supabase
            .from('organization_groups')
            .delete()
            .eq('id', newGroup.id);

        if (deleteError) {
            console.log('   ⚠️  Erreur nettoyage:', deleteError.message);
        } else {
            console.log('   ✅ Groupe de test supprimé\n');
        }

        // Résumé
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        if (membership) {
            console.log('✅ TEST RÉUSSI!');
            console.log('💡 Le créateur est automatiquement membre du groupe');
        } else {
            console.log('❌ TEST ÉCHOUÉ!');
            console.log('💡 Le créateur n\'est pas automatiquement membre');
            console.log('💡 Vérifiez que le serveur a bien été redémarré');
        }
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    } catch (error) {
        console.error('❌ Erreur fatale:', error);
    }
}

// Exécuter le test
testGroupCreation();
