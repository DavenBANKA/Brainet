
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
    console.log("Checking 'courses' table with 'is_published' column...");
    const { data: pubCourses, error: pubError } = await supabase
        .from('courses')
        .select('*')
        .eq('is_published', true)
        .limit(1);

    if (pubError) {
        console.error("ERROR querying published courses:", pubError);
    } else {
        console.log("SUCCESS published courses query. Count:", pubCourses.length);
    }
}

run();
