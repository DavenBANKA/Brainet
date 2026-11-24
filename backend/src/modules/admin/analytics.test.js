import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const DOMAINS = ['global', 'growth', 'users', 'engagement', 'retention', 'publications', 'reels-moments', 'combined', 'messaging', 'private-groups', 'communities', 'paid-badge', 'referrals', 'reports', 'performance'];

test('analyses : chaque domaine renvoie des indicateurs et des séries quotidiennes complètes', async () => {
  const db = new PGlite();
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;');
  // Same order as infra/db/migrate.sh, so the test sees the production schema.
  for (const file of ['../../../../infra/db/init/10_base.sql', '../../config/referral_system.sql', '../../../supabase_schema.sql', '../../../migration_member_features.sql']) {
    const sql = (await readFile(new URL(file, import.meta.url), 'utf8')).replace(/CREATE EXTENSION[^;]*;/gi, '');
    await db.exec(sql);
  }
  await db.exec(`
    INSERT INTO students(email, created_at) VALUES ('a@test.local', now() - interval '40 days'), ('b@test.local', now() - interval '3 days'), ('c@test.local', now() - interval '1 day');
    INSERT INTO social_posts(author_id, media_type, created_at) SELECT id::text, 'image', now() - interval '2 days' FROM students LIMIT 1;
    INSERT INTO social_likes(post_id, user_id, created_at) SELECT (SELECT id FROM social_posts LIMIT 1), id::text, now() - interval '2 days' FROM students;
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
