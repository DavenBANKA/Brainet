# Système de Redirection Automatique pour les Organisations

## Fonctionnement

### 1. Inscription (OrganizationRegister.js)
Lorsqu'une organisation s'inscrit :
- Le formulaire envoie les données au backend
- Le mot de passe est stocké temporairement dans `localStorage` avec la clé `temp_password`
- L'utilisateur est redirigé vers `/organization/pending-approval` avec :
  - `organizationName` : nom de l'entreprise
  - `email` : email de l'organisation

### 2. Page d'Attente (PendingApproval.js)
La page d'attente effectue automatiquement :
- **Vérification toutes les 5 secondes** du statut d'approbation
- Tentative de connexion avec l'email et le mot de passe temporaire
- Si la connexion réussit → l'organisation est approuvée
- **Redirection automatique** vers `/organization/dashboard`

### 3. Approbation (Frontend-Creator)
Lorsque le super admin approuve l'organisation :
- Le statut passe de `pending` à `approved`
- La prochaine tentative de connexion automatique réussira
- L'utilisateur est redirigé sans intervention manuelle

## Avantages

✅ **Pas de notification par email nécessaire**
✅ **Redirection automatique et instantanée**
✅ **Expérience utilisateur fluide**
✅ **Pas besoin de rafraîchir la page manuellement**

## Sécurité

- Le mot de passe temporaire est stocké uniquement dans `localStorage` du navigateur
- Il est supprimé après la connexion réussie
- La vérification se fait via l'API backend sécurisée

## Interface Utilisateur

La page d'attente affiche :
- Logo Intelli
- Message de bienvenue avec le nom de l'organisation
- 3 étapes visuelles :
  1. ✅ Inscription effectuée
  2. ⏳ Vérification en cours (actif)
  3. ⏳ Redirection automatique (en attente)
- Message : "Cette page se mettra à jour automatiquement dès l'approbation"
- Informations de contact pour le support
- Bouton "Retour à l'accueil"

## Code Technique

### Polling automatique
```javascript
const interval = setInterval(checkStatus, 5000); // Toutes les 5 secondes
```

### Vérification du statut
```javascript
const response = await axios.post('/organization/login', {
  email,
  password: localStorage.getItem('temp_password')
});

if (response.data.token) {
  // Approuvé ! Rediriger
  navigate('/organization/dashboard');
}
```

## Routes

- `/organization/register` → Inscription
- `/organization/pending-approval` → Page d'attente avec auto-redirect
- `/organization/dashboard` → Dashboard après approbation
