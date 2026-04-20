/**
 * Génère les tailles d’icônes PWA / Apple à partir de frontend/public/logo.png
 * (même visuel que la plateforme).
 *
 * Usage : cd backend && node scripts/generate-pwa-icons-from-logo.mjs
 */
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..', '..');
const logoPath = path.join(root, 'frontend', 'public', 'logo.png');
const outDir = path.join(root, 'frontend', 'public');

async function writeSquarePng(size, filename) {
  await sharp(logoPath)
    .resize(size, size, {
      fit: 'contain',
      position: 'centre',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, filename));
  console.log('OK', filename, size);
}

async function main() {
  await writeSquarePng(192, 'icon-192.png');
  await writeSquarePng(512, 'icon-512.png');
  await writeSquarePng(180, 'apple-touch-icon.png');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
