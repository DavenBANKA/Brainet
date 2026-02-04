import { supabase } from './src/config/supabase.js';
import fs from 'fs';

async function fixSocialFollowsTable() {
    console.log('🔧 Fixing social_follows table...');

    try {
        // Read SQL file
        const sql = fs.readFileSync('./fix_social_follows.sql', 'utf8');

        // Execute SQL
        const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

        if (error) {
            console.error('❌ Error executing SQL:', error);

            // Try alternative method: execute statements one by one
            console.log('⚠️ Trying alternative method...');

            // Drop and recreate
            await supabase.from('social_follows').delete().neq('id', '00000000-0000-0000-0000-000000000000');

            console.log('✅ Please run the fix_social_follows.sql file manually in Supabase SQL Editor');
            console.log('📍 File location: backend/fix_social_follows.sql');
        } else {
            console.log('✅ Table fixed successfully!');
        }
    } catch (err) {
        console.error('❌ Unexpected error:', err);
        console.log('\n📋 MANUAL STEPS:');
        console.log('1. Go to Supabase Dashboard > SQL Editor');
        console.log('2. Copy and paste the content of fix_social_follows.sql');
        console.log('3. Click "Run"');
    }
}

fixSocialFollowsTable();
