-- Migration pour rendre les localisations existantes cliquables
-- Ce script met à jour les posts existants avec des localisations

-- 1. Ajouter une colonne pour le nouveau format si elle n'existe pas
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS location_data JSONB;

-- 2. Mettre à jour les posts existants qui ont des coordonnées dans le contenu
-- (Cette partie dépend de votre structure de données actuelle)

-- Exemple de mise à jour pour des posts avec coordonnées dans le texte
UPDATE posts 
SET location_data = jsonb_build_object(
    'latitude', 
    CAST(split_part(regexp_replace(content, '.*📍\s*([0-9.-]+),\s*([0-9.-]+).*', '\1'), ',', 1) AS FLOAT),
    'longitude', 
    CAST(split_part(regexp_replace(content, '.*📍\s*([0-9.-]+),\s*([0-9.-]+).*', '\2'), ',', 1) AS FLOAT),
    'address', 
    CONCAT(
        CAST(split_part(regexp_replace(content, '.*📍\s*([0-9.-]+),\s*([0-9.-]+).*', '\1'), ',', 1) AS FLOAT),
        ', ',
        CAST(split_part(regexp_replace(content, '.*📍\s*([0-9.-]+),\s*([0-9.-]+).*', '\2'), ',', 1) AS FLOAT)
    )
),
media_type = 'location'
WHERE content ~ '📍\s*[0-9.-]+,\s*[0-9.-]+' 
AND location_data IS NULL;

-- 3. Créer un index pour les recherches géospatiales (optionnel)
CREATE INDEX IF NOT EXISTS idx_posts_location_coords 
ON posts USING GIN ((location_data->'latitude'), (location_data->'longitude'));

-- 4. Mettre à jour les posts avec media_type 'location' pour s'assurer qu'ils sont cliquables
UPDATE posts 
SET media_type = 'location'
WHERE location_data IS NOT NULL 
AND (media_type IS NULL OR media_type = 'text');