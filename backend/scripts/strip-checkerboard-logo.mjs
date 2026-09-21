/**
 * Retire un motif damier "fausse transparence" exporté par erreur dans le PNG
 * et restaure une vraie couche alpha (fond transparent).
 *
 * Usage : cd backend && node scripts/strip-checkerboard-logo.mjs [entrée] [sortie]
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..', '..');
const inputPath = process.argv[2] || path.join(root, 'images', 'blo.png');
const outputPath = process.argv[3] || path.join(root, 'frontend', 'public', 'logo.png');

function isBlueStroke(r, g, b) {
  if (b < 45) return false;
  if (b > r + 12 && b > g + 8 && r + g + b < 520) return true;
  return b > r + 18 && b > g + 12 && r + g + b < 480;
}

function isCheckerNeutralGray(r, g, b) {
  const d = Math.max(r, g, b) - Math.min(r, g, b);
  if (d > 40) return false;
  const m = (r + g + b) / 3;
  return m >= 155 && m <= 235;
}

async function main() {
  if (!fs.existsSync(inputPath)) {
    console.error('Fichier introuvable:', inputPath);
    process.exit(1);
  }

  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const buf = Buffer.from(data);
  const stride = channels;

  const W = width;
  const H = height;
  const pix = (x, y) => (y * W + x) * stride;

  const outside = new Uint8Array(W * H);
  const visited = new Uint8Array(W * H);
  const q = [];

  const pushEdge = (x, y) => {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const i = y * W + x;
    if (visited[i]) return;
    visited[i] = 1;
    const p = pix(x, y);
    const r = buf[p];
    const g = buf[p + 1];
    const b = buf[p + 2];
    if (isBlueStroke(r, g, b)) return;
    outside[i] = 1;
    q.push(x, y);
  };

  for (let x = 0; x < W; x++) {
    pushEdge(x, 0);
    pushEdge(x, H - 1);
  }
  for (let y = 0; y < H; y++) {
    pushEdge(0, y);
    pushEdge(W - 1, y);
  }

  for (let qi = 0; qi < q.length; ) {
    const x = q[qi++];
    const y = q[qi++];
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      const i = ny * W + nx;
      if (visited[i]) continue;
      visited[i] = 1;
      const p = pix(nx, ny);
      const r = buf[p];
      const g = buf[p + 1];
      const b = buf[p + 2];
      if (isBlueStroke(r, g, b)) continue;
      outside[i] = 1;
      q.push(nx, ny);
    }
  }

  for (let i = 0; i < W * H; i++) {
    if (outside[i]) {
      const p = i * stride;
      buf[p + 3] = 0;
    }
  }

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = pix(x, y);
      if (buf[p + 3] < 10) continue;
      const r = buf[p];
      const g = buf[p + 1];
      const b = buf[p + 2];
      if (isCheckerNeutralGray(r, g, b)) buf[p + 3] = 0;
    }
  }

  // Composantes 4-connexes sans traverser le bleu : garder seulement si la zone touche le bleu (logo).
  // Les îlots de damier restants ne touchent pas le bleu → transparent.
  const seen = new Uint8Array(W * H);
  const stack = [];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  const touchesBlue4 = (cx, cy) => {
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      const pp = pix(nx, ny);
      if (buf[pp + 3] < 10) continue;
      const r = buf[pp];
      const g = buf[pp + 1];
      const b = buf[pp + 2];
      if (isBlueStroke(r, g, b)) return true;
    }
    return false;
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const p = pix(x, y);
      if (buf[p + 3] < 10 || seen[i]) continue;

      let adjacentToBlue = 0;
      stack.length = 0;
      stack.push(x, y);
      seen[i] = 1;
      const members = [i];

      while (stack.length) {
        const cy = stack.pop();
        const cx = stack.pop();
        if (touchesBlue4(cx, cy)) adjacentToBlue = 1;

        for (const [dx, dy] of dirs) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
          const ni = ny * W + nx;
          if (seen[ni]) continue;
          const pp = pix(nx, ny);
          if (buf[pp + 3] < 10) continue;
          if (isBlueStroke(buf[pp], buf[pp + 1], buf[pp + 2])) continue;
          seen[ni] = 1;
          members.push(ni);
          stack.push(nx, ny);
        }
      }

      if (!adjacentToBlue && members.length > 0) {
        for (const mi of members) {
          const pp = mi * stride;
          buf[pp + 3] = 0;
        }
      }
    }
  }

  const pngBuffer = await sharp(buf, {
    raw: { width: W, height: H, channels: stride },
  })
    .png({ compressionLevel: 9 })
    .toBuffer();

  fs.writeFileSync(outputPath, pngBuffer);
  const bloOut = path.join(root, 'images', 'blo.png');
  fs.writeFileSync(bloOut, pngBuffer);

  console.log('Écrit:', outputPath);
  console.log('Écrit:', bloOut);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
