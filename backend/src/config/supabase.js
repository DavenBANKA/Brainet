import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import WebSocket from 'ws';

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

// Nettoyage de l'URL pour éviter les espaces ou caractères invisibles
const cleanUrl = supabaseUrl.trim().replace(/\/$/, '');

export const supabase = createClient(cleanUrl, supabaseKey, {
  realtime: { transport: WebSocket },
  auth: {
    persistSession: false
  },
  global: {
    // Augmenter le timeout pour les connexions instables
    fetch: (...args) => {
      return fetch(...args).catch(err => {
        if (err.code === 'ENOTFOUND') {
          console.error(`\n[SUPABASE ERROR] Impossible de résoudre l'hôte : ${cleanUrl}`);
          console.error(`Vérifiez votre connexion internet ou vos paramètres DNS.\n`);
        }
        throw err;
      });
    }
  }
});
