
import { supabase } from '../config/supabase.js';

async function deepCheck() {
    console.log("1. All Enrollments in DB:");
    const { data: allEnrolls } = await supabase.from('enrollments').select('id, student_id, course_id');
    console.table(allEnrolls);

    console.log("\n2. All Courses with Published status:");
    const { data: allCourses } = await supabase.from('courses').select('id, title, is_published');
    console.table(allCourses);

    console.log("\n3. Current Student Info:");
    const { data: student } = await supabase.from('students').select('*').eq('id', 'X4JogI4cNVarTWSy5tGUZoFd2oj1').maybeSingle();
    console.log(student);
}

deepCheck();
