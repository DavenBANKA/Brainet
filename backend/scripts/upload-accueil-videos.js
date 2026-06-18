/**
 * Script pour uploader les vidéos de la page d'accueil vers Cloudflare R2
 * 
 * Usage: node scripts/upload-accueil-videos.js <dossier-local-des-videos>
 * Exemple: node scripts/upload-accueil-videos.js C:/Videos/Brainet
 * 
 * Les vidéos doivent être nommées: 2.mp4, 17.mp4, 18.mp4, 19.mp4, 23.mp4
 */

import { S3Client, PutObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import fs from 'fs';
import path from 'path';

const REQUIRED_VIDEOS = ['2.mp4', '17.mp4', '18.mp4', '19.mp4', '23.mp4'];

const client = new S3Client({
  region: 'auto',
  endpoint: process.env.CLOUDFLARE_R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY,
  },
});

const BUCKET = process.env.CLOUDFLARE_R2_BUCKET_NAME;
const PUBLIC_URL = process.env.CLOUDFLARE_R2_PUBLIC_URL;

async function listAccueilFiles() {
  const cmd = new ListObjectsV2Command({
    Bucket: BUCKET,
    Prefix: 'accueil/',
  });
  const resp = await client.send(cmd);
  return resp.Contents || [];
}

async function uploadVideo(localPath, key) {
  const fileContent = fs.readFileSync(localPath);
  const cmd = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: fileContent,
    ContentType: 'video/mp4',
    CacheControl: 'public, max-age=31536000',
  });
  const result = await client.send(cmd);
  const url = `${PUBLIC_URL}/${key}`;
  console.log(`  ✅ Uploadé: ${url} (ETag: ${result.ETag})`);
  return url;
}

async function main() {
  const localDir = process.argv[2];
  
  if (!localDir) {
    console.error('❌ Usage: node scripts/upload-accueil-videos.js <dossier-local-des-videos>');
    console.error('   Exemple: node scripts/upload-accueil-videos.js C:/Videos/Brainet');
    process.exit(1);
  }

  if (!fs.existsSync(localDir)) {
    console.error(`❌ Le dossier "${localDir}" n'existe pas.`);
    process.exit(1);
  }

  console.log('📂 Vérification des fichiers existants dans R2...');
  const existing = await listAccueilFiles();
  if (existing.length > 0) {
    console.log(`  Trouvé ${existing.length} fichier(s) dans accueil/:`);
    existing.forEach(f => console.log(`    - ${f.Key} (${(f.Size / 1024 / 1024).toFixed(2)} MB)`));
  } else {
    console.log('  Le dossier accueil/ est vide.');
  }

  console.log('\n🚀 Upload des vidéos...');
  const uploaded = [];

  for (const videoName of REQUIRED_VIDEOS) {
    const localPath = path.join(localDir, videoName);
    const r2Key = `accueil/${videoName}`;

    if (!fs.existsSync(localPath)) {
      console.log(`  ⚠️  Fichier manquant: ${localPath} — ignoré`);
      continue;
    }

    const stats = fs.statSync(localPath);
    console.log(`  📤 ${videoName} (${(stats.size / 1024 / 1024).toFixed(2)} MB)...`);
    
    try {
      const url = await uploadVideo(localPath, r2Key);
      uploaded.push({ name: videoName, url });
    } catch (err) {
      console.error(`  ❌ Erreur upload ${videoName}: ${err.message}`);
    }
  }

  console.log('\n📋 Résumé:');
  if (uploaded.length === 0) {
    console.log('  Aucune vidéo uploadée. Vérifiez que les fichiers existent dans le dossier spécifié.');
  } else {
    uploaded.forEach(v => console.log(`  ✅ ${v.name} → ${v.url}`));
    console.log(`\n  ${uploaded.length}/${REQUIRED_VIDEOS.length} vidéos uploadées avec succès.`);
  }
}

main().catch(err => {
  console.error('❌ Erreur:', err);
  process.exit(1);
});
