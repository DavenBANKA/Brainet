/**
 * TESTS UNIQUEMENT — base PGlite : tables historiques minimales + supabase_schema.sql
 * + migration_member_features.sql, et client façon supabase-js.
 */
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { pgliteSupabase } from './pgliteSupabase.js';

const LEGACY = `
  CREATE TABLE super_admins(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),email text UNIQUE,name text,password_hash text,created_at timestamptz DEFAULT now());
  CREATE TABLE students(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),uid text UNIQUE,first_name text,last_name text,email text UNIQUE,password_hash text,
    avatar_url text,bio text,location text,headline text,created_at timestamptz DEFAULT now(),updated_at timestamptz,status text DEFAULT 'active',
    settings jsonb DEFAULT '{}'::jsonb,is_premium boolean DEFAULT false,organization_id uuid,auth_provider text,email_verified_at timestamptz);
  CREATE TABLE social_posts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),author_id text,author_type text DEFAULT 'student',content text,media_type text DEFAULT 'text',
    media_url text,group_id uuid,extra jsonb,location text,created_at timestamptz DEFAULT now(),deleted_at timestamptz,likes_count int DEFAULT 0,comments_count int DEFAULT 0);
  CREATE TABLE social_comments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),post_id uuid,author_id text,author_type text,content text,created_at timestamptz DEFAULT now());
  CREATE TABLE social_likes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),post_id uuid,user_id text,created_at timestamptz DEFAULT now());
  CREATE TABLE social_follows(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),follower_id text,follower_type text DEFAULT 'student',following_id text,following_type text DEFAULT 'student',created_at timestamptz DEFAULT now());
  CREATE TABLE conversations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),created_at timestamptz DEFAULT now(),last_message_at timestamptz DEFAULT now(),metadata jsonb DEFAULT '{}'::jsonb);
  CREATE TABLE conversation_participants(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),conversation_id uuid,user_id text,user_type text DEFAULT 'student',
    joined_at timestamptz DEFAULT now(),blocked_by_me boolean DEFAULT false,deleted_for_me boolean DEFAULT false);
  CREATE TABLE direct_messages(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),conversation_id uuid,sender_id text,sender_type text DEFAULT 'student',content text,
    created_at timestamptz DEFAULT now(),read boolean DEFAULT false,media_url text,media_type text DEFAULT 'text');
  CREATE TABLE organization_groups(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),organization_id uuid,name text,description text,type text DEFAULT 'public',
    creator_id text,who_can_post varchar(20) DEFAULT 'all',avatar_url text,cover_url text,created_at timestamptz DEFAULT now());
  CREATE TABLE student_groups(student_id uuid,group_id uuid,status text DEFAULT 'active',joined_at timestamptz DEFAULT now(),PRIMARY KEY(student_id,group_id));
  CREATE TABLE group_invite_links(group_id uuid PRIMARY KEY,token text UNIQUE NOT NULL,expires_at timestamptz,created_at timestamptz DEFAULT now());
  CREATE TABLE student_notifications(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),student_id text,type text,title text,message text,read boolean DEFAULT false,
    actor_id text,resource_id text,resource_type text,created_at timestamptz DEFAULT now());
  CREATE TABLE referral_codes(owner_id text PRIMARY KEY);
  CREATE TABLE referrals(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),created_at timestamptz DEFAULT now());
  CREATE TABLE referral_rewards(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),referral_id uuid REFERENCES referrals(id),owner_id text,discount_percent integer,
    state text CONSTRAINT referral_rewards_state_check CHECK(state IN ('available','reserved','used')),expires_at timestamptz,created_at timestamptz DEFAULT now(),used_at timestamptz,reservation_id text);
`;

export async function createMemberDb() {
  const db = new PGlite();
  await db.exec(LEGACY);
  const read = (rel) => readFile(new URL(rel, import.meta.url), 'utf8');
  await db.exec((await read('../../supabase_schema.sql')).replace('CREATE EXTENSION IF NOT EXISTS pgcrypto;', ''));
  await db.exec((await read('../../migration_member_features.sql')).replace('CREATE EXTENSION IF NOT EXISTS pgcrypto;', ''));
  return { db, client: pgliteSupabase(db) };
}

export async function addStudent(db, { first = 'Ama', last = 'Mensah', email, uid = null, username = null, isPrivate = false } = {}) {
  const r = await db.query(
    'INSERT INTO students(first_name,last_name,email,uid,password_hash,settings,is_private) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id',
    [first, last, email || `${first.toLowerCase()}.${Math.random().toString(36).slice(2, 8)}@exemple.test`, uid, 'x', JSON.stringify(username ? { username } : {}), isPrivate]
  );
  return String(r.rows[0].id);
}
