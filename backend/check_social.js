import { supabase } from './src/config/supabase.js';

async function check() {
  const { data, error } = await supabase
    .from('social_posts')
    .select('author_id')
    .limit(10);
  
  if (error) {
    console.error('Error:', error);
  } else {
    // Check if any id is not a UUID
    const nonUuid = data.filter(r => r.author_id && !r.author_id.includes('-'));
    console.log('Non-uuid author_id count:', nonUuid.length);
    console.log('Samples:', nonUuid);
  }
}

check();
