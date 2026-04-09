# Installation de la fonctionnalité de localisation

## Problème
Erreur lors de la publication d'un post avec localisation:
```
Could not find the 'location' column of 'social_posts' in the schema cache
```

## Solution
La colonne `location` n'existe pas dans votre table `social_posts`. Il faut l'ajouter.

## Installation

### Option 1: Via le Dashboard Supabase (RECOMMANDÉ)

1. Ouvrez votre Dashboard Supabase: https://app.supabase.com
2. Sélectionnez votre projet
3. Allez dans **SQL Editor** (dans le menu de gauche)
4. Cliquez sur **New query**
5. Copiez-collez le contenu du fichier `backend/add_location_column.sql`
6. Cliquez sur **Run** (ou appuyez sur Ctrl+Enter)
7. Vous devriez voir: "Colonne location ajoutée avec succès à social_posts"

### Option 2: Via le script Node.js

```bash
cd backend
node run_add_location.js
```

Si cette option ne fonctionne pas, utilisez l'Option 1.

### Option 3: Via psql (ligne de commande)

Si vous avez accès à psql:

```bash
psql "votre_connection_string" -f backend/add_location_column.sql
```

## Vérification

Après l'installation, vérifiez que la colonne a été ajoutée:

1. Dans le Dashboard Supabase, allez dans **Table Editor**
2. Sélectionnez la table `social_posts`
3. Vous devriez voir une nouvelle colonne `location` de type `jsonb`

Ou exécutez cette requête SQL:

```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'social_posts' 
AND column_name = 'location';
```

## Structure de la colonne

- **Nom**: `location`
- **Type**: `JSONB`
- **Nullable**: Oui (NULL par défaut)
- **Index**: GIN index pour les performances

### Format des données stockées:

```json
{
  "latitude": 48.856614,
  "longitude": 2.352222,
  "address": "Paris, France"
}
```

## Après l'installation

1. Redémarrez votre serveur backend
2. Rafraîchissez votre application frontend
3. Essayez de créer un post avec localisation
4. La localisation devrait maintenant s'afficher correctement!

## Dépannage

### Erreur: "permission denied"
- Assurez-vous d'utiliser une clé avec les permissions suffisantes
- Utilisez le Dashboard Supabase (Option 1) qui a toujours les bonnes permissions

### Erreur: "relation social_posts does not exist"
- Vérifiez que vous êtes connecté à la bonne base de données
- Vérifiez que la table `social_posts` existe

### La colonne existe déjà
- Si vous voyez "La colonne location existe déjà", c'est parfait!
- Le script est idempotent (peut être exécuté plusieurs fois sans problème)

## Support

Si vous rencontrez des problèmes:
1. Vérifiez les logs du backend
2. Vérifiez la console du navigateur
3. Assurez-vous que votre fichier `.env` est correctement configuré
