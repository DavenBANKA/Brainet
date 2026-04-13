# Configuration R2 pour Accès Public aux Vidéos

## Problème
Les fichiers sont uploadés sur R2 mais ne sont pas accessibles publiquement. L'URL actuelle utilise l'endpoint S3 qui n'est pas public.

## Solutions

### Option 1: Activer R2.dev (Recommandé - Gratuit)
1. Aller sur Cloudflare Dashboard → R2 → brainet-media
2. Cliquer sur "Settings"
3. Activer "Public Access" via R2.dev
4. Copier l'URL publique (format: `https://pub-xxxxx.r2.dev`)
5. Mettre à jour `.env`:
```
CLOUDFLARE_R2_PUBLIC_URL=https://pub-xxxxx.r2.dev
```

### Option 2: Domaine Personnalisé (Production)
1. Aller sur R2 → brainet-media → Settings
2. Cliquer sur "Connect Domain"
3. Ajouter un sous-domaine (ex: `media.brainet.com`)
4. Cloudflare configure automatiquement le DNS
5. Mettre à jour `.env`:
```
CLOUDFLARE_R2_PUBLIC_URL=https://media.brainet.com
```

## Étapes Immédiates

### 1. Activer R2.dev maintenant:
- Dashboard Cloudflare → R2 → brainet-media
- Settings → Public Access → Enable R2.dev
- Copier l'URL publique

### 2. Mettre à jour le .env avec la nouvelle URL

### 3. Redémarrer le backend

## Note
L'ACL 'public-read' ne fonctionne pas avec R2. Il faut activer l'accès public au niveau du bucket.
