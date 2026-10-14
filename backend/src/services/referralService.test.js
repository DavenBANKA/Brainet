import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import {
  calculateBadgeDiscount,
  normalizeReferralCode,
  createReferralService,
} from './referralService.js';

test('codes normalisés et calcul monétaire entier sans cumul', () => {
  assert.equal(normalizeReferralCode(' abcdef123456 '), 'ABCDEF123456');
  for (const value of [null, {}, '', 'SHORT', 'ABCDEF1234567'])
    assert.throws(() => normalizeReferralCode(value));
  assert.deepEqual(calculateBadgeDiscount(999, 10), {
    originalAmount: 999,
    discountAmount: 99,
    payableAmount: 900,
  });
  for (const [amount, pct] of [
    [0, 10],
    [10, 101],
    [3.2, 10],
    [100, 0],
    [Number.MAX_SAFE_INTEGER + 1, 10],
  ])
    assert.throws(() => calculateBadgeDiscount(amount, pct));
});

test('parrainage : migration et transactions PostgreSQL', async (t) => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE TABLE students(id text PRIMARY KEY, uid text, email text, first_name text DEFAULT 'Prénom', last_name text DEFAULT 'Nom',
        status text DEFAULT 'active', settings jsonb DEFAULT '{"onboarding_completed":true,"username":"member"}', created_at timestamptz DEFAULT now());`);
    const sql = await readFile(new URL('../config/referral_system.sql', import.meta.url), 'utf8');
    await db.exec(sql);
    await db.exec(sql);
    const rpc = async (name, args) => {
      try {
        const values = Object.values(args);
        const result = await db.query(
          `SELECT public.${name}(${values.map((_, i) => `$${i + 1}`).join(',')}) AS value`,
          values
        );
        return { data: result.rows[0].value, error: null };
      } catch (error) {
        return { data: null, error };
      }
    };
    async function member() {
      const id = randomUUID(),
        code = randomBytes(6).toString('hex').toUpperCase();
      await db.query('INSERT INTO students(id,uid,email) VALUES($1,$2,$3)', [
        id,
        `firebase-${id}`,
        `${id}@example.test`,
      ]);
      await db.query('SELECT ensure_brainet_referral_code($1,$2)', [id, code]);
      return { id, code };
    }
    const service = createReferralService({
      db: { rpc },
      baseUrl: 'https://brainet.example',
      discountPercent: 10,
    });
    await t.test('code stable pour UUID et anciens identifiants texte', async () => {
      const a = await member();
      const same = await db.query('SELECT ensure_brainet_referral_code($1,$2) AS code', [
        a.id,
        '000000000000',
      ]);
      assert.equal(same.rows[0].code, a.code);
      await db.query("INSERT INTO students(id,email) VALUES('legacy-user','legacy@example.test')");
      await db.query("SELECT ensure_brainet_referral_code('legacy-user','111111111111')");
    });
    await t.test('attribution idempotente et une remise par filleul validé', async () => {
      const a = await member(),
        b = await member();
      await service.attribute(b, a.code, true);
      await service.attribute(b, a.code, true);
      await service.qualify(b, true);
      const rewards = await db.query('SELECT * FROM referral_rewards WHERE owner_id=$1', [a.id]);
      assert.equal(rewards.rows.length, 1);
      assert.equal(rewards.rows[0].discount_percent, 10);
      const referredRewards = await db.query('SELECT * FROM referral_rewards WHERE owner_id=$1', [
        b.id,
      ]);
      assert.equal(referredRewards.rows.length, 0);
    });
    await t.test('sans e-mail vérifié ou profil complété : attente, aucun avantage', async () => {
      const a = await member(),
        b = await member();
      const result = await service.attribute(b, a.code, false);
      assert.equal(result.qualification.status, 'pending');
      await db.query("UPDATE students SET settings='{}' WHERE id=$1", [b.id]);
      assert.equal((await service.qualify(b, true)).status, 'pending');
      assert.equal(
        (
          await db.query('SELECT count(*)::int AS n FROM referral_rewards WHERE owner_id=$1', [
            a.id,
          ])
        ).rows[0].n,
        0
      );
    });
    await t.test(
      'auto-parrainage, code inconnu, compte ancien et changement de parrain refusés',
      async () => {
        const a = await member(),
          b = await member(),
          c = await member();
        await assert.rejects(service.attribute(a, a.code), (e) => e.status === 400);
        await assert.rejects(service.attribute(b, 'FFFFFFFFFFFF'), (e) => e.status === 404);
        await service.attribute(b, a.code);
        await assert.rejects(service.attribute(b, c.code), (e) => e.status === 409);
        await db.query("UPDATE students SET created_at=now()-interval '8 days' WHERE id=$1", [
          c.id,
        ]);
        await assert.rejects(service.attribute(c, a.code), (e) => e.status === 409);
      }
    );
    await t.test('cycles et comptes suspendus refusés', async () => {
      const a = await member(),
        b = await member();
      await service.attribute(b, a.code);
      await assert.rejects(service.attribute(a, b.code), (e) => e.status === 409);
      const c = await member();
      await db.query("UPDATE students SET status='suspended' WHERE id=$1", [c.id]);
      await assert.rejects(service.attribute(a, c.code), (e) => e.status === 403);
    });
    await t.test('réservation privée, stable et consommation serveur idempotente', async () => {
      const a = await member(),
        b = await member();
      await service.attribute(b, a.code, true);
      const reward = (await db.query('SELECT id FROM referral_rewards WHERE owner_id=$1', [a.id]))
        .rows[0].id;
      const first = await service.reserveReward(a, reward),
        again = await service.reserveReward(a, reward);
      assert.equal(first.reservationId, again.reservationId);
      await assert.rejects(service.reserveReward(b, reward), (e) => e.status === 409);
      await service.consumeReward(a.id, reward, first.reservationId, 'payment-1');
      assert.equal(
        (await service.consumeReward(a.id, reward, first.reservationId, 'payment-1')).used,
        true
      );
      await assert.rejects(
        service.consumeReward(a.id, reward, first.reservationId, 'payment-2'),
        (e) => e.status === 409
      );
    });
    await t.test('avantage expiré et réservation expirée refusés', async () => {
      const a = await member(),
        b = await member();
      await service.attribute(b, a.code, true);
      const reward = (await db.query('SELECT id FROM referral_rewards WHERE owner_id=$1', [a.id]))
        .rows[0].id;
      const hold = await service.reserveReward(a, reward);
      await db.query(
        "UPDATE referral_rewards SET reserved_until=now()-interval '1 minute' WHERE id=$1",
        [reward]
      );
      await assert.rejects(
        service.consumeReward(a.id, reward, hold.reservationId, 'expired-payment'),
        (e) => e.status === 409
      );
      await db.query(
        "UPDATE referral_rewards SET expires_at=now()-interval '1 minute' WHERE id=$1",
        [reward]
      );
      await assert.rejects(service.reserveReward(a, reward), (e) => e.status === 409);
    });
    await t.test('vérification e-mail : expiration, usage unique, limite de renvoi', async () => {
      const a = await member(),
        b = await member();
      await service.attribute(b, a.code);
      const raw = 'a'.repeat(64),
        hash = createHash('sha256').update(raw).digest('hex');
      await db.query('SELECT issue_brainet_email_verification($1,$2)', [b.id, hash]);
      const throttled = await rpc('issue_brainet_email_verification', {
        p_member_id: b.id,
        p_token_hash: 'b'.repeat(64),
      });
      assert.match(throttled.error.message, /RATE_LIMIT/);
      assert.equal((await service.confirmEmail(raw)).qualification.status, 'qualified');
      await assert.rejects(service.confirmEmail(raw), (e) => e.status === 400);
      const expiredHash = 'c'.repeat(64);
      await db.query('SELECT issue_brainet_email_verification($1,$2)', [a.id, expiredHash]);
      await db.query(
        "UPDATE referral_email_verifications SET expires_at=now()-interval '1 minute' WHERE token_hash=$1",
        [expiredHash]
      );
      assert.match(
        (await rpc('confirm_brainet_email_verification', { p_token_hash: expiredHash })).error
          .message,
        /INVALID/
      );
    });
    await t.test('suppression du membre nettoie relations et avantages', async () => {
      const a = await member(),
        b = await member();
      await service.attribute(b, a.code, true);
      await db.query('DELETE FROM students WHERE id=$1', [b.id]);
      assert.equal(
        (await db.query('SELECT count(*)::int AS n FROM referrals WHERE referred_id=$1', [b.id]))
          .rows[0].n,
        0
      );
      assert.equal(
        (
          await db.query('SELECT count(*)::int AS n FROM referral_rewards WHERE owner_id=$1', [
            a.id,
          ])
        ).rows[0].n,
        0
      );
    });
    await t.test('clients anon et authenticated ne peuvent appeler les RPC', async () => {
      const checks = await db.query(
        "SELECT has_function_privilege('anon','ensure_brainet_referral_code(text,text)','EXECUTE') AS anon, has_function_privilege('authenticated','qualify_brainet_referral(text,boolean,integer,boolean)','EXECUTE') AS authenticated"
      );
      assert.equal(checks.rows[0].anon, false);
      assert.equal(checks.rows[0].authenticated, false);
    });
  } finally {
    await db.close();
  }
});

test('migration compatible avec une clé primaire de membre UUID', async () => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE TABLE students(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text, status text DEFAULT 'active',
        first_name text, last_name text, settings jsonb, created_at timestamptz DEFAULT now());`);
    const sql = await readFile(new URL('../config/referral_system.sql', import.meta.url), 'utf8');
    await db.exec(sql);
    const id = randomUUID();
    await db.query('INSERT INTO students(id,email) VALUES($1,$2)', [id, 'uuid@example.test']);
    assert.equal(
      (await db.query('SELECT ensure_brainet_referral_code($1,$2) AS code', [id, 'ABCDEF123456']))
        .rows[0].code,
      'ABCDEF123456'
    );
    await db.query('DELETE FROM students WHERE id=$1', [id]);
    assert.equal((await db.query('SELECT count(*)::int AS n FROM referral_codes')).rows[0].n, 0);
  } finally {
    await db.close();
  }
});
