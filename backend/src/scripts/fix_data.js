
import { supabase } from '../config/supabase.js';

async function fixPublished() {
    console.log("Setting is_published = true for all courses...");
    const { error } = await supabase.from('courses').update({ is_published: true }).is('is_published', null);
    if (error) console.error("Error updating courses:", error);
    else console.log("Courses updated successfully!");

    const { data: students } = await supabase.from('students').select('id, email');
    console.log("Students in DB:", students);

    // Check if we need to link the Firebase ID to an existing email
    // Example: if there's a student with a certain email but a UUID, we might need to update that UUID to the Firebase UID
}

fixPublished();
