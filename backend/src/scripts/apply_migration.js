import pg from 'pg';
import fs from 'node:fs/promises';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env.DATABASE_URL;
const requestedFile = process.argv[2];

if (!databaseUrl) throw new Error('DATABASE_URL est requis pour appliquer un schéma');
if (!requestedFile) throw new Error('Usage : node src/scripts/apply_migration.js <fichier.sql>');

const backendRoot = path.resolve(import.meta.dirname, '../..');
const filePath = path.resolve(backendRoot, requestedFile);
if (filePath !== backendRoot && !filePath.startsWith(`${backendRoot}${path.sep}`)) {
  throw new Error('Le fichier SQL doit se trouver dans le dossier backend');
}

const sql = await fs.readFile(filePath, 'utf8');
const pool = new pg.Pool({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });

try {
  await pool.query(sql);
  console.log(`Schéma appliqué : ${path.relative(backendRoot, filePath)}`);
} finally {
  await pool.end();
}
