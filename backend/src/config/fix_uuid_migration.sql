-- Brainet : schéma et fonctions du réseau social.

BEGIN;

DO $$
DECLARE
    r RECORD;
BEGIN

    FOR r IN (
        SELECT
            pc.relname as table_name,
            pn.nspname as schema_name,
            pcon.conname as constraint_name
        FROM pg_constraint pcon
        JOIN pg_class pc ON pcon.conrelid = pc.oid
        JOIN pg_namespace pn ON pc.relnamespace = pn.oid
        WHERE pcon.contype = 'f'
        AND pcon.confrelid IN (
            SELECT oid FROM pg_class WHERE relname IN ('students', 'organizations')
        )
    ) LOOP
        EXECUTE format('ALTER TABLE %I.%I DROP CONSTRAINT IF EXISTS %I CASCADE', r.schema_name, r.table_name, r.constraint_name);
    END LOOP;
END $$;

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_pkey CASCADE;

ALTER TABLE organizations DROP CONSTRAINT IF EXISTS organizations_pkey CASCADE;

ALTER TABLE students ALTER COLUMN id TYPE VARCHAR(255);

ALTER TABLE organizations ALTER COLUMN id TYPE VARCHAR(255);

ALTER TABLE students ADD PRIMARY KEY (id);

ALTER TABLE organizations ADD PRIMARY KEY (id);

DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN SELECT * FROM temp_view_defs LOOP
        IF r.view_definition IS NOT NULL THEN
            EXECUTE 'CREATE VIEW ' || r.view_name || ' AS ' || r.view_definition;
        END IF;
    END LOOP;
END $$;

COMMIT;
