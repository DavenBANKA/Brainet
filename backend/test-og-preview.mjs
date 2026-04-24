import { fetchPostForOg, buildOpenGraphHtml } from './src/utils/postOpenGraphHtml.js';

/**
 * Script de test pour vérifier les prévisualisations Open Graph
 * Usage: node test-og-preview.mjs <postId>
 */

const postId = process.argv[2];

if (!postId) {
    console.error('❌ Usage: node test-og-preview.mjs <postId>');
    process.exit(1);
}

console.log('🔍 Test de prévisualisation Open Graph');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

try {
    console.log(`📝 Récupération du post: ${postId}`);
    const post = await fetchPostForOg(postId);
    
    if (!post) {
        console.error('❌ Post introuvable ou supprimé');
        process.exit(1);
    }
    
    console.log('✅ Post trouvé!\n');
    console.log('📊 Détails du post:');
    console.log('  - ID:', post.id);
    console.log('  - Auteur:', post.author?.first_name, post.author?.last_name);
    console.log('  - Type média:', post.media_type);
    console.log('  - URL média:', post.media_url);
    console.log('  - Contenu:', post.content?.substring(0, 100) + '...');
    console.log('  - Supprimé:', post.deleted_at ? 'OUI ❌' : 'NON ✅');
    
    console.log('\n🎨 Génération du HTML Open Graph...\n');
    
    const html = buildOpenGraphHtml(post, {
        siteUrl: 'https://www.lebrainet.com',
        apiPublicBase: 'https://www.lebrainet.com',
        canonicalUrl: `https://www.lebrainet.com/post/${post.id}`
    });
    
    // Extraire les meta tags importants
    const ogImageMatch = html.match(/<meta property="og:image" content="([^"]+)"/);
    const ogTitleMatch = html.match(/<meta property="og:title" content="([^"]+)"/);
    const ogDescMatch = html.match(/<meta property="og:description" content="([^"]+)"/);
    const ogTypeMatch = html.match(/<meta property="og:type" content="([^"]+)"/);
    
    console.log('📋 Meta tags Open Graph générés:');
    console.log('  - og:title:', ogTitleMatch?.[1] || 'N/A');
    console.log('  - og:type:', ogTypeMatch?.[1] || 'N/A');
    console.log('  - og:description:', ogDescMatch?.[1]?.substring(0, 80) + '...' || 'N/A');
    console.log('  - og:image:', ogImageMatch?.[1] || 'N/A');
    
    console.log('\n✅ Test terminé avec succès!');
    console.log('\n💡 Pour tester sur WhatsApp/Facebook:');
    console.log(`   1. Partage ce lien: https://www.lebrainet.com/post/${postId}`);
    console.log('   2. WhatsApp devrait afficher l\'image et le titre');
    console.log('   3. Si l\'image ne s\'affiche pas, vide le cache WhatsApp');
    
} catch (error) {
    console.error('❌ Erreur:', error.message);
    console.error(error);
    process.exit(1);
}
