# 🔑 Obtenir la Secret Access Key Cloudflare R2

## ⚠️ Problème

Tu as donné:
- ✅ Access Key ID: `cfat_oaQVX7z27IEf9CPuE6cXe7ev7GAuWxaKuXqd3ORR9c3ce551`
- ✅ Account ID: `5d44288e485c1dbbf0f575bdf886387c`
- ✅ Endpoint: `https://5d44288e485c1dbbf0f575bdf886387c.r2.cloudflarestorage.com`
- ❌ Secret Access Key: **MANQUANTE**

## 🔍 Où Trouver la Secret Key?

### Option 1: Tu l'as déjà (Meilleur)

Quand tu as créé l'API Token, Cloudflare a affiché:
```
Access Key ID: cfat_oaQVX7z27IEf9CPuE6cXe7ev7GAuWxaKuXqd3ORR9c3ce551
Secret Access Key: [une longue chaîne de caractères]
```

**⚠️ IMPORTANT:** La Secret Key n'est affichée qu'UNE SEULE FOIS!

Si tu l'as sauvegardée quelque part, copie-la et mets-la dans `.env`

### Option 2: Créer un Nouveau Token (Si perdu)

1. Aller sur: https://dash.cloudflare.com/
2. Se connecter
3. Aller dans "R2"
4. Cliquer "Manage R2 API Tokens"
5. **Supprimer** l'ancien token (optionnel)
6. Cliquer "Create API Token"
7. Nom: `brainet-api-token`
8. Permissions: "Object Read & Write"
9. Cliquer "Create API Token"
10. **COPIER IMMÉDIATEMENT** les deux clés:
    - Access Key ID
    - Secret Access Key

**⚠️ ATTENTION:** Sauvegarde la Secret Key maintenant! Elle ne sera plus affichée!

## 📝 Mettre à Jour .env

Une fois que tu as la Secret Key, ouvre `backend/.env` et remplace:

```env
CLOUDFLARE_R2_SECRET_ACCESS_KEY=METTRE_LA_SECRET_KEY_ICI
```

Par:

```env
CLOUDFLARE_R2_SECRET_ACCESS_KEY=ta_secret_key_ici
```

## ✅ Vérification

Après avoir mis à jour `.env`:

```bash
cd backend
node -e "console.log('Bucket:', process.env.CLOUDFLARE_R2_BUCKET_NAME); console.log('Access Key:', process.env.CLOUDFLARE_R2_ACCESS_KEY_ID); console.log('Secret Key:', process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY ? 'Définie ✅' : 'Manquante ❌');"
```

Devrait afficher:
```
Bucket: brainet-media
Access Key: cfat_oaQVX7z27IEf9CPuE6cXe7ev7GAuWxaKuXqd3ORR9c3ce551
Secret Key: Définie ✅
```

## 🚀 Ensuite

Une fois la Secret Key ajoutée:

1. **Redémarrer le backend:**
   ```bash
   cd backend
   # Ctrl+C pour arrêter
   npm start
   ```

2. **Relancer la migration:**
   ```bash
   cd backend
   node src/scripts/migrate_supabase_to_r2.js
   ```

## 💡 Astuce

Pour éviter de perdre les credentials à l'avenir:
1. Sauvegarde-les dans un gestionnaire de mots de passe
2. Ou dans un fichier sécurisé
3. Ne les partage JAMAIS publiquement

---

**Envoie-moi la Secret Key et je mettrai à jour le .env! 🔑**
