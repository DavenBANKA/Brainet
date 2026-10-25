import test from 'node:test';
import assert from 'node:assert/strict';
import { findStudent,publicStudent } from './memberIdentity.js';
test('public profiles exclude credentials and private settings',()=>{
  const result=publicStudent({id:'1',email:'private@example.com',password_hash:'secret',first_name:'Camille',settings:{username:'camille',date_of_birth:'2001-01-01',notifications:{enabled:false},privacy:{visibility:'private'}}});
  assert.equal(result.username,'camille');assert.equal(result.private,true);assert.equal(result.password_hash,undefined);assert.equal(result.email,undefined);assert.equal(result.settings,undefined);
});
test('Firebase UID lookup does not compare that UID to a UUID column',async()=>{
  const calls=[];const db={from(){return {select(){return this;},eq(column,id){calls.push([column,id]);return this;},async maybeSingle(){return {data:{id:'database-id',uid:'firebase-id'}};}};}};
  assert.equal((await findStudent(db,'firebase-id')).id,'database-id');assert.deepEqual(calls,[['uid','firebase-id']]);
});
test('database IDs fall back after UID lookup',async()=>{
  let field;const db={from(){return {select(){return this;},eq(column){field=column;return this;},async maybeSingle(){return {data:field==='id'?{id:'id-1'}:null};}};}};
  assert.equal((await findStudent(db,'id-1')).id,'id-1');
});
