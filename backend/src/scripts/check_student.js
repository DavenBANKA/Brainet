import { supabase } from '../config/supabase.js';

async function check() {
    const { data, error } = await supabase.from('students').select('id').eq('id', 'X4JogI4cNVarTWSy5tGUZoFd2oj1');
    if (error) console.log("Error:", error.message);
    else console.log("Student Data:", JSON.stringify(data));

    const { data: cols, error: colError } = await supabase.rpc('get_table_info', { table_name: 'students' });
    if (colError) console.log("RPC Error (likely function missing):", colError.message);
    else console.log("Columns:", JSON.stringify(cols));
}

check();
