# Système de Suppression Douce (Soft Delete)

## Vue d'ensemble

Le système de suppression douce permet de "supprimer" des posts sans les effacer réellement de la base de données. Les posts supprimés sont marqués avec un timestamp `deleted_at` et ne sont plus visibles dans l'application, mais restent accessibles dans la base de données pour des raisons légales, d'audit ou de récupération.

## Avantages

1. **Conformité légale**: Conservation des données pour les audits
2. **Récupération**: Possibilité de restaurer un post supprimé par erreur
3. **Analyse**: Étude des comportements de suppression
4. **Historique**: Traçabilité complète des actions

## Implémentation

### Base de données

**Colonne ajoutée**: `deleted_at TIMESTAMP DEFAULT NULL`

- `NULL` = Post actif (visible)
- `NOT NULL` = Post supprimé (invisible)

**Index créé**: Pour optimiser les requêtes qui filtrent les posts actifs

```sql
CREATE INDEX idx_social_posts_deleted_at ON social_posts(deleted_at) WHERE deleted_at IS NULL;
```

### Backend

**Fonction modifiée**: `socialService.deletePost()`

Au lieu de:
```javascript
.delete().eq('id', postId)
```

Maintenant:
```javascript
.update({ deleted_at: new Date().toISOString() }).eq('id', postId)
```

**Fonction modifiée**: `socialService.getGlobalFeed()`

Ajout du filtre:
```javascript
.is('deleted_at', null) // Exclure les posts supprimés
```

### Frontend

Aucune modification nécessaire! Le frontend continue de fonctionner normalement car:
- Les posts supprimés ne sont plus retournés par l'API
- La suppression fonctionne toujours (retourne success: true)

## Migration

### Étape 1: Exécuter la migration SQL

Ouvrir Supabase SQL Editor et exécuter:

```sql
ALTER TABLE social_posts 
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_social_posts_deleted_at 
ON social_posts(deleted_at) WHERE deleted_at IS NULL;
```

### Étape 2: Redémarrer le backend

```bash
cd backend
npm start
```

## Utilisation

### Supprimer un post

L'utilisateur clique sur "Supprimer" dans l'interface:
1. Le post disparaît immédiatement de l'interface
2. Le post est marqué avec `deleted_at = NOW()`
3. Le post reste dans la base de données

### Voir les posts supprimés (Admin)

Pour voir tous les posts, y compris les supprimés:

```sql
SELECT * FROM social_posts WHERE deleted_at IS NOT NULL;
```

### Restaurer un post (Admin)

```sql
UPDATE social_posts 
SET deleted_at = NULL 
WHERE id = 'post-uuid-here';
```

### Supprimer définitivement (Hard Delete)

Si nécessaire (GDPR, demande utilisateur):

```sql
DELETE FROM social_posts WHERE id = 'post-uuid-here';
```

## Statistiques

### Nombre de posts supprimés

```sql
SELECT COUNT(*) FROM social_posts WHERE deleted_at IS NOT NULL;
```

### Posts supprimés par utilisateur

```sql
SELECT author_id, COUNT(*) as deleted_count
FROM social_posts 
WHERE deleted_at IS NOT NULL
GROUP BY author_id
ORDER BY deleted_count DESC;
```

### Posts supprimés dans les dernières 24h

```sql
SELECT COUNT(*) FROM social_posts 
WHERE deleted_at > NOW() - INTERVAL '24 hours';
```

## Maintenance

### Nettoyage automatique (optionnel)

Pour supprimer définitivement les posts de plus de 1 an:

```sql
DELETE FROM social_posts 
WHERE deleted_at < NOW() - INTERVAL '1 year';
```

## Notes importantes

- Les posts supprimés ne comptent pas dans les statistiques publiques
- Les likes et commentaires restent liés au post supprimé
- Les reposts d'un post supprimé continuent de fonctionner (original_post_id reste valide)
- La suppression est irréversible pour l'utilisateur (seul un admin peut restaurer)
