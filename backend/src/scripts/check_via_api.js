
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
    console.log("\nChecking 'enrollment_predictions' content...");
    const { data: preds, error: predError } = await supabase
        .from('enrollment_predictions')
        .select('*')
        .limit(1);

    if (predError) {
        console.error("Error fetching prediction:", predError);
    } else {
        console.log("Prediction sample:", preds.length > 0 ? preds[0] : "No rows found");
    }
}

run();
