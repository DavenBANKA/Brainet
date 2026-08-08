import 'dotenv/config';
import bcrypt from 'bcrypt';
import { pgPool } from '../src/config/postgres.js';

async function main() {
  const hash = await bcrypt.hash('Password123!', 10);
  
  // 1. Update sophie.martin@test.com
  await pgPool.query('UPDATE students SET password_hash = $1 WHERE email = $2;', [hash, 'sophie.martin@test.com']);
  
  // 2. Ensure demo@brainet.com exists
  const existing = await pgPool.query('SELECT id FROM students WHERE email = $1;', ['demo@brainet.com']);
  if (existing.rows.length === 0) {
    await pgPool.query(
      `INSERT INTO students (id, first_name, last_name, email, password_hash, status, bio, headline, location, followers_count, following_count)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11);`,
      ['d3300000-0000-4000-a000-000000000001', 'Test', 'Brainet', 'demo@brainet.com', hash, 'active', 'Compte de test Brainet', 'Testeur Mobile / Web', 'Paris, France', 5, 2]
    );
  } else {
    await pgPool.query('UPDATE students SET password_hash = $1 WHERE email = $2;', [hash, 'demo@brainet.com']);
  }
  
  // 3. Ensure organization test account (WABEK / davenbankachor22@gmail.com) has a known password
  await pgPool.query('UPDATE organizations SET password_hash = $1 WHERE email = $2;', [hash, 'davenbankachor22@gmail.com']);
  
  console.log('✅ Utilisateurs de test configurés avec succès !');
  console.log('--------------------------------------------------');
  console.log('👤 Étudiant 1 : demo@brainet.com / Password123!');
  console.log('👤 Étudiant 2 : sophie.martin@test.com / Password123!');
  console.log('🏢 Organisation / Créateur : davenbankachor22@gmail.com / Password123!');
  console.log('--------------------------------------------------');
  
  await pgPool.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
