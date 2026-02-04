import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

async function fix() {
    console.log("Starting DB fix...");
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        console.log("Adding group_id to social_posts...");
        await client.query(`
            ALTER TABLE social_posts 
            ADD COLUMN IF NOT EXISTS group_id UUID REFERENCES organization_groups(id) ON DELETE SET NULL;
        `);

        console.log("Creating gamification_rewards table...");
        await client.query(`
            CREATE TABLE IF NOT EXISTS gamification_rewards (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                title TEXT NOT NULL,
                description TEXT,
                cost INTEGER NOT NULL DEFAULT 0,
                icon_type TEXT DEFAULT 'gem',
                is_active BOOLEAN DEFAULT true,
                reward_data JSONB,
                created_at TIMESTAMP DEFAULT NOW()
            );
        `);

        console.log("Creating user_inventory table...");
        await client.query(`
            CREATE TABLE IF NOT EXISTS user_inventory (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID NOT NULL,
                user_type TEXT NOT NULL,
                reward_id UUID REFERENCES gamification_rewards(id) ON DELETE CASCADE,
                purchased_at TIMESTAMP DEFAULT NOW(),
                is_used BOOLEAN DEFAULT false,
                UNIQUE(user_id, reward_id)
            );
        `);

        console.log("Inserting default rewards...");
        await client.query(`
            INSERT INTO gamification_rewards (title, description, cost, icon_type)
            VALUES 
                ('Badge de Master', 'Affiche un badge Master sur votre profil.', 500, 'award'),
                ('Correction IA Prioritaire', 'Vos questions IA sont traitées en priorité.', 1000, 'zap'),
                ('Accès à la Zone VIP', 'Accès à des ressources exclusives pour 30 jours.', 2500, 'star'),
                ('Certificat d''Excellence', 'Un certificat spécial généré par l''IA pour votre parcours actuel.', 5000, 'file-text')
            ON CONFLICT DO NOTHING;
        `);

        await client.query('COMMIT');
        console.log("DB fix completed successfully!");
    } catch (e) {
        await client.query('ROLLBACK');
        console.error("Error during DB fix:", e);
    } finally {
        client.release();
        await pool.end();
    }
}

fix();
