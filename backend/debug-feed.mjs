/**
 * debug-feed.mjs
 * Script de diagnostic pour analyser pourquoi les posts normaux 
 * n'apparaissent pas dans le feed.
 * 
 * Lancer avec : node debug-feed.mjs
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY
);

async function debug() {
    console.log('\n========== DIAGNOSTIC FEED ==========\n');

    // 1. Récupérer les 50 derniers posts (sans filtre)
    const { data: allPosts, error } = await supabase
        .from('social_posts')
        .select('id, media_type, media_url, content, deleted_at, created_at')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(50);

    if (error) {
        console.error('❌ Erreur Supabase:', error.message);
        return;
    }

    console.log(`📦 Total posts trouvés (50 derniers, non supprimés): ${allPosts.length}\n`);

    // 2. Catégoriser chaque post
    let normalPosts = [];
    let slidePosts = [];
    let albumPosts = [];
    let otherPosts = [];

    for (const post of allPosts) {
        if (post.media_type === 'album') {
            albumPosts.push(post);
            continue;
        }

        if (!post.media_url) {
            normalPosts.push(post);
            continue;
        }

        // Tenter le parse JSON
        try {
            const mu = typeof post.media_url === 'object'
                ? post.media_url
                : JSON.parse(post.media_url);

            if (mu?.parentAlbumId) {
                slidePosts.push({ ...post, _parentAlbumId: mu.parentAlbumId });
            } else if (Array.isArray(mu)) {
                normalPosts.push(post); // JSON array d'URLs → post normal avec images
            } else if (mu?.slides) {
                albumPosts.push(post); // post album (double vérification)
            } else {
                normalPosts.push(post);
            }
        } catch {
            // media_url est une string simple (URL directe) → post normal
            normalPosts.push(post);
        }
    }

    console.log('📊 Répartition des posts:');
    console.log(`   ✅ Posts normaux (feed)   : ${normalPosts.length}`);
    console.log(`   🖼️  Posts album (parent)  : ${albumPosts.length}`);
    console.log(`   📄 Slides (parent_album)  : ${slidePosts.length}`);
    console.log(`   ❓ Autres                 : ${otherPosts.length}`);

    console.log('\n--- Posts normaux (5 premiers) ---');
    normalPosts.slice(0, 5).forEach(p => {
        const muPreview = p.media_url
            ? (String(p.media_url).length > 60 ? String(p.media_url).slice(0, 60) + '...' : String(p.media_url))
            : '(null)';
        console.log(`  [${p.media_type}] id=${p.id.slice(0,8)}... | media_url: ${muPreview}`);
        console.log(`         content: "${(p.content || '').slice(0, 50)}"`);
    });

    console.log('\n--- Slides trouvées (5 premières) ---');
    slidePosts.slice(0, 5).forEach(p => {
        console.log(`  [${p.media_type}] id=${p.id.slice(0,8)}... | parentAlbumId: ${p._parentAlbumId.slice(0,8)}...`);
        console.log(`         content: "${(p.content || '').slice(0, 50)}"`);
    });

    // 3. Simuler le filtre du socialService
    console.log('\n--- Simulation du filtre socialService ---');
    const filtered = allPosts.filter(p => {
        if (!p.media_url) return true;
        try {
            const mu = typeof p.media_url === 'object' ? p.media_url : JSON.parse(p.media_url);
            return !mu?.parentAlbumId;
        } catch {
            return true;
        }
    });

    console.log(`   Posts après filtre parentAlbumId : ${filtered.length}`);
    console.log(`   Posts filtrés (slides)            : ${allPosts.length - filtered.length}`);

    // 4. Vérifier s'il y a des posts avec media_url mal formé
    console.log('\n--- Vérification media_url mal formé ---');
    let malformed = 0;
    for (const p of allPosts) {
        if (p.media_url && typeof p.media_url === 'string') {
            try {
                JSON.parse(p.media_url);
            } catch {
                // C'est une URL simple → normal
            }
        }
    }

    // 5. Compter les posts par media_type
    console.log('\n--- Posts par media_type ---');
    const byType = {};
    for (const p of allPosts) {
        byType[p.media_type] = (byType[p.media_type] || 0) + 1;
    }
    Object.entries(byType).sort((a,b) => b[1]-a[1]).forEach(([type, count]) => {
        console.log(`   ${type}: ${count}`);
    });

    console.log('\n========== FIN DIAGNOSTIC ==========\n');
}

debug().catch(console.error);
