import { supabase } from './src/config/supabase.js';

async function fixRepostComments() {
    console.log('🔧 Diagnostic et correction des reposts et commentaires\n');

    try {
        // 1. Vérifier la structure des tables
        console.log('📋 Vérification des tables...');
        
        const { data: posts, error: postsError } = await supabase
            .from('social_posts')
            .select('id, content, media_type, original_post_id, author_id, comments_count')
            .eq('media_type', 'repost')
            .limit(5);

        if (postsError) {
            console.log('❌ Erreur récupération reposts:', postsError.message);
            return;
        }

        console.log(`✅ ${posts?.length || 0} repost(s) trouvé(s)`);

        // 2. Vérifier les commentaires
        if (posts && posts.length > 0) {
            console.log('\n📝 Vérification des commentaires sur reposts...');
            
            for (const post of posts) {
                const { data: comments, error: commentsError } = await supabase
                    .from('social_comments')
                    .select('id, content, author_id, created_at')
                    .eq('post_id', post.id);

                if (commentsError) {
                    console.log(`❌ Erreur commentaires pour post ${post.id}:`, commentsError.message);
                    continue;
                }

                console.log(`Post ${post.id} (repost): ${comments?.length || 0} commentaire(s)`);
                console.log(`  Compteur DB: ${post.comments_count || 0}`);
                
                if ((comments?.length || 0) !== (post.comments_count || 0)) {
                    console.log(`  ⚠️  Désynchronisation détectée !`);
                }
            }
        }

        // 3. Tester la création d'un commentaire sur repost
        console.log('\n🧪 Test création commentaire sur repost...');
        
        if (posts && posts.length > 0) {
            const testPost = posts[0];
            
            // Créer un commentaire de test
            const { data: newComment, error: commentError } = await supabase
                .from('social_comments')
                .insert({
                    post_id: testPost.id,
                    author_id: testPost.author_id,
                    author_type: 'student',
                    content: 'Test commentaire repost - ' + Date.now()
                })
                .select()
                .single();

            if (commentError) {
                console.log('❌ Erreur création commentaire test:', commentError.message);
            } else {
                console.log('✅ Commentaire test créé:', newComment.id);
                
                // Vérifier que le compteur s'est mis à jour
                const { data: updatedPost } = await supabase
                    .from('social_posts')
                    .select('comments_count')
                    .eq('id', testPost.id)
                    .single();

                console.log(`Compteur après ajout: ${updatedPost?.comments_count || 0}`);
                
                // Nettoyer le test
                await supabase
                    .from('social_comments')
                    .delete()
                    .eq('id', newComment.id);
                
                console.log('🧹 Commentaire test supprimé');
            }
        }

        // 4. Vérifier les triggers de comptage
        console.log('\n🔍 Vérification des triggers de comptage...');
        
        const { data: triggers, error: triggersError } = await supabase
            .rpc('check_comment_triggers');

        if (triggersError) {
            console.log('⚠️  Impossible de vérifier les triggers (fonction manquante)');
            console.log('💡 Solution: Créer les triggers de comptage automatique');
        } else {
            console.log('✅ Triggers vérifiés');
        }

        // 5. Statistiques générales
        console.log('\n📊 Statistiques générales:');
        
        const [postsCount, commentsCount, repostsCount] = await Promise.all([
            supabase.from('social_posts').select('*', { count: 'exact', head: true }),
            supabase.from('social_comments').select('*', { count: 'exact', head: true }),
            supabase.from('social_posts').select('*', { count: 'exact', head: true }).eq('media_type', 'repost')
        ]);

        console.log(`   Posts totaux: ${postsCount.count || 0}`);
        console.log(`   Reposts: ${repostsCount.count || 0}`);
        console.log(`   Commentaires totaux: ${commentsCount.count || 0}`);

        console.log('\n✨ Diagnostic terminé !');
        
        console.log('\n📋 Solutions recommandées:');
        console.log('1. Vérifier que les commentaires s\'affichent bien dans le frontend');
        console.log('2. S\'assurer que les compteurs se mettent à jour automatiquement');
        console.log('3. Tester la création de commentaires sur reposts');
        console.log('4. Vérifier que les notifications fonctionnent');

    } catch (error) {
        console.error('❌ Erreur lors du diagnostic:', error);
    }
}

fixRepostComments().catch(console.error);