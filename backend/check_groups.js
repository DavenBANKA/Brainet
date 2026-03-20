import { supabase } from './src/config/supabase.js';

async function check() {
  const { data, error } = await supabase
    .from('organization_groups')
    .select('id, name, created_by')
    .limit(1);
  
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Sample group:', data);
  }
}

check();
