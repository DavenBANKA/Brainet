import { supabase } from './src/config/supabase.js';

async function check() {
  const { data, error } = await supabase.rpc('get_tables_info'); // if exists
  // Or just try common ones
  const tables = ['students', 'organizations', 'organization_groups', 'student_groups', 'notifications'];
  for (const t of tables) {
    const { error: e } = await supabase.from(t).select('count').limit(1);
    console.log(`Table ${t}: ${e ? 'ERROR ' + e.message : 'OK'}`);
  }
}

check();
