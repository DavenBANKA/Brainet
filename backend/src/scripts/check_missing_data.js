
import { supabase } from '../config/supabase.js';

async function checkData() {
    console.log("--- Data Integrity Check ---");

    // 1. Check Courses
    const { data: courses, error: cErr } = await supabase.from('courses').select('id, title, is_published');
    console.log(`\nCourses (${courses?.length || 0}):`);
    if (cErr) console.error(cErr);
    else console.table(courses);

    // 2. Check current student
    const studentId = 'X4JogI4cNVarTWSy5tGUZoFd2oj1';
    const { data: student, error: sErr } = await supabase.from('students').select('*').eq('id', studentId).maybeSingle();
    console.log(`\nCurrent Student (${studentId}):`, student ? "Found" : "NOT FOUND");

    // 3. Check Enrollments for this student
    const { data: enrolls, error: eErr } = await supabase.from('enrollments').select('*, courses(title)').eq('student_id', studentId);
    console.log(`\nEnrollments for ${studentId} (${enrolls?.length || 0}):`);
    if (eErr) console.error(eErr);
    else console.table(enrolls.map(e => ({ id: e.id, course: e.courses?.title, status: e.status })));
}

checkData();
