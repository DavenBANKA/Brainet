
import pg from 'pg';

const dbUrl = "postgresql://postgres:Daven91596788@[2a05:d01c:30c:9d1c:6b1a:ca57:b512:813a]:5432/postgres";

const pool = new pg.Pool({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false }
});

async function checkSchema() {
    try {
        console.log("--- student_notifications columns ---");
        const res = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'student_notifications'");
        console.table(res.rows);

        console.log("\n--- foreign keys ---");
        const fkRes = await pool.query(`
            SELECT
                tc.table_name, 
                kcu.column_name, 
                ccu.table_name AS foreign_table_name,
                ccu.column_name AS foreign_column_name 
            FROM 
                information_schema.table_constraints AS tc 
                JOIN information_schema.key_column_usage AS kcu
                  ON tc.constraint_name = kcu.constraint_name
                  AND tc.table_schema = kcu.table_schema
                JOIN information_schema.constraint_column_usage AS ccu
                  ON ccu.constraint_name = tc.constraint_name
                  AND ccu.table_schema = tc.table_schema
            WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_name = 'student_notifications';
        `);
        console.table(fkRes.rows);
    } catch (e) {
        console.error(e);
    } finally {
        await pool.end();
    }
}

checkSchema();
