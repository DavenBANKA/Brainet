
import pg from 'pg';

const dbUrl = "postgresql://postgres:Daven91596788@[2a05:d01c:30c:9d1c:6b1a:ca57:b512:813a]:5432/postgres";

const pool = new pg.Pool({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false }
});

async function inspect() {
    const client = await pool.connect();
    try {
        console.log("--- Column Type Inspection ---");
        const tables = ['students', 'organizations', 'student_groups', 'student_notifications', 'enrollments', 'user_gamification', 'student_learning_memory'];

        for (const table of tables) {
            const res = await client.query(`
                SELECT column_name, data_type 
                FROM information_schema.columns 
                WHERE table_name = $1 
                AND (column_name = 'id' OR column_name LIKE '%id')
            `, [table]);
            console.log(`\nTable: ${table}`);
            console.table(res.rows);
        }
    } catch (err) {
        console.error(err);
    } finally {
        client.release();
        await pool.end();
    }
}

inspect();
