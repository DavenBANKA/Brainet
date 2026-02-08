
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing credentials");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
    console.log("1. Finding a student...");
    const { data: student } = await supabase.from('students').select('id').limit(1).single();
    if (!student) { console.error("No student found"); return; }
    console.log("Student ID:", student.id);

    console.log("\n2. Finding a post...");
    const { data: post } = await supabase.from('social_posts').select('id').limit(1).single();
    if (!post) { console.error("No post found"); return; }
    console.log("Post ID:", post.id);

    console.log("\n3. Toggling LIKE (Insert)...");
    // Ensure we are liking
    await supabase.from('social_likes').delete().match({ post_id: post.id, user_id: student.id });

    const { error: likeError } = await supabase.from('social_likes').insert({
        post_id: post.id,
        user_id: student.id,
        user_type: 'student'
    });
    if (likeError) console.error("Like Error:", likeError);
    else console.log("Like Inserted.");

    console.log("\n4. Verifying Like in DB...");
    const { data: checkLike } = await supabase.from('social_likes').select('*').match({ post_id: post.id, user_id: student.id });
    console.log("Check Like Result:", checkLike);

    console.log("\n5. Simulating _enrichPosts query...");
    const { data: enrichLike } = await supabase
        .from('social_likes')
        .select('post_id')
        .match({ user_id: student.id, user_type: 'student' });

    console.log("Enrich Query Result IDs:", enrichLike.map(x => x.post_id));
    const isLiked = enrichLike.some(x => x.post_id === post.id);
    console.log("Is Liked?", isLiked);
}

run();
