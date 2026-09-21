
import pg from 'pg';
import fs from 'fs';

const dbUrl = "postgresql://postgres:Daven91596788@db.gmhvkdxpwsqkzmngecgd.supabase.co:5432/postgres";
const sql = fs.readFileSync('c:/Projet/Brainet/backend/src/config/fix_uuid_migration.sql', 'utf8');

const pool = new pg.Pool({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false }
});

async function run() {
    console.log("Attempting to connect to Supabase DB...");
    try {
        const res = await pool.query(sql);
        console.log("Migration successful!");
        console.log(res);
    } catch (e) {
        console.error("Migration failed:", e);
        if (e.code === 'ENOTFOUND') {
            console.log("\n--- TROUBLESHOOTING ---");
            console.log("Hostname not found. This might be an IPv6 issue.");
            console.log("Trying direct IP connection...");
            const ipPool = new pg.Pool({
                host: '2a05:d01c:30c:9d1c:6b1a:ca57:b512:813a',
                user: 'postgres',
                password: 'Daven91596788',
                database: 'postgres',
                port: 5432,
                ssl: { rejectUnauthorized: false }
            });
            try {
                await ipPool.query(sql);
                console.log("Migration successful via IP!");
            } catch (ipError) {
                console.error("Direct IP migration also failed:", ipError.message);
                console.log("\n=> ACTION REQUIRED: Run the SQL in backend/src/config/fix_uuid_migration.sql manually in Supabase Dashboard.");
            } finally {
                await ipPool.end();
            }
        }
    } finally {
        await pool.end();
    }
}

run();
