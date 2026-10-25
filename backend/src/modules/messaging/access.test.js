import test from 'node:test';
import assert from 'node:assert/strict';
process.env.SUPABASE_URL ||= 'https://example.supabase.co';
process.env.SUPABASE_KEY ||= 'test-key';
process.env.JWT_SECRET ||= 'test-secret-only';
const { conversationAccess } = await import('./access.js');
function dbWith(participants) { return { from() { return { select() { return this; }, eq() { return Promise.resolve({ data: participants }); } }; } }; }
const req = { user: { userId: 'a', role: 'student' } };
const resolveIds = async () => new Set(['a','firebase-a']);
test('conversation access recognizes canonical and Firebase IDs',async()=>{
  const participant=await conversationAccess(req,'conversation',{db:dbWith([{user_id:'firebase-a',user_type:'student'}]),resolveIds});
  assert.equal(participant.user_id,'firebase-a');
});
test('a valid token does not permit reading another conversation',async()=>{
  await assert.rejects(conversationAccess(req,'conversation',{db:dbWith([{user_id:'b',user_type:'student'}]),resolveIds}),{status:403});
});
test('role mismatch is denied even if account IDs collide',async()=>{
  await assert.rejects(conversationAccess(req,'conversation',{db:dbWith([{user_id:'a',user_type:'organization'}]),resolveIds}),{status:403});
});
test('blocking by either participant prevents sending',async()=>{
  await assert.rejects(conversationAccess(req,'conversation',{sending:true,db:dbWith([{user_id:'a',user_type:'student'},{user_id:'b',user_type:'student',blocked_by_me:true}]),resolveIds}),{status:403});
});
test('missing conversation IDs are rejected before touching the database',async()=>{
  await assert.rejects(conversationAccess(req,undefined,{db:{from(){throw Error('should not run');}},resolveIds}),{status:400});
});
