import { supabase } from '../config/supabase.js';

async function check() {
    const tables = ['students', 'courses', 'enrollments', 'student_notifications', 'organizations', 'organization_groups'];

    for (const table of tables) {
        try {
            const { data, error } = await supabase.from(table).select('*').limit(1);
            if (error) {
                console.log(`[FAIL] Table "${table}": ${error.message}`);
            } else {
                console.log(`[OK] Table "${table}" reachable.`);
            }
        } catch (e) {
            console.log(`[ERROR] Table "${table}": ${e.message}`);
        }
    }
}

check();
