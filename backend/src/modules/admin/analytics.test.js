import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const DOMAINS = ['global', 'growth', 'users', 'engagement', 'retention', 'publications', 'reels-moments', 'combined', 'messaging', 'private-groups', 'communities', 'paid-badge', 'referrals', 'reports', 'performance'];

test('analyses : chaque domaine renvoie des indicateurs et des séries quotidiennes complètes', async () => {
  const db = new PGlite();
  await db.exec(`
    CREATE TABLE super_admins(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),email text UNIQUE,name text,password_hash text,created_at timestamptz DEFAULT now());
    CREATE TABLE students(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),first_name text,last_name text,email text,password_hash text,created_at timestamptz DEFAULT now(),status text DEFAULT 'active',settings jsonb DEFAULT '{}'::jsonb,is_premium boolean DEFAULT false);
    CREATE TABLE social_posts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),author_id uuid,media_type text,original_post_id uuid,created_at timestamptz DEFAULT now(),deleted_at timestamptz);
    CREATE TABLE social_comments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),author_id uuid,created_at timestamptz DEFAULT now());
    CREATE TABLE social_likes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,created_at timestamptz DEFAULT now());
    CREATE TABLE conversations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),created_at timestamptz DEFAULT now());
    CREATE TABLE direct_messages(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),created_at timestamptz DEFAULT now());
    CREATE TABLE organization_groups(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text,type text,created_at timestamptz DEFAULT now());
    CREATE TABLE student_groups(student_id uuid,group_id uuid,status text,joined_at timestamptz DEFAULT now());
    CREATE TABLE group_posts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),group_id uuid,created_at timestamptz DEFAULT now());
    CREATE TABLE payments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),member_id text,status text,created_at timestamptz DEFAULT now());
    CREATE TABLE referral_codes(owner_id text PRIMARY KEY);
    CREATE TABLE referrals(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),referrer_id text,referred_id text,status text,created_at timestamptz DEFAULT now());
    CREATE TABLE referral_rewards(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),referral_id uuid REFERENCES referrals(id),owner_id text,discount_percent integer,state text CONSTRAINT referral_rewards_state_check CHECK(state IN ('available','reserved','used')),expires_at timestamptz,created_at timestamptz DEFAULT now(),used_at timestamptz);
  `);
  const schema = (await readFile(new URL('../../../supabase_schema.sql', import.meta.url), 'utf8')).replace('CREATE EXTENSION IF NOT EXISTS pgcrypto;', '');
  await db.exec(schema);
  await db.exec(`
    INSERT INTO students(created_at) VALUES (now() - interval '40 days'), (now() - interval '3 days'), (now() - interval '1 day');
    INSERT INTO social_posts(author_id, media_type, created_at) SELECT id, 'image', now() - interval '2 days' FROM students LIMIT 1;
    INSERT INTO social_likes(user_id, created_at) SELECT id, now() - interval '2 days' FROM students;
  `);
  for (const domain of DOMAINS) {
    const { rows } = await db.query("SELECT public.get_brainet_admin_analytics($1, now() - interval '30 days', now()) AS r", [domain]);
    const r = rows[0].r;
    assert.equal(typeof r.available, 'boolean', domain);
    assert.ok(r.kpis && r.series, domain);
  }
  const { rows } = await db.query("SELECT public.get_brainet_admin_analytics('global', now() - interval '30 days', now()) AS r");
  const global = rows[0].r;
  assert.equal(Number(global.kpis.membersTotal), 3);
  assert.equal(Number(global.kpis.newAccounts), 2);
  assert.equal(global.series.newAccounts.length, 31);
  assert.equal(global.series.members.at(-1).value, 3);
  assert.equal(Number(global.kpis.returning), 1);
  await db.close();
});
