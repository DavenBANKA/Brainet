import { supabase } from './src/config/supabase.js';
import fs from 'fs';

async function fixAllTables() {
    console.log('🔧 Starting global database fix (UUID to VARCHAR)...');

    try {
        // Read SQL file
        const sql = fs.readFileSync('./fix_all_uuids.sql', 'utf8');

        // Execute SQL via RPC
        // Note: This requires an 'exec_sql' RPC in Supabase. 
        // If it doesn't exist, this will fail.
        console.log('📡 Sending SQL to database...');
        const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

        if (error) {
            console.error('❌ Error executing SQL via RPC:', error);
            console.log('\n📋 MANUAL ACTION REQUIRED:');
            console.log('Since the automatic fix failed, please:');
            console.log('1. Open your Supabase Dashboard');
            console.log('2. Go to SQL Editor');
            console.log('3. Copy the content of "backend/fix_all_uuids.sql"');
            console.log('4. Paste and click "Run"');
        } else {
            console.log('✅ Database fix applied successfully!');
        }
    } catch (err) {
        console.error('❌ Unexpected error:', err);
    }
}

fixAllTables();
