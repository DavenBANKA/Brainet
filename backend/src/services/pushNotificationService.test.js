import test from 'node:test';
import assert from 'node:assert/strict';
process.env.SUPABASE_URL ||= 'https://example.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY ||= 'test-key';
const { saveDeviceToken, removeDeviceToken, notifyStudentPush } = await import('./pushNotificationService.js');

function fixture({ uid = null, preferences = {}, status = 'active' } = {}) {
  const member = { id: 'member', uid, settings: { notifications: preferences }, status };
  const sessions = [{ id: 'session', member_id: 'member', revoked_at: null, expires_at: new Date(Date.now() + 60000).toISOString(), last_seen_at: new Date().toISOString() }];
  const tokens = [];
  const db = { from(table) {
    const filters = [];
    let operation = 'select', value;
    const query = {
      select() { return this; },
      eq(key, expected) { filters.push(row => row[key] === expected); return this; },
      is(key, expected) { return this.eq(key, expected); },
      in(key, expected) { filters.push(row => expected.includes(row[key])); return this; },
      upsert(row) { operation = 'upsert'; value = row; return this; },
      delete() { operation = 'delete'; return this; },
      maybeSingle() { return this.then(result => ({ ...result, data: result.data[0] || null })); },
      then(resolve, reject) {
        try {
          const source = table === 'students' ? [member] : table === 'member_sessions' ? sessions : tokens;
          if (operation === 'upsert') {
            const existing = tokens.find(row => row.fcm_token === value.fcm_token);
            if (existing) Object.assign(existing, value); else tokens.push(value);
          }
          const matched = source.filter(row => filters.every(filter => filter(row)));
          if (operation === 'delete') for (const row of matched) source.splice(source.indexOf(row), 1);
          return Promise.resolve({ data: table === 'push_device_tokens' ? matched.map(row => ({ ...row, member_sessions: sessions.find(s => s.id === row.session_id) })) : matched, error: null }).then(resolve, reject);
        } catch (error) { return Promise.reject(error).then(resolve, reject); }
      },
    };
    return query;
  } };
  return { db, member, sessions, tokens };
}

test('push registration normalizes Google identity and requires a live session', async () => {
  const f = fixture({ uid: 'google-uid' });
  await saveDeviceToken({ studentUid: 'google-uid', sessionId: 'session', fcmToken: 'phone', platform: 'android' }, f.db);
  assert.equal(f.tokens[0].student_uid, 'member');
  await assert.rejects(saveDeviceToken({ studentUid: 'member', fcmToken: 'phone' }, f.db), { status: 401 });
  f.sessions[0].revoked_at = new Date().toISOString();
  await assert.rejects(saveDeviceToken({ studentUid: 'member', sessionId: 'session', fcmToken: 'phone' }, f.db), { status: 401 });
});

test('push deletion is scoped to both owner and session', async () => {
  const f = fixture();
  f.tokens.push({ fcm_token: 'phone', student_uid: 'member', session_id: 'replacement' });
  await removeDeviceToken('phone', 'attacker', 'replacement', f.db);
  await removeDeviceToken('phone', 'member', 'session', f.db);
  assert.equal(f.tokens.length, 1);
  await removeDeviceToken('phone', 'member', 'replacement', f.db);
  assert.equal(f.tokens.length, 0);
});

test('email members receive push, revoked/expired/foreign sessions do not, invalid tokens are removed', async () => {
  const f = fixture();
  f.sessions.push({ ...f.sessions[0], id: 'revoked', revoked_at: '2026-01-01' },
    { ...f.sessions[0], id: 'expired', expires_at: '2020-01-01' },
    { ...f.sessions[0], id: 'foreign', member_id: 'another-member' });
  for (const id of ['session', 'revoked', 'expired', 'foreign', null]) f.tokens.push({ student_uid: 'member', session_id: id, fcm_token: `token-${id}` });
  const sent = [];
  await notifyStudentPush({ recipientId: 'member', data: { type: 'direct_message', recipient_id: 'spoofed' } }, {
    db: f.db, messaging: { async sendEachForMulticast(payload) {
      sent.push(payload);
      return { responses: [{ success: false, error: { code: 'messaging/registration-token-not-registered' } }] };
    } },
  });
  assert.deepEqual(sent[0].tokens, ['token-session']);
  assert.equal(sent[0].data.recipient_id, 'member');
  assert.equal(f.tokens.some(row => row.fcm_token === 'token-session'), false);
});

test('push respects notification preferences and blocked account status', async () => {
  const f = fixture({ preferences: { messages: false } });
  const messaging = { sendEachForMulticast() { assert.fail('must not send'); } };
  await notifyStudentPush({ recipientId: 'member', data: { type: 'direct_message' } }, { db: f.db, messaging });
  f.member.status = 'suspended';
  await notifyStudentPush({ recipientId: 'member', data: { type: 'like' } }, { db: f.db, messaging });
});

test('multicast splits at 500 devices and validates registration input', async () => {
  const f = fixture();
  for (let i = 0; i < 501; i++) f.tokens.push({ student_uid: 'member', session_id: 'session', fcm_token: `phone-${i}` });
  const sizes = [];
  await notifyStudentPush({ recipientId: 'member' }, { db: f.db, messaging: { async sendEachForMulticast(payload) {
    sizes.push(payload.tokens.length); return { responses: payload.tokens.map(() => ({ success: true })) };
  } } });
  assert.deepEqual(sizes, [500, 1]);
  await assert.rejects(saveDeviceToken({ studentUid: 'member', sessionId: 'session', fcmToken: ' ' }, f.db), { status: 400 });
  await assert.rejects(saveDeviceToken({ studentUid: 'member', sessionId: 'session', fcmToken: 'phone', platform: 'unknown' }, f.db), { status: 400 });
});
