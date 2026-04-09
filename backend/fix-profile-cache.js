import { supabase } from './src/config/supabase.js';

async function fixProfileCache() {
    console.log('🔧 Diagnostic et correction du cache des profils\n');

    try {
        // 1. Rechercher les profils avec "Pretty Brainet"
        console.log('🔍 Recherche des profils "Pretty Brainet"...');
        
        const { data: studentsWithPretty, error: studentsError } = await supabase
            .from('students')
            .select('*')
            .or('first_name.ilike.%pretty%,last_name.ilike.%brainet%,name.ilike.%pretty%');

        if (studentsError) {
            console.log('❌ Erreur recherche étudiants:', studentsError.message);
        } else {
            console.log(`📊 ${studentsWithPretty?.length || 0} étudiant(s) trouvé(s) avec "Pretty Brainet":`);
            studentsWithPretty?.forEach(student => {
                console.log(`   - ID: ${student.id}`);
                console.log(`     UID: ${student.uid}`);
                console.log(`     Nom: ${student.first_name} ${student.last_name}`);
                console.log(`     Email: ${student.email}`);
                console.log(`     Créé: ${student.created_at}`);
                console.log('');
            });
        }

        // 2. Rechercher dans les organisations
        const { data: orgsWithPretty, error: orgsError } = await supabase
            .from('organizations')
            .select('*')
            .ilike('name', '%pretty%');

        if (orgsError) {
            console.log('❌ Erreur recherche organisations:', orgsError.message);
        } else {
            console.log(`📊 ${orgsWithPretty?.length || 0} organisation(s) trouvée(s) avec "Pretty":`);
            orgsWithPretty?.forEach(org => {
                console.log(`   - ID: ${org.id}`);
                console.log(`     Nom: ${org.name}`);
                console.log(`     Email: ${org.email}`);
                console.log('');
            });
        }

        // 3. Vérifier les posts récents pour voir les noms affichés
        console.log('📝 Vérification des posts récents...');
        
        const { data: recentPosts, error: postsError } = await supabase
            .from('social_posts')
            .select('id, author_id, author_type, content, created_at')
            .order('created_at', { ascending: false })
            .limit(5);

        if (postsError) {
            console.log('❌ Erreur récupération posts:', postsError.message);
        } else {
            console.log(`📊 ${recentPosts?.length || 0} post(s) récent(s):`);
            
            for (const post of recentPosts || []) {
                console.log(`   Post ${post.id.slice(0, 8)}... par ${post.author_id}`);
                
                // Récupérer les détails de l'auteur
                const table = post.author_type === 'organization' ? 'organizations' : 'students';
                const { data: author } = await supabase
                    .from(table)
                    .select('*')
                    .eq(post.author_type === 'organization' ? 'id' : 'uid', post.author_id)
                    .maybeSingle();

                if (author) {
                    const displayName = post.author_type === 'organization' 
                        ? author.name 
                        : `${author.first_name || ''} ${author.last_name || ''}`.trim();
                    console.log(`     Auteur: ${displayName}`);
                } else {
                    console.log(`     ⚠️  Auteur non trouvé dans ${table}`);
                }
            }
        }

        // 4. Proposer des corrections
        console.log('\n🔧 Actions de correction disponibles:');
        
        if (studentsWithPretty && studentsWithPretty.length > 0) {
            console.log('\n📝 Voulez-vous corriger les profils "Pretty Brainet" ?');
            console.log('   Exemple de correction:');
            
            const student = studentsWithPretty[0];
            console.log(`   UPDATE students SET`);
            console.log(`     first_name = 'Nouveau',`);
            console.log(`     last_name = 'Nom'`);
            console.log(`   WHERE uid = '${student.uid}';`);
        }

        // 5. Vérifier le cache localStorage (instructions)
        console.log('\n💾 Vérification du cache frontend:');
        console.log('   1. Ouvrir DevTools (F12)');
        console.log('   2. Aller dans Application > Local Storage');
        console.log('   3. Supprimer les clés: "user", "token", "organization"');
        console.log('   4. Rafraîchir la page (F5)');
        console.log('   5. Se reconnecter');

        // 6. Script de nettoyage automatique
        console.log('\n🧹 Script de nettoyage automatique:');
        console.log('   localStorage.clear();');
        console.log('   sessionStorage.clear();');
        console.log('   location.reload();');

        console.log('\n✨ Diagnostic terminé !');

    } catch (error) {
        console.error('❌ Erreur lors du diagnostic:', error);
    }
}

// Fonction pour corriger un profil spécifique
async function updateProfile(uid, firstName, lastName) {
    try {
        console.log(`🔄 Mise à jour du profil ${uid}...`);
        
        const { data, error } = await supabase
            .from('students')
            .update({
                first_name: firstName,
                last_name: lastName,
                updated_at: new Date().toISOString()
            })
            .eq('uid', uid)
            .select()
            .single();

        if (error) {
            console.log('❌ Erreur mise à jour:', error.message);
        } else {
            console.log('✅ Profil mis à jour:', data);
            console.log(`   Nouveau nom: ${data.first_name} ${data.last_name}`);
        }
    } catch (error) {
        console.error('❌ Erreur:', error);
    }
}

// Exporter les fonctions pour utilisation
export { fixProfileCache, updateProfile };

// Exécuter le diagnostic si appelé directement
if (import.meta.url === `file://${process.argv[1]}`) {
    fixProfileCache().catch(console.error);
}