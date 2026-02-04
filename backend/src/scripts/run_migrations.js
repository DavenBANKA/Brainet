import pg from 'pg';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

async function runMigration(fileName) {
    const filePath = path.join(__dirname, '../../', fileName);
    console.log(`Reading migration file: ${filePath}`);
    try {
        const sql = fs.readFileSync(filePath, 'utf8');
        console.log(`Executing SQL from ${fileName}...`);
        await pool.query(sql);
        console.log(`Successfully migrated ${fileName}`);
    } catch (err) {
        console.error(`Error migrating ${fileName}:`, err);
    }
}

async function start() {
    if (!process.env.DATABASE_URL) {
        console.error("DATABASE_URL is not defined in .env. Cannot run migrations via 'pg'.");
        process.exit(1);
    }

    try {
        // Order matters
        await runMigration('migration_social_network.sql');
        await runMigration('migration_follows.sql');
    } catch (e) {
        console.error(e);
    } finally {
        await pool.end();
    }
}

start();
