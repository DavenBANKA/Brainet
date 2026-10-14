import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('le schéma unique intègre la nouvelle administration sur les tables existantes', async () => {
  const db = new PGlite();
  await db.exec(`
    CREATE TABLE super_admins(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),email text UNIQUE,name text,password_hash text,created_at timestamptz DEFAULT now());
    CREATE TABLE students(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),first_name text,last_name text,email text,password_hash text,created_at timestamptz DEFAULT now(),status text DEFAULT 'active',settings jsonb DEFAULT '{}'::jsonb,is_premium boolean DEFAULT false);
    CREATE TABLE social_posts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),author_id text,media_type text,created_at timestamptz DEFAULT now(),deleted_at timestamptz);
    CREATE TABLE social_comments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),created_at timestamptz DEFAULT now());
    CREATE TABLE social_likes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),created_at timestamptz DEFAULT now());
    CREATE TABLE conversations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),created_at timestamptz DEFAULT now());
    CREATE TABLE direct_messages(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),created_at timestamptz DEFAULT now());
    CREATE TABLE organization_groups(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text,type text,created_at timestamptz DEFAULT now());
    CREATE TABLE payments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),member_id text,created_at timestamptz DEFAULT now());
    CREATE TABLE referral_codes(owner_id text PRIMARY KEY);
    CREATE TABLE referrals(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),created_at timestamptz DEFAULT now());
    CREATE TABLE referral_rewards(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),referral_id uuid REFERENCES referrals(id),owner_id text,discount_percent integer,state text CONSTRAINT referral_rewards_state_check CHECK(state IN ('available','reserved','used')),expires_at timestamptz,created_at timestamptz DEFAULT now(),used_at timestamptz);
  `);
  const schema = (await readFile(new URL('../../../supabase_schema.sql', import.meta.url), 'utf8'))
    .replace('CREATE EXTENSION IF NOT EXISTS pgcrypto;', '');
  await db.exec(schema);
  const tables = await db.query("SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename IN ('moderation_reports','admin_audit_log','admin_support_tickets','platform_incidents') ORDER BY tablename");
  assert.deepEqual(tables.rows.map((row) => row.tablename), ['admin_audit_log', 'admin_support_tickets', 'moderation_reports', 'platform_incidents']);
  await db.close();
});
