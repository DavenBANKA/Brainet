import { socialService } from './src/services/socialService.js';

async function test() {
  try {
    const feed = await socialService.getGlobalFeed(20, 0, null, 'student', null, null);
    console.log(`Global feed returned ${feed.length} posts:`);
    feed.forEach((p, i) => {
      console.log(`\n--- Feed Post ${i+1} ---`);
      console.log(`ID: ${p.id}`);
      console.log(`Content: ${p.content}`);
      console.log(`MediaType: ${p.media_type}`);
      console.log(`MediaURL: ${p.media_url}`);
    });
  } catch (err) {
    console.error('Error:', err);
  }
}

test();
