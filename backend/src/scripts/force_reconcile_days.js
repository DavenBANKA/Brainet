
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

async function run() {
    console.log("--- FORCE RECONCILE START ---");
    const { data: enrolls, error } = await supabase
        .from('enrollments')
        .select('*')
        .eq('status', 'active');

    if (error) {
        console.error(error);
        return;
    }

    for (const e of enrolls) {
        const enrollmentDate = new Date(e.created_at || e.start_date);
        enrollmentDate.setHours(0, 0, 0, 0);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const diffTime = Math.abs(today - enrollmentDate);
        const daysSinceEnrollment = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
        const actualCurrentDay = Math.min(daysSinceEnrollment, 30);

        if (actualCurrentDay !== e.current_day) {
            console.log(`Updating Enrollment ${e.id} (Course: ${e.course_id}) from ${e.current_day} to ${actualCurrentDay}`);
            await supabase.from('enrollments').update({ current_day: actualCurrentDay }).eq('id', e.id);
        }
    }
    console.log("--- FORCE RECONCILE END ---");
}
run();
