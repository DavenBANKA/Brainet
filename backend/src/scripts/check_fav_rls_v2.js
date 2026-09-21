
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

async function run() {
    const userId = '4555d74b-ddad-4bae-8c44-74240224a879';
    const postId = '963634ea-924e-4050-8b4d-96695db9fc31'; // From existing favorites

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
        console.log("Status:", error.status);
        console.log("Message:", error.message);
    } else {
        console.log("Insert Success!");
        await supabase.from('user_favorites').delete().eq('id', data[0].id);
    }
}
run();
