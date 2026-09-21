import { supabase } from '../config/supabase.js';

async function check() {
    const studentId = 'X4JogI4cNVarTWSy5tGUZoFd2oj1';

    console.log("--- Checking Course Recommendations ---");
    const { data: courses, error: courseError } = await supabase
        .from('courses')
        .select('*')
        .eq('is_published', true)
        .limit(4);
    if (courseError) console.log("Courses Error:", courseError.message);
    else console.log("Courses OK, count:", courses.length);

    console.log("\n--- Checking Enrollments ---");
    const { data: enrollments, error: enrollError } = await supabase
        .from('enrollments')
        .select(`*, courses (*)`)
        .eq('student_id', studentId);
    if (enrollError) console.log("Enrollments Error:", enrollError.message);
    else console.log("Enrollments OK, count:", enrollments.length);

    console.log("\n--- Checking Notifications ---");
    const { data: notifications, error: notifyError } = await supabase
        .from('student_notifications')
        .select(`
      *,
      organization: organizations(name),
      group: organization_groups(name)
    `)
        .eq('student_id', studentId);
    if (notifyError) console.log("Notifications Error:", notifyError.message);
    else console.log("Notifications OK, count:", (notifications || []).length);
}

check();
