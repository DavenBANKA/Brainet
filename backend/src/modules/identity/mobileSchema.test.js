import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('mobile migration: unique usernames, transactional support, follow approval and one-time reset',async()=>{
  const db=new PGlite();try{
    await db.exec(`CREATE TABLE students(id text PRIMARY KEY,uid text,email text,password_hash text,settings jsonb);
    CREATE TABLE social_follows(follower_id text,follower_type text,following_id text,following_type text);
    CREATE TABLE admin_support_tickets(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),member_id text,subject text,category text);
    CREATE TABLE admin_support_messages(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),ticket_id uuid REFERENCES admin_support_tickets(id),sender_type text,sender_id text,body text);
    INSERT INTO students VALUES('member-1','firebase-1','member@example.com','old','{"username":"camille"}');`);
    await db.exec(await readFile(new URL('../../../migration_mobile.sql',import.meta.url),'utf8'));
    await assert.rejects(db.query(`INSERT INTO students(id,settings) VALUES('other','{"username":"CAMILLE"}')`));
    const ticket=await db.query(`SELECT brainet_create_support_ticket('member-1','Assistance','Un message') AS result`);
    assert.equal(ticket.rows[0].result.status,'open');assert.equal((await db.query('SELECT * FROM admin_support_messages')).rows.length,1);
    await db.query(`SELECT brainet_create_support_ticket('member-1','Mon compte','Question','security')`);
    assert.equal((await db.query("SELECT category FROM admin_support_tickets WHERE subject='Mon compte'")).rows[0].category,'security');
    await assert.rejects(db.query(`SELECT brainet_create_support_ticket('member-1','Sujet','Message','invalid')`));
    const request=await db.query(`INSERT INTO member_follow_requests(follower_id,follower_type,target_id) VALUES('follower','student','member-1') RETURNING id`);
    await assert.rejects(db.query(`SELECT brainet_decide_follow_request($1,'attacker',true)`,[request.rows[0].id]));
    await db.query(`SELECT brainet_decide_follow_request($1,'member-1',true)`,[request.rows[0].id]);
    assert.equal((await db.query('SELECT * FROM social_follows')).rows.length,1);
    await db.exec(`INSERT INTO member_password_resets(token_hash,member_id,email,expires_at) VALUES('valid','member-1','member@example.com',now()+interval '30 minutes'),('expired','member-1','member@example.com',now()-interval '1 minute');`);
    assert.equal((await db.query(`SELECT brainet_consume_password_reset('expired','new') AS ok`)).rows[0].ok,false);
    await db.exec(`INSERT INTO member_sessions(id,member_id,device,expires_at) VALUES(gen_random_uuid(),'member-1','Phone',now()+interval '1 day')`);
    await db.exec(`INSERT INTO push_device_tokens(student_uid,fcm_token,session_id) SELECT 'member-1','phone-token',id FROM member_sessions`);
    await assert.rejects(db.exec(`INSERT INTO push_device_tokens(student_uid,fcm_token,session_id) VALUES('member-1','orphan',gen_random_uuid())`));
    assert.equal((await db.query(`SELECT brainet_consume_password_reset('valid','new') AS ok`)).rows[0].ok,true);
    assert.ok((await db.query('SELECT revoked_at FROM member_sessions')).rows[0].revoked_at);
    assert.equal((await db.query(`SELECT brainet_consume_password_reset('valid','overwritten') AS ok`)).rows[0].ok,false);
    assert.equal((await db.query(`SELECT password_hash FROM students WHERE id='member-1'`)).rows[0].password_hash,'new');
    // A failing foreign key must roll back every part of account deletion.
    await db.exec(`CREATE TABLE student_notifications(id text, student_id text);
      INSERT INTO student_notifications VALUES('n1','member-1');
      CREATE TABLE protected_reference(member_id text REFERENCES students(id));
      INSERT INTO protected_reference VALUES('member-1');`);
    await assert.rejects(db.query(`SELECT brainet_delete_member('member-1')`));
    assert.equal((await db.query('SELECT * FROM student_notifications')).rows.length,1);
    await db.exec('DROP TABLE protected_reference');
    assert.equal((await db.query(`SELECT brainet_delete_member('member-1') AS ok`)).rows[0].ok,true);
    assert.equal((await db.query('SELECT * FROM student_notifications')).rows.length,0);
    assert.equal((await db.query('SELECT * FROM students')).rows.length,0);
    assert.equal((await db.query('SELECT * FROM push_device_tokens')).rows.length,0);
    await assert.rejects(db.exec(`SET ROLE nonexistent_role;`));
  }finally{await db.close();}
});
