import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api'
});

async function run() {
  try {
    console.log('1. Testing POST /social/posts');
    const createRes = await api.post('/social/posts', {
      authorId: 'ca324d03-c84e-4834-bc0e-c73098676f02', // known user ID in DB from test feed
      authorType: 'student',
      content: 'Test album parent',
      mediaType: 'album',
      mediaUrl: JSON.stringify({ slides: [] }),
      groupId: null,
      location: null
    });
    console.log('POST success:', createRes.data);
    const postId = createRes.data.id;

    console.log('2. Testing PATCH /social/posts/' + postId);
    const patchRes = await api.patch('/social/posts/' + postId, {
      mediaUrl: JSON.stringify({ slides: [{ content: 'Updated content' }] })
    });
    console.log('PATCH success:', patchRes.data);
  } catch (err) {
    console.error('Error during API request:', err);
    if (err.response) {
      console.error('Status:', err.response.status);
      console.error('Data:', err.response.data);
    }
  }
}

run();
