import { supabase } from './src/config/supabase.js';

/**
 * Script pour réparer les appartenances aux groupes
 * Ajoute automatiquement les créateurs comme membres de leurs groupes
 */

console.log('🔧 Réparation des Appartenances aux Groupes');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

try {
    // Étape 1: Récupérer tous les groupes avec leurs créateurs
    console.log('1️⃣ Récupération des groupes...');
    const { data: groups, error: groupsError } = await supabase
        .from('organization_groups')
        .select('id, name, type, created_by')
        .not('created_by', 'is', null);

    if (groupsError) {
        console.error('❌ Erreur:', groupsError);
        process.exit(1);
    }

    console.log(`   ✅ ${groups.length} groupes trouvés\n`);

    // Étape 2: Pour chaque groupe, vérifier si le créateur est membre
    console.log('2️⃣ Vérification des appartenances...\n');
    
    let fixed = 0;
    let alreadyOk = 0;
    let errors = 0;

    for (const group of groups) {
        // Vérifier si le créateur est déjà membre
        const { data: membership, error: checkError } = await supabase
            .from('student_groups')
            .select('id')
            .eq('group_id', group.id)
            .eq('student_id', group.created_by)
            .maybeSingle();

        if (checkError) {
            console.error(`   ❌ Erreur vérification groupe ${group.name}:`, checkError.message);
            errors++;
            continue;
        }

        if (membership) {
            console.log(`   ✅ ${group.name} (${group.type}) - Créateur déjà membre`);
            alreadyOk++;
            continue;
        }

        // Le créateur n'est pas membre, l'ajouter
        console.log(`   🔧 ${group.name} (${group.type}) - Ajout du créateur...`);
        
        const { error: insertError } = await supabase
            .from('student_groups')
            .insert({
                group_id: group.id,
                student_id: group.created_by,
                status: 'active'
            });

        if (insertError) {
            if (insertError.code === '23505') {
                // Doublon (race condition)
                console.log(`   ✅ ${group.name} - Créateur déjà ajouté`);
                alreadyOk++;
            } else {
                console.error(`   ❌ ${group.name} - Erreur:`, insertError.message);
                errors++;
            }
        } else {
            console.log(`   ✅ ${group.name} - Créateur ajouté avec succès`);
            fixed++;
        }
    }

    // Résumé
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 Résumé:');
    console.log(`   ✅ Déjà OK: ${alreadyOk}`);
    console.log(`   🔧 Réparés: ${fixed}`);
    console.log(`   ❌ Erreurs: ${errors}`);
    console.log(`   📊 Total: ${groups.length}\n`);

    if (fixed > 0) {
        console.log('✅ Réparation terminée avec succès!');
        console.log('💡 Les créateurs peuvent maintenant accéder à leurs groupes\n');
    } else if (alreadyOk === groups.length) {
        console.log('✅ Tous les groupes sont déjà OK!');
        console.log('💡 Aucune réparation nécessaire\n');
    } else {
        console.log('⚠️  Réparation terminée avec des erreurs');
        console.log('💡 Vérifiez les logs ci-dessus\n');
    }

} catch (error) {
    console.error('❌ Erreur fatale:', error);
    process.exit(1);
}
