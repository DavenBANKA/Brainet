import { supabase } from './src/config/supabase.js';

async function test() {
  try {
    const { count, error } = await supabase
      .from('social_posts')
      .select('*', { count: 'exact', head: true })
      .is('deleted_at', null)
      .or('media_url.is.null,media_url.not.ilike.*parentAlbumId*');

    if (error) {
      console.error('Error counting posts:', error);
      return;
    }

    console.log(`Count of posts (excluding slides): ${count}`);
  } catch (err) {
    console.error('Error:', err);
  }
}

test();
