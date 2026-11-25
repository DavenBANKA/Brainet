// Récepteur local des exports du plugin Figma : écrit chaque fichier reçu dans workplace\figma-mobile.
// Écoute uniquement sur 127.0.0.1 (jamais accessible depuis le réseau).
import http from 'node:http';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize, sep } from 'node:path';

const ROOT = 'C:\\Users\\USER\\workplace\\figma-mobile';
mkdirSync(ROOT, { recursive: true });
let count = 0;

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const url = new URL(req.url, 'http://localhost');
  if (req.method !== 'POST' || url.pathname !== '/save') { res.writeHead(404); return res.end(); }
  const rel = normalize(url.searchParams.get('path') || '').replace(/^([.][.][\\/])+/, '');
  const target = join(ROOT, rel);
  if (!target.startsWith(ROOT + sep)) { res.writeHead(400); return res.end('chemin refusé'); }
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, Buffer.concat(chunks));
    count++;
    if (count % 50 === 0) console.log(`${count} fichiers reçus`);
    res.writeHead(200); res.end('ok');
  });
}).listen(8765, '127.0.0.1', () => console.log('Récepteur prêt sur http://127.0.0.1:8765 →', ROOT));
