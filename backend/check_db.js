import { supabase } from './src/config/supabase.js';

async function check() {
  const { data, error } = await supabase
    .from('students')
    .select('id')
    .limit(1);
  
  if (error) {
    console.error('Error fetching students:', error);
  } else {
    console.log('Sample student ID:', data[0]?.id);
  }
}

check();
