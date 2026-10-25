import test from 'node:test';
import assert from 'node:assert/strict';
process.env.SUPABASE_URL ||= 'https://example.supabase.co';process.env.SUPABASE_KEY ||= 'test-key';
const { createPrivacyContext }=await import('./privacy.js');
function fakeDb({following=false,visibility='private',messages='followers',status='active'}={}){
  const members=[{id:'owner',uid:'firebase-owner',status,settings:{privacy:{visibility,messages}}},{id:'viewer',uid:'firebase-viewer',settings:{}}];
  return {from(_table){let key,value;return {select(){return this;},eq(k,v){key=k;value=v;return this;},async maybeSingle(){return {data:members.find(m=>m[key]===value)||null};},async in(){return {data:following?[{following_id:'owner'}]:[]};}};}};
}
test('anonymous readers cannot view private posts',async()=>{assert.equal(await(await createPrivacyContext(null,fakeDb())).permits('owner'),false);});
test('approved followers can view private posts through either identity',async()=>{const p=await createPrivacyContext('firebase-viewer',fakeDb({following:true}));assert.equal(await p.permits('firebase-owner'),true);assert.equal(await p.permits('owner','messages'),true);});
test('unapproved followers cannot access private content or send restricted messages',async()=>{const p=await createPrivacyContext('viewer',fakeDb());assert.equal(await p.permits('owner'),false);assert.equal(await p.permits('owner','messages'),false);});
test('owners always have access to their own posts',async()=>{const p=await createPrivacyContext('firebase-owner',fakeDb());assert.equal(await p.permits('owner'),true);});
test('public visibility does not override disabled messages',async()=>{const p=await createPrivacyContext('viewer',fakeDb({visibility:'public',messages:'nobody'}));assert.equal(await p.permits('owner'),true);assert.equal(await p.permits('owner','messages'),false);});
test('suspended accounts are hidden from other viewers',async()=>{const p=await createPrivacyContext('viewer',fakeDb({visibility:'public',status:'suspended'}));assert.equal(await p.permits('owner'),false);});
