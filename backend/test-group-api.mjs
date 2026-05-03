import { supabase } from './src/config/supabase.js';

/**
 * Test de création de groupe via l'API
 * Vérifie que le créateur est automatiquement membre
 */

console.log('🧪 Test API - Création de Groupes');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

const API_URL = 'http://localhost:3000';

async function testGroupCreationViaAPI() {
    try {
        // Étape 1: Trouver un étudiant de test
        console.log('1️⃣ Recherche d\'un étudiant de test...');
        const { data: students, error: studentsError } = await supabase
            .from('students')
            .select('id, uid, first_name, last_name, email')
            .limit(1);

        if (studentsError || !students || students.length === 0) {
            console.log('❌ Aucun étudiant trouvé');
            return;
        }

        const testStudent = students[0];
        console.log(`   ✅ Étudiant: ${testStudent.first_name} ${testStudent.last_name}`);
        console.log(`   📝 UID: ${testStudent.uid}\n`);

        // Étape 2: Créer une communauté via l'API
        console.log('2️⃣ Test 1: Création d\'une COMMUNAUTÉ PUBLIQUE via API...');
        const communityName = `Test Communauté ${Date.now()}`;
        
        const communityResponse = await fetch(`${API_URL}/api/students/${testStudent.uid}/communities`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: communityName,
                description: 'Communauté de test automatique'
            })
        });

        if (!communityResponse.ok) {
            const error = await communityResponse.text();
            console.log(`   ❌ Erreur API: ${communityResponse.status} - ${error}\n`);
        } else {
            const community = await communityResponse.json();
            console.log(`   ✅ Communauté créée: ${community.id}`);
            console.log(`   📝 Nom: ${community.name}\n`);

            // Attendre un peu
            await new Promise(resolve => setTimeout(resolve, 1500));

            // Vérifier l'appartenance
            console.log('3️⃣ Vérification de l\'appartenance à la communauté...');
            const { data: membership1, error: err1 } = await supabase
                .from('student_groups')
                .select('*')
                .eq('group_id', community.id)
                .eq('student_id', testStudent.id)
                .maybeSingle();

            if (membership1) {
                console.log('   ✅ Le créateur EST membre de la communauté!');
                console.log(`   📝 Status: ${membership1.status}\n`);
            } else {
                console.log('   ❌ Le créateur N\'EST PAS membre de la communauté!\n');
            }

            // Nettoyer
            await supabase.from('student_groups').delete().eq('group_id', community.id);
            await supabase.from('organization_groups').delete().eq('id', community.id);
        }

        // Étape 3: Créer un groupe privé via l'API
        console.log('4️⃣ Test 2: Création d\'un GROUPE PRIVÉ via API...');
        const groupName = `Test Groupe Privé ${Date.now()}`;
        
        const groupResponse = await fetch(`${API_URL}/api/students/${testStudent.uid}/private-groups`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: groupName,
                description: 'Groupe privé de test automatique'
            })
        });

        if (!groupResponse.ok) {
            const error = await groupResponse.text();
            console.log(`   ❌ Erreur API: ${groupResponse.status} - ${error}\n`);
        } else {
            const group = await groupResponse.json();
            console.log(`   ✅ Groupe privé créé: ${group.id}`);
            console.log(`   📝 Nom: ${group.name}\n`);

            // Attendre un peu
            await new Promise(resolve => setTimeout(resolve, 1500));

            // Vérifier l'appartenance
            console.log('5️⃣ Vérification de l\'appartenance au groupe privé...');
            const { data: membership2, error: err2 } = await supabase
                .from('student_groups')
                .select('*')
                .eq('group_id', group.id)
                .eq('student_id', testStudent.id)
                .maybeSingle();

            if (membership2) {
                console.log('   ✅ Le créateur EST membre du groupe privé!');
                console.log(`   📝 Status: ${membership2.status}\n`);
            } else {
                console.log('   ❌ Le créateur N\'EST PAS membre du groupe privé!\n');
            }

            // Nettoyer
            await supabase.from('student_groups').delete().eq('group_id', group.id);
            await supabase.from('organization_groups').delete().eq('id', group.id);
        }

        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('✅ Tests terminés!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    } catch (error) {
        console.error('❌ Erreur fatale:', error);
    }
}

// Exécuter le test
testGroupCreationViaAPI();
