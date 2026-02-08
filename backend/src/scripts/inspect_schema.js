import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const dbUrl = process.env.DATABASE_URL;

const pool = new pg.Pool({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false }
});

async function run() {
    const client = await pool.connect();
    try {
        console.log("Checking column types for relevant tables...");
        const res = await client.query(`
            SELECT table_name, column_name, data_type 
            FROM information_schema.columns 
            WHERE 
                (table_name = 'student_notifications' AND column_name IN ('student_id', 'actor_id')) OR
                (table_name = 'posts' AND column_name = 'author_id') OR
                (table_name = 'social_posts' AND column_name IN ('author_id', 'likes_count', 'comments_count')) OR
                (table_name = 'social_likes' AND column_name IN ('user_id', 'post_id')) OR
                (table_name = 'social_comments' AND column_name IN ('author_id', 'post_id')) OR
                (table_name = 'social_follows' AND column_name IN ('follower_id', 'following_id')) OR
                (table_name = 'courses' AND column_name IN ('id', 'instructor_id')) OR 
                (table_name = 'enrollments' AND column_name = 'student_id') OR
                (table_name = 'student_groups' AND column_name = 'student_id') OR 
                (table_name = 'organization_groups' AND column_name = 'organization_id');
        `);
        console.table(res.rows);

        // Check if courses table has any foreign keys blocking changes
        console.log("Checking FKs on courses...");
        const resFK = await client.query(`
            SELECT 
                conname as constraint_name, 
                conrelid::regclass as table_name, 
                confrelid::regclass as referenced_table
            FROM pg_constraint 
            WHERE contype = 'f' 
            AND confrelid::regclass::text = 'courses';
        `);
        console.table(resFK.rows);

    } catch (e) {
        console.error(e);
    } finally {
        client.release();
        await pool.end();
    }
}

run();
