/**
 * Accès aux données partagé (platform).
 *
 * Réexporte le client Supabase et le pool Postgres existants pour que le
 * nouveau code (modules/*) importe depuis `platform/` plutôt que de dépendre
 * des chemins internes `config/`. Les anciens imports restent valides — la
 * migration est progressive, non-cassante.
 */
export { supabase } from '../config/supabase.js';
export { getPgPool } from '../config/dbPool.js';
