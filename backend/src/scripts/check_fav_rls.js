
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

async function run() {
    const userId = '4555d74b-ddad-4bae-8c44-74240224a879'; // User David
    const postId = '244b1ace-d172-4ab5-9638-d8f00cf538fd9'; // Real post ID

    console.log("Checking user_favorites RLS...");
    const { data, error } = await supabase
        .from('user_favorites')
        .insert({
            user_id: userId,
            user_type: 'student',
            item_id: postId,
            item_type: 'post'
        })
        .select();

    if (error) {
        console.error("Insert Error:", error.message);
        if (error.message.includes("permission denied")) {
            console.log("RLS policy missing for user_favorites!");
        }
    } else {
        console.log("Insert Success!");
        // Cleanup
        await supabase.from('user_favorites').delete().eq('id', data[0].id);
    }
}
run();
