import { supabase } from '../config/supabase.js';
import { cloudflareR2 } from '../services/cloudflareR2Service.js';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const TEMP_DIR = path.join(__dirname, '../../temp_migration');
const BATCH_SIZE = 10; // Nombre de fichiers à traiter en parallèle

// Créer le dossier temporaire
if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
}

// Statistiques
const stats = {
    total: 0,
    migrated: 0,
    errors: 0,
    skipped: 0,
    startTime: Date.now()
};

/**
 * Télécharger un fichier depuis une URL
 */
async function downloadFile(url, filepath) {
    const response = await axios({
        method: 'GET',
        url: url,
        responseType: 'stream'
    });

    const writer = fs.createWriteStream(filepath);
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
    });
}

/**
 * Déterminer le type de média depuis l'URL
 */
function getMediaType(url) {
    const ext = path.extname(url).toLowerCase();
    
    if (['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext)) {
        return 'images';
    } else if (['.mp4', '.avi', '.mov', '.mkv', '.webm'].includes(ext)) {
        return 'videos';
    } else if (['.mp3', '.wav', '.ogg', '.m4a', '.aac'].includes(ext)) {
        return 'audio';
    } else if (['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx'].includes(ext)) {
        return 'documents';
    }
    
    return 'other';
}

/**
 * Déterminer le content type
 */
function getContentType(url) {
    const ext = path.extname(url).toLowerCase();
    
    const types = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
        '.mp4': 'video/mp4',
        '.webm': 'video/webm',
        '.avi': 'video/x-msvideo',
        '.mov': 'video/quicktime',
        '.mp3': 'audio/mpeg',
        '.wav': 'audio/wav',
        '.ogg': 'audio/ogg',
        '.pdf': 'application/pdf',
        '.doc': 'application/msword',
        '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    };
    
    return types[ext] || 'application/octet-stream';
}

/**
 * Migrer un fichier vers R2
 */
async function migrateFile(url, table, column, id) {
    try {
        // Ignorer les URLs déjà sur R2 ou Cloudflare
        if (url.includes('r2.cloudflarestorage.com') || 
            url.includes(process.env.CLOUDFLARE_R2_PUBLIC_URL)) {
            console.log(`⏭️  Déjà sur R2: ${url}`);
            stats.skipped++;
            return { success: true, skipped: true };
        }

        // Ignorer les URLs locales
        if (url.startsWith('/uploads/') || url.startsWith('http://localhost')) {
            console.log(`⏭️  URL locale ignorée: ${url}`);
            stats.skipped++;
            return { success: true, skipped: true };
        }

        console.log(`\n📥 Téléchargement: ${url}`);
        
        // Télécharger le fichier
        const filename = path.basename(url.split('?')[0]); // Enlever query params
        const tempPath = path.join(TEMP_DIR, filename);
        
        await downloadFile(url, tempPath);
        
        const fileStats = fs.statSync(tempPath);
        console.log(`✅ Téléchargé: ${(fileStats.size / 1024 / 1024).toFixed(2)} MB`);
        
        // Déterminer le type et uploader vers R2
        const mediaType = getMediaType(url);
        const contentType = getContentType(url);
        const fileKey = cloudflareR2.generateFileKey(filename, mediaType);
        
        console.log(`📤 Upload vers R2: ${mediaType}/${fileKey}`);
        
        const uploadResult = await cloudflareR2.uploadFile(tempPath, fileKey, contentType);
        
        console.log(`✅ Uploadé: ${uploadResult.url}`);
        
        // Mettre à jour la base de données
        const { error } = await supabase
            .from(table)
            .update({ [column]: uploadResult.url })
            .eq('id', id);
        
        if (error) {
            throw new Error(`Erreur mise à jour DB: ${error.message}`);
        }
        
        console.log(`✅ Base de données mise à jour`);
        
        // Supprimer le fichier temporaire
        fs.unlinkSync(tempPath);
        
        stats.migrated++;
        
        return { success: true, newUrl: uploadResult.url };
        
    } catch (error) {
        console.error(`❌ Erreur migration: ${error.message}`);
        stats.errors++;
        return { success: false, error: error.message };
    }
}

/**
 * Migrer les posts (media_url)
 */
async function migratePosts() {
    console.log('\n📝 Migration des posts...');
    
    const { data: posts, error } = await supabase
        .from('posts')
        .select('id, media_url, media_type')
        .not('media_url', 'is', null)
        .in('media_type', ['image', 'video']);
    
    if (error) {
        console.error('❌ Erreur récupération posts:', error);
        return;
    }
    
    console.log(`📊 ${posts.length} posts à migrer`);
    stats.total += posts.length;
    
    // Traiter par batch
    for (let i = 0; i < posts.length; i += BATCH_SIZE) {
        const batch = posts.slice(i, i + BATCH_SIZE);
        
        await Promise.all(
            batch.map(post => 
                migrateFile(post.media_url, 'posts', 'media_url', post.id)
            )
        );
        
        console.log(`\n📊 Progression: ${Math.min(i + BATCH_SIZE, posts.length)}/${posts.length}`);
    }
}

/**
 * Migrer les avatars (students et organizations)
 */
async function migrateAvatars() {
    console.log('\n👤 Migration des avatars...');
    
    // Students
    const { data: students, error: studentsError } = await supabase
        .from('students')
        .select('id, avatar_url')
        .not('avatar_url', 'is', null);
    
    if (!studentsError && students) {
        console.log(`📊 ${students.length} avatars étudiants à migrer`);
        stats.total += students.length;
        
        for (let i = 0; i < students.length; i += BATCH_SIZE) {
            const batch = students.slice(i, i + BATCH_SIZE);
            
            await Promise.all(
                batch.map(student => 
                    migrateFile(student.avatar_url, 'students', 'avatar_url', student.id)
                )
            );
            
            console.log(`\n📊 Progression étudiants: ${Math.min(i + BATCH_SIZE, students.length)}/${students.length}`);
        }
    }
    
    // Organizations
    const { data: orgs, error: orgsError } = await supabase
        .from('organizations')
        .select('id, avatar_url')
        .not('avatar_url', 'is', null);
    
    if (!orgsError && orgs) {
        console.log(`📊 ${orgs.length} avatars organisations à migrer`);
        stats.total += orgs.length;
        
        for (let i = 0; i < orgs.length; i += BATCH_SIZE) {
            const batch = orgs.slice(i, i + BATCH_SIZE);
            
            await Promise.all(
                batch.map(org => 
                    migrateFile(org.avatar_url, 'organizations', 'avatar_url', org.id)
                )
            );
            
            console.log(`\n📊 Progression organisations: ${Math.min(i + BATCH_SIZE, orgs.length)}/${orgs.length}`);
        }
    }
}

/**
 * Migrer les covers (students et organizations)
 */
async function migrateCovers() {
    console.log('\n🖼️  Migration des covers...');
    
    // Students
    const { data: students, error: studentsError } = await supabase
        .from('students')
        .select('id, cover_url')
        .not('cover_url', 'is', null);
    
    if (!studentsError && students) {
        console.log(`📊 ${students.length} covers étudiants à migrer`);
        stats.total += students.length;
        
        for (let i = 0; i < students.length; i += BATCH_SIZE) {
            const batch = students.slice(i, i + BATCH_SIZE);
            
            await Promise.all(
                batch.map(student => 
                    migrateFile(student.cover_url, 'students', 'cover_url', student.id)
                )
            );
            
            console.log(`\n📊 Progression étudiants: ${Math.min(i + BATCH_SIZE, students.length)}/${students.length}`);
        }
    }
    
    // Organizations
    const { data: orgs, error: orgsError } = await supabase
        .from('organizations')
        .select('id, cover_url')
        .not('cover_url', 'is', null);
    
    if (!orgsError && orgs) {
        console.log(`📊 ${orgs.length} covers organisations à migrer`);
        stats.total += orgs.length;
        
        for (let i = 0; i < orgs.length; i += BATCH_SIZE) {
            const batch = orgs.slice(i, i + BATCH_SIZE);
            
            await Promise.all(
                batch.map(org => 
                    migrateFile(org.cover_url, 'organizations', 'cover_url', org.id)
                )
            );
            
            console.log(`\n📊 Progression organisations: ${Math.min(i + BATCH_SIZE, orgs.length)}/${orgs.length}`);
        }
    }
}

/**
 * Migrer les messages (images et vidéos)
 */
async function migrateMessages() {
    console.log('\n💬 Migration des messages...');
    
    const { data: messages, error } = await supabase
        .from('messages')
        .select('id, content, media_type')
        .in('media_type', ['image', 'video', 'audio']);
    
    if (error) {
        console.error('❌ Erreur récupération messages:', error);
        return;
    }
    
    console.log(`📊 ${messages.length} messages à migrer`);
    stats.total += messages.length;
    
    for (let i = 0; i < messages.length; i += BATCH_SIZE) {
        const batch = messages.slice(i, i + BATCH_SIZE);
        
        await Promise.all(
            batch.map(message => 
                migrateFile(message.content, 'messages', 'content', message.id)
            )
        );
        
        console.log(`\n📊 Progression: ${Math.min(i + BATCH_SIZE, messages.length)}/${messages.length}`);
    }
}

/**
 * Fonction principale
 */
async function main() {
    console.log('🚀 Début de la migration Supabase → Cloudflare R2\n');
    console.log('⚙️  Configuration:');
    console.log(`   - Bucket: ${process.env.CLOUDFLARE_R2_BUCKET_NAME}`);
    console.log(`   - URL publique: ${process.env.CLOUDFLARE_R2_PUBLIC_URL}`);
    console.log(`   - Batch size: ${BATCH_SIZE}\n`);
    
    try {
        // Migrer dans l'ordre
        await migratePosts();
        await migrateAvatars();
        await migrateCovers();
        await migrateMessages();
        
        // Nettoyer le dossier temporaire
        if (fs.existsSync(TEMP_DIR)) {
            fs.rmSync(TEMP_DIR, { recursive: true, force: true });
        }
        
        // Afficher les statistiques
        const duration = ((Date.now() - stats.startTime) / 1000 / 60).toFixed(2);
        
        console.log('\n' + '='.repeat(50));
        console.log('📊 STATISTIQUES DE MIGRATION');
        console.log('='.repeat(50));
        console.log(`✅ Total fichiers: ${stats.total}`);
        console.log(`✅ Migrés avec succès: ${stats.migrated}`);
        console.log(`⏭️  Ignorés (déjà sur R2): ${stats.skipped}`);
        console.log(`❌ Erreurs: ${stats.errors}`);
        console.log(`⏱️  Durée: ${duration} minutes`);
        console.log('='.repeat(50));
        
        if (stats.errors > 0) {
            console.log('\n⚠️  Certains fichiers n\'ont pas pu être migrés.');
            console.log('   Vérifiez les logs ci-dessus pour plus de détails.');
        } else {
            console.log('\n🎉 Migration terminée avec succès!');
        }
        
    } catch (error) {
        console.error('\n❌ Erreur fatale:', error);
        process.exit(1);
    }
}

// Lancer la migration
main();
