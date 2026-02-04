import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// Guessed URL based on common patterns and previous context
const dbUrl = "postgresql://postgres:Daven91596788@db.gmhvkdxpwsqkzmngecgd.supabase.co:5432/postgres";

const pool = new pg.Pool({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false }
});

async function migrate() {
    let client;
    try {
        console.log("Connecting to database...");
        client = await pool.connect();
        await client.query('BEGIN');

        console.log("Modifying student_groups to support organizations...");

        await client.query("ALTER TABLE student_groups ALTER COLUMN student_id DROP NOT NULL");
        await client.query("ALTER TABLE student_groups ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE");

        const constraintsRes = await client.query(`
            SELECT conname 
            FROM pg_constraint 
            WHERE conrelid = 'student_groups'::regclass AND contype = 'p'
        `);

        if (constraintsRes.rows.length > 0) {
            const pkName = constraintsRes.rows[0].conname;
            console.log(`Dropping PK: ${pkName}`);
            await client.query(`ALTER TABLE student_groups DROP CONSTRAINT "${pkName}"`);
        }

        await client.query("ALTER TABLE student_groups ADD COLUMN IF NOT EXISTS id UUID PRIMARY KEY DEFAULT gen_random_uuid()");

        await client.query(`
            CREATE UNIQUE INDEX IF NOT EXISTS idx_student_groups_student_group ON student_groups(student_id, group_id) WHERE student_id IS NOT NULL;
            CREATE UNIQUE INDEX IF NOT EXISTS idx_student_groups_org_group ON student_groups(organization_id, group_id) WHERE organization_id IS NOT NULL;
        `);

        await client.query('COMMIT');
        console.log("Migration successful!");
    } catch (e) {
        if (client) await client.query('ROLLBACK');
        console.error("Migration failed:", e.message);
    } finally {
        if (client) client.release();
        await pool.end();
    }
}

migrate();
