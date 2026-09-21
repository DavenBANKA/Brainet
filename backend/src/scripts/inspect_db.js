import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

async function check() {
    const client = await pool.connect();
    const studentId = '696922b0-7ae9-4afe-8ffe-8edbeefe24e0';
    const groupId = 'a86c13d9-2afd-4eb4-a863-4e178cc05788';
    try {
        console.log(`Checking student ${studentId}...`);
        const resStudent = await client.query("SELECT id FROM students WHERE id = $1", [studentId]);
        console.log("Student found:", resStudent.rows.length > 0);

        console.log(`Checking group ${groupId}...`);
        const resGroup = await client.query("SELECT id, type FROM organization_groups WHERE id = $1", [groupId]);
        console.log("Group found:", resGroup.rows[0]);

        if (resGroup.rows.length === 0) {
            const anyGroup = await client.query("SELECT id, name FROM organization_groups LIMIT 1");
            console.log("Sample group in DB:", anyGroup.rows[0]);
        }
    } catch (e) {
        console.error(e);
    } finally {
        client.release();
        await pool.end();
    }
}

check();
