import pg from 'pg';

const dbUrl = "postgresql://postgres:Daven91596788@db.gmhvkdxpwsqkzmngecgd.supabase.co:5432/postgres";

const pool = new pg.Pool({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false }
});

async function fix() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        console.log("1. Adding is_published to courses...");
        await client.query(`
            ALTER TABLE courses 
            ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT true;
        `);

        console.log("2. Converting student IDs to VARCHAR(255)...");

        // Drop constraints first
        await client.query(`
            DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'enrollments') THEN
                    ALTER TABLE enrollments DROP CONSTRAINT IF EXISTS enrollments_student_id_fkey;
                END IF;
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'student_notifications') THEN
                    ALTER TABLE student_notifications DROP CONSTRAINT IF EXISTS student_notifications_student_id_fkey;
                END IF;
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'student_groups') THEN
                    ALTER TABLE student_groups DROP CONSTRAINT IF EXISTS student_groups_student_id_fkey;
                END IF;
            END $$;
        `);

        // Convert types
        await client.query(`
            ALTER TABLE students ALTER COLUMN id TYPE VARCHAR(255);
            ALTER TABLE enrollments ALTER COLUMN student_id TYPE VARCHAR(255);
            ALTER TABLE student_notifications ALTER COLUMN student_id TYPE VARCHAR(255);
        `);

        // Re-add constraints
        await client.query(`
            ALTER TABLE enrollments 
                ADD CONSTRAINT enrollments_student_id_fkey 
                FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;
            ALTER TABLE student_notifications 
                ADD CONSTRAINT student_notifications_student_id_fkey 
                FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;
        `);

        await client.query('COMMIT');
        console.log("Schema fix completed successfully!");
    } catch (e) {
        await client.query('ROLLBACK');
        console.error("Error during schema fix:", e.message);
    } finally {
        client.release();
        await pool.end();
    }
}

fix();
