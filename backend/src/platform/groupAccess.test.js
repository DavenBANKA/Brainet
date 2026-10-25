import test from 'node:test';
import assert from 'node:assert/strict';
import { assertGroupOwner } from './groupAccess.js';

const database = data => ({ from(table) {
  assert.equal(table, 'organization_groups');
  return { select() { return this; }, eq(key, value) { assert.equal(key, 'id'); assert.equal(value, 'group-1'); return this; }, async maybeSingle() { return { data, error: null }; } };
} });

test('group media accepts the creator through canonical and legacy IDs', async () => {
  await assertGroupOwner(database({ created_by: 'firebase-1' }), 'group-1', 'student', new Set(['member-1','firebase-1']));
});
test('another member cannot overwrite a group image', async () => {
  await assert.rejects(assertGroupOwner(database({ created_by: 'owner' }), 'group-1', 'student', new Set(['attacker'])), { status: 403 });
});
test('organization ownership cannot be claimed by a student with the same ID', async () => {
  const db = database({ created_by: null, organization_id: 'org-1' });
  await assertGroupOwner(db, 'group-1', 'organization', new Set(['org-1']));
  await assert.rejects(assertGroupOwner(db, 'group-1', 'student', new Set(['org-1'])), { status: 403 });
});
test('missing groups and IDs are rejected before processing media', async () => {
  await assert.rejects(assertGroupOwner(database(null), 'group-1', 'student', new Set(['me'])), { status: 404 });
  await assert.rejects(assertGroupOwner(null, '', 'student', new Set(['me'])), { status: 400 });
});
