
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

async function run() {
    const studentId = '4555d74b-ddad-4bae-8c44-74240224a879';
    const { data: enrolls, error } = await supabase
        .from('enrollments')
        .select('id, current_day, created_at, status, courses(title)')
        .eq('student_id', studentId);

    if (error) {
        console.error(error);
        return;
    }

    console.log(`Student ${studentId} has ${enrolls.length} enrollments:`);
    enrolls.forEach(e => {
        console.log(`- ID: ${e.id}`);
        console.log(`  Title: ${e.courses?.title}`);
        console.log(`  Day: ${e.current_day}`);
        console.log(`  Created: ${e.created_at}`);
        console.log(`  Status: ${e.status}`);
    });
}
run();
