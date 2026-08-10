/**
 * Configuration centralisée & validée (platform).
 *
 * Charge les variables d'environnement une seule fois, valide les critiques au
 * démarrage (fail-fast) et expose un objet `config` typé par domaine. Objectif :
 * ne plus disperser des `process.env.X` non validés dans tout le code.
 */
import dotenv from 'dotenv';
dotenv.config();

/** Récupère une variable requise ; lève une erreur explicite si absente. */
function required(name) {
  const v = process.env[name];
  if (!v || !String(v).trim()) {
    throw new Error(`[config] Variable d'environnement requise manquante : ${name}`);
  }
  return v.trim();
}

/** Récupère une variable optionnelle avec valeur par défaut. */
function optional(name, fallback = undefined) {
  const v = process.env[name];
  return v && String(v).trim() ? v.trim() : fallback;
}

export const config = {
  env: optional('NODE_ENV', 'development'),
  port: Number(optional('PORT', '3000')),

  supabase: {
    // Le VPS peut utiliser PostgreSQL directement sans Supabase.
    url: optional('SUPABASE_URL'),
    // Une des trois clés suffit (service_role recommandée côté serveur).
    key:
      optional('SUPABASE_SERVICE_ROLE_KEY') ||
      optional('SUPABASE_SERVICE_KEY') ||
      optional('SUPABASE_KEY'),
    databaseUrl: optional('DATABASE_URL'),
  },

  auth: {
    jwtSecret: optional('JWT_SECRET', 'votre_secret_jwt_super_securise'),
  },

  ai: {
    mistralApiKey: optional('MISTRAL_API_KEY') || optional('MISTRAL_API_KEYS'),
    ollamaBaseUrl: optional('OLLAMA_BASE_URL'),
    ollamaModel: optional('OLLAMA_MODEL'),
  },

  spa: {
    serve: optional('SERVE_SPA') === '1' || optional('SERVE_SPA') === 'true',
    buildPath: optional('FRONTEND_BUILD_PATH'),
  },
};

/**
 * Valide la configuration critique au démarrage. À appeler dans le bootstrap.
 * Ne valide que le strict nécessaire au boot ; les intégrations optionnelles
 * (IA, R2…) échouent à l'usage si mal configurées, pas au démarrage.
 */
export function assertConfig() {
  const hasSupabase = Boolean(
    optional('SUPABASE_URL') &&
    (optional('SUPABASE_SERVICE_ROLE_KEY') ||
      optional('SUPABASE_SERVICE_KEY') ||
      optional('SUPABASE_KEY'))
  );
  const hasPostgres = Boolean(
    optional('POSTGRES_HOST') &&
    optional('POSTGRES_PORT') &&
    optional('POSTGRES_DB') &&
    optional('POSTGRES_USER') &&
    optional('POSTGRES_PASSWORD')
  );

  if (!hasSupabase && !hasPostgres) {
    throw new Error('[config] Configurez Supabase ou la connexion PostgreSQL directe');
  }
}
