import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoServer } from './demo-server.mjs';

async function fixture(t) {
  const server = createDemoServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (token, method, route, body) => {
    const response = await fetch(base + route, { method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, data: await response.json() };
  };
  const login = async email => (await call(null, 'POST', '/api/auth/unified-login', { email, password: 'BrainetDemo2026!' })).data;
  return { base, call, login };
}

test('sessions are isolated by owner and revocation invalidates old tokens', async t => {
  const { call, login } = await fixture(t);
  const first = await login('demo@brainet.local'), second = await login('demo@brainet.local');
  const other = await login('claire@brainet.local');
  const sessions = (await call(first.token, 'GET', '/api/member/sessions')).data;
  assert.equal(sessions.length, 2);
  assert.equal(sessions.filter(s => s.current).length, 1);
  await call(other.token, 'DELETE', `/api/member/sessions/${sessions[0].id}`);
  assert.equal((await call(first.token, 'GET', '/api/auth/me')).status, 200);
  await call(first.token, 'POST', '/api/member/sessions/revoke-others', {});
  assert.equal((await call(second.token, 'GET', '/api/auth/me')).status, 401);
  assert.equal((await call(other.token, 'GET', '/api/auth/me')).status, 200);
  const changed = await call(first.token, 'POST', '/api/auth/change-password', { currentPassword: 'BrainetDemo2026!', newPassword: 'UpdatedDemo2026!' });
  assert.equal(changed.status, 200);
  assert.equal((await call(first.token, 'GET', '/api/auth/me')).status, 401);
  await call(changed.data.token, 'POST', '/api/auth/logout', {});
  assert.equal((await call(changed.data.token, 'GET', '/api/auth/me')).status, 401);
});

test('private follow requests and collaborative invitations require the recipient decision', async t => {
  const { call, login } = await fixture(t);
  const camille = await login('demo@brainet.local'), claire = await login('claire@brainet.local');
  await call(claire.token, 'PUT', '/api/member/privacy', { visibility: 'private' });
  assert.equal((await call(camille.token, 'POST', '/api/social/follow', { followingId: claire.user.id })).data.requested, true);
  const pending = (await call(claire.token, 'GET', '/api/member/follow-requests')).data;
  assert.equal(pending.length, 1);
  assert.equal((await call(camille.token, 'POST', `/api/member/follow-requests/${pending[0].id}`, { accept: true })).status, 404);
  await call(claire.token, 'POST', `/api/member/follow-requests/${pending[0].id}`, { accept: true });
  assert.equal((await call(camille.token, 'GET', `/api/social/profile/${claire.user.id}`)).data.isFollowing, true);
  const post = (await call(camille.token, 'POST', '/api/social/collab', { content: 'Notre projet', mediaType: 'text', collaborators: [{ id: claire.user.id, role: 'coauteur' }] })).data;
  assert.equal((await call(claire.token, 'GET', '/api/social/collab/pending')).data[0].id, post.id);
  assert.equal((await call(camille.token, 'GET', '/api/social/feed')).data.some(p => p.id === post.id), false);
  assert.equal((await call(camille.token, 'POST', `/api/social/posts/${post.id}/collab/respond`, { response: 'accepted' })).status, 403);
  assert.equal((await call(claire.token, 'POST', `/api/social/posts/${post.id}/collab/respond`, { response: 'accepted' })).data.published, true);
  assert.equal((await call(camille.token, 'GET', '/api/social/feed')).data.some(p => p.id === post.id), true);
  assert.equal((await call(claire.token, 'GET', '/api/social/collab/pending')).data.length, 0);
});

test('hashtag suggestions use saved content and support history stays private', async t => {
  const { call, login } = await fixture(t);
  const member = await login('demo@brainet.local'), other = await login('claire@brainet.local');
  await call(member.token, 'POST', '/api/social/posts', { content: 'À #Lomé avec #création', mediaType: 'text' });
  const tags = (await call(member.token, 'GET', '/api/social/search/hashtags?q=lom')).data;
  assert.deepEqual(tags, [{ tag: 'lomé', count: 1 }]);
  await call(member.token, 'POST', '/api/member/support', { subject: 'Mon profil', category: 'account', message: 'Une question', member_id: other.user.id });
  assert.equal((await call(other.token, 'GET', '/api/member/support')).data.length, 0);
  const own = (await call(member.token, 'GET', '/api/member/support')).data;
  assert.equal(own[0].category, 'account');
  assert.equal(own[0].admin_support_messages[0].body, 'Une question');
  assert.equal((await call(member.token, 'GET', '/api/social/search/users?q=claire.photo')).data[0].id, other.user.id);
});

test('multipart avatar retains exact binary bytes when identity fields precede the file', async t => {
  const { base, login } = await fixture(t);
  const member = await login('demo@brainet.local');
  const bytes = Uint8Array.from([0, 255, 216, 13, 10, 65, 128, 0, 254]);
  const body = new FormData();
  body.append('studentId', member.user.id);
  body.append('avatar', new Blob([bytes], { type: 'image/jpeg' }), 'photo.jpg');
  const upload = await fetch(`${base}/api/upload/avatar`, { method: 'POST', headers: { Authorization: `Bearer ${member.token}` }, body });
  assert.equal(upload.status, 200);
  const stored = await fetch((await upload.json()).url);
  assert.equal(stored.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(new Uint8Array(await stored.arrayBuffer()), bytes);
});

test('comment replies retain the parent and deleting it removes its thread', async t => {
  const { call, login } = await fixture(t);
  const member = await login('demo@brainet.local');
  const post = (await call(member.token, 'POST', '/api/social/posts', { content: 'Discussion', mediaType: 'text' })).data;
  const route = `/api/social/posts/${post.id}/comments`;
  const parent = (await call(member.token, 'POST', route, { content: 'Question' })).data;
  const reply = (await call(member.token, 'POST', route, { content: 'Réponse', parentId: parent.id })).data;
  assert.equal(reply.parent_id, parent.id);
  assert.equal((await call(member.token, 'POST', route, { content: 'Mauvais parent', parentId: 'missing' })).status, 404);
  await call(member.token, 'DELETE', `${route}/${parent.id}`);
  assert.equal((await call(member.token, 'GET', route)).data.length, 0);
});

test('isolated fixture: authentication, publishing, comments, favorites, chat and access checks',async t=>{
  const server=createDemoServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
  const base=`http://127.0.0.1:${server.address().port}`;let token;
  async function call(method,path,body){const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:body?JSON.stringify(body):undefined});return {status:r.status,data:await r.json()};}
  assert.equal((await call('GET','/api/social/feed')).status,401);
  assert.equal((await call('POST','/api/auth/unified-login',{email:'demo@brainet.local',password:'bad'})).status,401);
  const login=await call('POST','/api/auth/unified-login',{email:'demo@brainet.local',password:'BrainetDemo2026!'});assert.equal(login.status,200);token=login.data.token;
  assert.equal((await call('GET','/api/auth/me')).data.user.password,undefined);
  const post=await call('POST','/api/social/posts',{content:'Test de publication',mediaType:'text'});assert.equal(post.status,201);
  assert.equal((await call('GET','/api/social/feed')).data[0].id,post.data.id);
  assert.equal((await call('POST',`/api/social/posts/${post.data.id}/like`,{})).data.liked,true);
  await call('POST',`/api/social/posts/${post.data.id}/comments`,{content:'Un commentaire'});
  assert.equal((await call('GET',`/api/social/posts/${post.data.id}/comments`)).data.length,1);
  await call('POST','/api/favorites/toggle',{itemId:post.data.id});
  assert.equal((await call('GET',`/api/favorites/${login.data.user.id}/student`)).data[0].details.id,post.data.id);
  assert.equal((await call('GET','/api/messages/messages/unrelated')).status,403);
  const c=(await call('GET',`/api/messages/conversations/${login.data.user.id}`)).data[0];
  assert.equal((await call('POST','/api/messages/messages',{conversationId:c.id,content:'Bonjour',mediaType:'text'})).status,201);
  await call('POST',`/api/messages/conversations/${c.id}/block`,{});
  assert.equal((await call('POST','/api/messages/messages',{conversationId:c.id,content:'Bloqué'})).status,403);
  await call('DELETE',`/api/social/posts/${post.data.id}`);assert.equal((await call('GET',`/api/social/posts/${post.data.id}`)).status,404);
});
