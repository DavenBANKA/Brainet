-- =============================================================================
-- Droits : l'API passe par PostgREST avec le rôle `service_role` (accès total,
-- contourne la RLS, comme la clé service_role de Supabase). Les rôles `anon`
-- et `authenticated` n'ont accès à rien : PostgREST n'est pas exposé sur
-- Internet, seul le backend lui parle sur le réseau Docker interne.
-- =============================================================================
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO service_role;

-- PostgREST recharge son cache de schéma.
NOTIFY pgrst, 'reload schema';
