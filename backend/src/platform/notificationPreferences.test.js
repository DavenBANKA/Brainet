import test from 'node:test';
import assert from 'node:assert/strict';
process.env.SUPABASE_URL ||= 'https://example.supabase.co';
process.env.SUPABASE_KEY ||= 'test-key';
const { allowsNotification, validateNotificationSettings } = await import('./notificationPreferences.js');
test('notification master switch and category preferences are enforced', () => {
  assert.equal(allowsNotification({ notifications: { enabled: false } }, 'direct_message'), false);
  assert.equal(allowsNotification({ notifications: { messages: false } }, 'direct_message'), false);
  assert.equal(allowsNotification({ notifications: { follow_requests: false, follows: true } }, 'follow_request'), false);
  assert.equal(allowsNotification({ notifications: { collaborations: false } }, 'collab_invite'), false);
  assert.equal(allowsNotification({ notifications: { likes: false } }, 'comment'), true);
  assert.equal(allowsNotification({}, 'comment'), true);
});
test('generic settings cannot bypass profile validation or change account permissions', () => {
  assert.throws(() => validateNotificationSettings({ username: 'reserved' }), { status: 400 });
  assert.throws(() => validateNotificationSettings({ role: 'admin' }), { status: 400 });
  assert.throws(() => validateNotificationSettings({ notifications: { messages: 'false' } }), { status: 400 });
  assert.deepEqual(validateNotificationSettings({ notifications: { messages: false } }), { notifications: { messages: false } });
});
