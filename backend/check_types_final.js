import { supabase } from './src/config/supabase.js';

async function check() {
  const { data, error } = await supabase.from('students').select('id, email').limit(5);
  console.log('Students samples:', data);
  
  const { data: cols, error: err2 } = await supabase.rpc('get_column_info', { tname: 'organization_groups' });
  if (err2) {
    // Try workaround: select and check types of values
    const { data: sample } = await supabase.from('organization_groups').select('*').limit(1);
    console.log('Sample group values and types:');
    if (sample && sample[0]) {
      for (const k in sample[0]) {
        console.log(`${k}: ${typeof sample[0][k]} (Value: ${sample[0][k]})`);
      }
    }
  } else {
    console.log('Column info:', cols);
  }
}

check();
