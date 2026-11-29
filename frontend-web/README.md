# Brainet Web

Interface web de Brainet construite à partir du fichier Figma « Brainet — Web App / Desktop App ».

## Démarrer

```bash
npm install
npm run dev
```

L’API est attendue sur `http://localhost:5000/api`. Pour utiliser une autre adresse, copiez `.env.example` vers `.env.local` et modifiez `VITE_API_URL`.

## Connexion Google avec Firebase

1. Activez Google dans **Firebase Console → Authentication → Sign-in method**.
2. Ajoutez le domaine du frontend aux domaines autorisés de Firebase Authentication.
3. Créez `.env.local` à partir de `.env.example` et copiez-y la configuration publique de l’application Web Firebase.
4. Configurez le backend avec `FIREBASE_SERVICE_ACCOUNT_JSON`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` et `JWT_SECRET`. Les comptes de service restent uniquement côté serveur.

Après la fenêtre Google, le frontend transmet l’ID token Firebase au backend. Firebase Admin le vérifie, le backend crée le membre dans la base Supabase si nécessaire, puis renvoie le JWT Brainet utilisé par le fil, les messages, les favoris, les publications et les paramètres.

## Parcours disponibles

- W-001 à W-012 : lancement, connexion, inscription et récupération.
- W-013 à W-025 : fil, Moments, publications, commentaires et partage.
- W-026 à W-036 : Explorer, recherche et Reels.
- W-037 à W-059 : conversations, groupes privés et communautés.
- W-060 à W-087 : création de contenu et format Combiné.
- W-088 à W-096 : profils et activité.
- W-097 à W-125 : paramètres, favoris, parrainage, badge, aide et gestion du compte.

Les 125 écrans possèdent désormais une interface dédiée : W001–W012 utilisent les parcours d’accès complets et W013–W125 sont accessibles par `/screen/:numero`, en complément des routes principales `/home`, `/explore`, `/reels`, `/messages`, `/create`, `/combined`, `/profile` et `/settings`. Le démarrage vérifie automatiquement qu’aucun identifiant W013–W125 ne manque dans le catalogue.

Chaque écran possède également un fichier explicite dans `src/pages/screens/`, de `W001.tsx` à `W125.tsx`. Le registre `NumberedScreen` charge ces fichiers dans l’application ; ils ne servent donc pas uniquement d’inventaire documentaire.

## Vérifications

```bash
npm run lint
npm run build
```
