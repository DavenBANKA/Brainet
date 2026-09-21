import { supabase } from '../config/supabase.js';

async function check() {
    const { data, error } = await supabase.from('student_groups').select('*').limit(1);
    if (data && data.length > 0) {
        console.log("student_groups keys:", Object.keys(data[0]));
    } else {
        console.log("student_groups is empty, querying social_follows...");
        const { data: follows } = await supabase.from('social_follows').select('*').limit(1);
        if (follows && follows.length > 0) {
            console.log("social_follows keys:", Object.keys(follows[0]));
        }
    }
}

check();
