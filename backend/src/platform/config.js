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
    url: required('SUPABASE_URL'),
    // Une des trois clés suffit (service_role recommandée côté serveur).
    key:
      optional('SUPABASE_SERVICE_ROLE_KEY') ||
      optional('SUPABASE_SERVICE_KEY') ||
      required('SUPABASE_KEY'),
    databaseUrl: optional('DATABASE_URL'),
  },

  auth: {
    // Pas de valeur par défaut : un secret par défaut connu permettrait de forger
    // des tokens. L'absence est détectée au démarrage par assertConfig() (fail-fast).
    jwtSecret: optional('JWT_SECRET'),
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
  required('SUPABASE_URL');
  if (
    !optional('SUPABASE_SERVICE_ROLE_KEY') &&
    !optional('SUPABASE_SERVICE_KEY') &&
    !optional('SUPABASE_KEY')
  ) {
    throw new Error('[config] Aucune clé Supabase définie (SERVICE_ROLE_KEY / SERVICE_KEY / KEY)');
  }
  // Secret JWT obligatoire : sans lui, l'authentification est forgeable.
  required('JWT_SECRET');
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim() === 'votre_secret_jwt_super_securise') {
    throw new Error('[config] JWT_SECRET utilise la valeur par défaut d\'exemple — définissez un secret unique.');
  }
}
