import { supabase } from './src/config/supabase.js';

async function check() {
  const { data, error } = await supabase
    .from('organization_groups')
    .select('created_by');
  
  if (error) {
    console.error('Error:', error);
  } else {
    // Check if any id is not a UUID
    const nonUuid = data.filter(r => r.created_by && !r.created_by.includes('-'));
    console.log('Non-uuid created_by count:', nonUuid.length);
    console.log('Samples:', nonUuid.slice(0, 5));
  }
}

check();
