import { supabase } from './src/config/supabase.js';

async function check() {
  const { data, error } = await supabase
    .from('student_notifications')
    .insert({
      student_id: 'X4JogI4cNVarTWSy5tGUZoFd2oj1',
      title: 'Test',
      content: 'Test message',
      type: 'info'
    });
  
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Success:', data);
  }
}

check();
