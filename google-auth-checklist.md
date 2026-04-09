
# ✅ Checklist Correction Authentification Google

## Base de données
- [ ] Colonne uid ajoutée à students
- [ ] Colonne auth_provider ajoutée à students  
- [ ] Colonne updated_at ajoutée à students
- [ ] Index unique sur uid créé
- [ ] Trigger updated_at fonctionnel

## Backend
- [ ] Route POST /api/students/create-from-firebase
- [ ] Route GET /api/students/:uid
- [ ] Route PUT /api/students/:uid/profile
- [ ] Gestion des erreurs Firebase

## Frontend  
- [ ] AuthContext mis à jour
- [ ] Création automatique profils Google
- [ ] Noms réels extraits de displayName
- [ ] Avatar Google synchronisé

## Tests
- [ ] Connexion Google fonctionne
- [ ] Profil créé avec vrai nom
- [ ] Avatar affiché correctement
- [ ] Mise à jour profil OK
- [ ] Upload avatar OK

## Production
- [ ] Migration SQL exécutée
- [ ] Serveur redémarré
- [ ] Tests utilisateurs réels
- [ ] Monitoring erreurs
