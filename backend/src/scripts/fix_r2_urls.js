import { supabase } from '../config/supabase.js';

/**
 * Script pour corriger les URLs R2 dans la base de données
 * Remplace l'ancien endpoint par le nouveau domaine R2.dev
 */

const OLD_URL = 'https://5d44288e485c1dbbf0f575bdf886387c.r2.cloudflarestorage.com/brainet-media';
const NEW_URL = 'https://pub-13c89ef678914d929bc2329478dd3849.r2.dev';

async function fixR2Urls() {
    console.log('🔧 Correction des URLs R2...\n');
    
    let totalFixed = 0;
    
    try {
        // 1. Corriger les posts (media_url)
        console.log('📝 Correction des posts...');
        const { data: posts, error: postsError } = await supabase
            .from('social_posts')
            .select('id, media_url')
            .like('media_url', `${OLD_URL}%`);
        
        if (postsError) throw postsError;
        
        if (posts && posts.length > 0) {
            for (const post of posts) {
                const newUrl = post.media_url.replace(OLD_URL, NEW_URL);
                const { error } = await supabase
                    .from('social_posts')
                    .update({ media_url: newUrl })
                    .eq('id', post.id);
                
                if (error) {
                    console.error(`❌ Erreur post ${post.id}:`, error);
                } else {
                    console.log(`✅ Post ${post.id}: ${newUrl}`);
                    totalFixed++;
                }
            }
        } else {
            console.log('   Aucun post à corriger');
        }
        
        // 2. Corriger les avatars étudiants
        console.log('\n👤 Correction des avatars étudiants...');
        const { data: students, error: studentsError } = await supabase
            .from('students')
            .select('id, avatar_url')
            .like('avatar_url', `${OLD_URL}%`);
        
        if (studentsError) throw studentsError;
        
        if (students && students.length > 0) {
            for (const student of students) {
                const newUrl = student.avatar_url.replace(OLD_URL, NEW_URL);
                const { error } = await supabase
                    .from('students')
                    .update({ avatar_url: newUrl })
                    .eq('id', student.id);
                
                if (error) {
                    console.error(`❌ Erreur student ${student.id}:`, error);
                } else {
                    console.log(`✅ Student ${student.id}`);
                    totalFixed++;
                }
            }
        } else {
            console.log('   Aucun avatar étudiant à corriger');
        }
        
        // 3. Corriger les covers étudiants
        console.log('\n🖼️  Correction des covers étudiants...');
        const { data: studentCovers, error: studentCoversError } = await supabase
            .from('students')
            .select('id, cover_url')
            .like('cover_url', `${OLD_URL}%`);
        
        if (studentCoversError) throw studentCoversError;
        
        if (studentCovers && studentCovers.length > 0) {
            for (const student of studentCovers) {
                const newUrl = student.cover_url.replace(OLD_URL, NEW_URL);
                const { error } = await supabase
                    .from('students')
                    .update({ cover_url: newUrl })
                    .eq('id', student.id);
                
                if (error) {
                    console.error(`❌ Erreur cover student ${student.id}:`, error);
                } else {
                    console.log(`✅ Cover student ${student.id}`);
                    totalFixed++;
                }
            }
        } else {
            console.log('   Aucun cover étudiant à corriger');
        }
        
        // 4. Corriger les avatars organisations
        console.log('\n🏢 Correction des avatars organisations...');
        const { data: orgs, error: orgsError } = await supabase
            .from('organizations')
            .select('id, avatar_url')
            .like('avatar_url', `${OLD_URL}%`);
        
        if (orgsError) throw orgsError;
        
        if (orgs && orgs.length > 0) {
            for (const org of orgs) {
                const newUrl = org.avatar_url.replace(OLD_URL, NEW_URL);
                const { error } = await supabase
                    .from('organizations')
                    .update({ avatar_url: newUrl })
                    .eq('id', org.id);
                
                if (error) {
                    console.error(`❌ Erreur org ${org.id}:`, error);
                } else {
                    console.log(`✅ Org ${org.id}`);
                    totalFixed++;
                }
            }
        } else {
            console.log('   Aucun avatar organisation à corriger');
        }
        
        // 5. Corriger les covers organisations
        console.log('\n🖼️  Correction des covers organisations...');
        const { data: orgCovers, error: orgCoversError } = await supabase
            .from('organizations')
            .select('id, cover_url')
            .like('cover_url', `${OLD_URL}%`);
        
        if (orgCoversError) throw orgCoversError;
        
        if (orgCovers && orgCovers.length > 0) {
            for (const org of orgCovers) {
                const newUrl = org.cover_url.replace(OLD_URL, NEW_URL);
                const { error } = await supabase
                    .from('organizations')
                    .update({ cover_url: newUrl })
                    .eq('id', org.id);
                
                if (error) {
                    console.error(`❌ Erreur cover org ${org.id}:`, error);
                } else {
                    console.log(`✅ Cover org ${org.id}`);
                    totalFixed++;
                }
            }
        } else {
            console.log('   Aucun cover organisation à corriger');
        }
        
        // 6. Corriger les messages (content pour les médias)
        console.log('\n💬 Correction des messages...');
        const { data: messages, error: messagesError } = await supabase
            .from('direct_messages')
            .select('id, content, media_type')
            .like('content', `${OLD_URL}%`)
            .in('media_type', ['image', 'video', 'audio', 'document']);
        
        if (messagesError) throw messagesError;
        
        if (messages && messages.length > 0) {
            for (const message of messages) {
                const newUrl = message.content.replace(OLD_URL, NEW_URL);
                const { error } = await supabase
                    .from('direct_messages')
                    .update({ content: newUrl })
                    .eq('id', message.id);
                
                if (error) {
                    console.error(`❌ Erreur message ${message.id}:`, error);
                } else {
                    console.log(`✅ Message ${message.id} (${message.media_type})`);
                    totalFixed++;
                }
            }
        } else {
            console.log('   Aucun message à corriger');
        }
        
        // 7. Corriger les groupes (avatar_url et cover_url)
        console.log('\n👥 Correction des groupes...');
        const { data: groups, error: groupsError } = await supabase
            .from('organization_groups')
            .select('id, avatar_url, cover_url')
            .or(`avatar_url.like.${OLD_URL}%,cover_url.like.${OLD_URL}%`);
        
        if (groupsError) throw groupsError;
        
        if (groups && groups.length > 0) {
            for (const group of groups) {
                const updates = {};
                if (group.avatar_url && group.avatar_url.includes(OLD_URL)) {
                    updates.avatar_url = group.avatar_url.replace(OLD_URL, NEW_URL);
                }
                if (group.cover_url && group.cover_url.includes(OLD_URL)) {
                    updates.cover_url = group.cover_url.replace(OLD_URL, NEW_URL);
                }
                
                if (Object.keys(updates).length > 0) {
                    const { error } = await supabase
                        .from('organization_groups')
                        .update(updates)
                        .eq('id', group.id);
                    
                    if (error) {
                        console.error(`❌ Erreur group ${group.id}:`, error);
                    } else {
                        console.log(`✅ Group ${group.id}`);
                        totalFixed++;
                    }
                }
            }
        } else {
            console.log('   Aucun groupe à corriger');
        }
        
        console.log(`\n✅ Correction terminée! ${totalFixed} URLs mises à jour`);
        
    } catch (error) {
        console.error('❌ Erreur:', error);
        process.exit(1);
    }
}

// Exécuter le script
fixR2Urls()
    .then(() => {
        console.log('\n🎉 Script terminé avec succès!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('❌ Erreur fatale:', error);
        process.exit(1);
    });
