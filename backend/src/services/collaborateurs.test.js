import test from 'node:test';
import assert from 'node:assert/strict';

process.env.SUPABASE_URL ||= 'http://localhost:54321';
process.env.SUPABASE_KEY ||= 'test';
const { collaboratorIdsOf } = await import('./socialService.js');

test('collaborateurs : depuis extra (site et mobile), sans l’auteur ni doublons, 5 max', () => {
  const post = { author_id: 'a', extra: JSON.stringify({ collaborators: ['b', 'c', 'b', 'a', { id: 'd' }] }) };
  assert.deepEqual(collaboratorIdsOf(post), ['b', 'c', 'd']);
  assert.deepEqual(collaboratorIdsOf({ author_id: 'a', extra: { collaborators: ['1', '2', '3', '4', '5', '6', '7'] } }).length, 5);
});

test('collaborateurs : collab publié, seuls les acceptés', () => {
  const media = { collaborators: [{ id: 'x', status: 'accepted' }, { id: 'y', status: 'pending' }] };
  assert.deepEqual(collaboratorIdsOf({ author_id: 'a', media_type: 'collab', media_url: JSON.stringify(media) }), ['x']);
  assert.deepEqual(collaboratorIdsOf({ author_id: 'a', extra: 'pas du json' }), []);
});
