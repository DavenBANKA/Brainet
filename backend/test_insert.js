import { supabase } from './src/config/supabase.js';

async function check() {
  const { data, error } = await supabase
    .from('organization_groups')
    .insert({
      name: 'Test Test',
      description: 'Test',
      type: 'public',
      created_by: 'X4JogI4cNVarTWSy5tGUZoFd2oj1'
    });
  
  if (error) {
    console.error('Error Code:', error.code);
    console.error('Error Message:', error.message);
  } else {
    console.log('Success:', data);
  }
}

check();
