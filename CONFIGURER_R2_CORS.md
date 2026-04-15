# Configuration CORS pour R2

## Problème
Les fichiers audio/vidéo sont uploadés sur R2 mais ne peuvent pas être lus dans le navigateur à cause des restrictions CORS.

## Solution: Configurer CORS sur le bucket R2

### Étape 1: Aller dans les paramètres du bucket
1. Dashboard Cloudflare → R2 → brainet-media
2. Cliquer sur "Settings"
3. Chercher la section "CORS Policy"

### Étape 2: Ajouter la politique CORS

Clique sur "Add CORS Policy" et ajoute cette configuration:

```json
[
  {
    "AllowedOrigins": [
      "http://localhost:3000",
      "http://localhost:3001",
      "https://votre-domaine.com"
    ],
    "AllowedMethods": [
      "GET",
      "HEAD",
      "PUT",
      "POST"
    ],
    "AllowedHeaders": [
      "*"
    ],
    "ExposeHeaders": [
      "ETag"
    ],
    "MaxAgeSeconds": 3600
  }
]
```

### Étape 3: Vérifier que R2.dev est activé
Dans Settings, assure-toi que "Public Access" via R2.dev est bien activé.

### Alternative: Configuration via API

Si tu préfères utiliser l'API Cloudflare:

```bash
curl -X PUT "https://api.cloudflare.com/client/v4/accounts/{account_id}/r2/buckets/brainet-media/cors" \
  -H "Authorization: Bearer {api_token}" \
  -H "Content-Type: application/json" \
  --data '[
    {
      "AllowedOrigins": ["*"],
      "AllowedMethods": ["GET", "HEAD"],
      "AllowedHeaders": ["*"],
      "MaxAgeSeconds": 3600
    }
  ]'
```

## Test après configuration

Après avoir configuré CORS, teste en ouvrant directement l'URL dans le navigateur:
```
https://pub-13c89ef678914d929bc2329478dd3849.r2.dev/audio/[nom-fichier].webm
```

Le fichier devrait se télécharger ou se lire directement.
