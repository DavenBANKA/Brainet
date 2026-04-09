-- Correction des triggers pour le comptage automatique des commentaires
-- À exécuter dans Supabase SQL Editor

-- 1. Fonction pour mettre à jour le compteur de commentaires
CREATE OR REPLACE FUNCTION update_comments_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- Incrémenter le compteur lors de l'ajout d'un commentaire
        UPDATE social_posts 
        SET comments_count = COALESCE(comments_count, 0) + 1
        WHERE id = NEW.post_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        -- Décrémenter le compteur lors de la suppression d'un commentaire
        UPDATE social_posts 
        SET comments_count = GREATEST(COALESCE(comments_count, 0) - 1, 0)
        WHERE id = OLD.post_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- 2. Créer les triggers
DROP TRIGGER IF EXISTS trigger_update_comments_count_insert ON social_comments;
DROP TRIGGER IF EXISTS trigger_update_comments_count_delete ON social_comments;

CREATE TRIGGER trigger_update_comments_count_insert
    AFTER INSERT ON social_comments
    FOR EACH ROW
    EXECUTE FUNCTION update_comments_count();

CREATE TRIGGER trigger_update_comments_count_delete
    AFTER DELETE ON social_comments
    FOR EACH ROW
    EXECUTE FUNCTION update_comments_count();

-- 3. Fonction pour mettre à jour le compteur de likes
CREATE OR REPLACE FUNCTION update_likes_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- Incrémenter le compteur lors de l'ajout d'un like
        UPDATE social_posts 
        SET likes_count = COALESCE(likes_count, 0) + 1
        WHERE id = NEW.post_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        -- Décrémenter le compteur lors de la suppression d'un like
        UPDATE social_posts 
        SET likes_count = GREATEST(COALESCE(likes_count, 0) - 1, 0)
        WHERE id = OLD.post_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- 4. Créer les triggers pour les likes
DROP TRIGGER IF EXISTS trigger_update_likes_count_insert ON social_likes;
DROP TRIGGER IF EXISTS trigger_update_likes_count_delete ON social_likes;

CREATE TRIGGER trigger_update_likes_count_insert
    AFTER INSERT ON social_likes
    FOR EACH ROW
    EXECUTE FUNCTION update_likes_count();

CREATE TRIGGER trigger_update_likes_count_delete
    AFTER DELETE ON social_likes
    FOR EACH ROW
    EXECUTE FUNCTION update_likes_count();

-- 5. Fonction pour recalculer tous les compteurs (correction)
CREATE OR REPLACE FUNCTION recalculate_post_counts()
RETURNS void AS $$
BEGIN
    -- Recalculer les compteurs de commentaires
    UPDATE social_posts 
    SET comments_count = (
        SELECT COUNT(*) 
        FROM social_comments 
        WHERE social_comments.post_id = social_posts.id
    );
    
    -- Recalculer les compteurs de likes
    UPDATE social_posts 
    SET likes_count = (
        SELECT COUNT(*) 
        FROM social_likes 
        WHERE social_likes.post_id = social_posts.id
    );
    
    RAISE NOTICE 'Compteurs recalculés pour tous les posts';
END;
$$ LANGUAGE plpgsql;

-- 6. Exécuter la recalculation immédiatement
SELECT recalculate_post_counts();

-- 7. Vérification des résultats
SELECT 
    p.id,
    p.content,
    p.media_type,
    p.comments_count as compteur_comments,
    p.likes_count as compteur_likes,
    (SELECT COUNT(*) FROM social_comments c WHERE c.post_id = p.id) as vrais_comments,
    (SELECT COUNT(*) FROM social_likes l WHERE l.post_id = p.id) as vrais_likes
FROM social_posts p
WHERE p.media_type = 'repost' OR p.comments_count > 0 OR p.likes_count > 0
ORDER BY p.created_at DESC
LIMIT 10;