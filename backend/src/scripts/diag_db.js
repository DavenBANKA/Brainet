
import { supabase } from '../config/supabase.js';

async function diag() {
    console.log("--- Supabase Diagnostics ---");

    console.log("1. Testing 'courses' table access...");
    const { data: courses, error: courseError } = await supabase.from('courses').select('*').limit(1);
    if (courseError) console.error("Course Error:", courseError);
    else console.log("Course OK:", courses.length > 0 ? courses[0] : "Empty table");

    console.log("2. Testing 'students' table access...");
    const { data: students, error: studentError } = await supabase.from('students').select('*').limit(1);
    if (studentError) console.error("Student Error:", studentError);
    else console.log("Student OK:", students.length > 0 ? students[0].id : "Empty table");

    console.log("3. Testing 'student_groups' state...");
    const { data: groups, error: groupError } = await supabase.from('student_groups').select('*').limit(1);
    if (groupError) console.error("Group Error:", groupError);
    else console.log("Group OK, Sample:", groups[0]);
}

diag();
