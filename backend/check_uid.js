import { supabase } from './src/config/supabase.js';

async function check() {
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('id', 'X4JogI4cNVarTWSy5tGUZoFd2oj1')
    .maybeSingle();
  
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Result:', data);
  }
}

check();
