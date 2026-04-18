import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
// Côté serveur, préférer la clé service_role (contourne RLS). La clé anon bloque souvent les INSERT.
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY ||
  process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'SUPABASE_URL et une clé (SUPABASE_SERVICE_ROLE_KEY ou SUPABASE_KEY) doivent être définis dans .env'
  );
}

export const supabase = createClient(supabaseUrl, supabaseKey);
