/**
 * Crée (ou met à jour) un compte super administrateur de la console.
 * Les identifiants viennent de l'environnement, jamais du dépôt :
 *
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... [ADMIN_NAME=...] npm run admin:create
 *
 * Nécessite SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY (comme le serveur), et le schéma
 * backend/supabase_schema.sql appliqué.
 */
import 'dotenv/config';
import bcrypt from 'bcrypt';
import { supabase } from '../src/config/supabase.js';
import { passwordMeetsPolicy } from '../src/modules/admin/security.js';

const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';
const name = (process.env.ADMIN_NAME || 'Administrateur').trim();

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
  console.error('ADMIN_EMAIL et ADMIN_PASSWORD sont requis.');
  process.exit(1);
}
if (!passwordMeetsPolicy(password)) {
  console.warn('Attention : ce mot de passe ne respecte pas la politique de la console (12 caractères, une majuscule, un chiffre). La connexion fonctionnera, mais changez-le dès que possible.');
}

const password_hash = await bcrypt.hash(password, 12);
const { data, error } = await supabase
  .from('super_admins')
  .upsert({ email, name, password_hash, role: 'super_admin', status: 'active', updated_at: new Date().toISOString() }, { onConflict: 'email' })
  .select('id,email,role,status')
  .single();

if (error) {
  console.error('Création impossible :', error.message);
  process.exit(1);
}
console.log(`Compte prêt : ${data.email} (${data.role}, ${data.status}).`);
