import { supabase } from './src/config/supabase.js';

async function check() {
  const { data, error } = await supabase
    .from('organization_groups')
    .select('*')
    .limit(1);
  
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Record structure:', Object.keys(data[0]));
    console.log('Values:', data[0]);
  }
}

check();
