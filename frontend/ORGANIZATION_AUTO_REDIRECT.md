# SystÉ¨me de Redirection Automatique pour les Organisations

## Fonctionnement

### 1. Inscription (OrganizationRegister.js)
Lorsqu'une organisation s'inscrit :
- Le formulaire envoie les donnÉ©es au backend
- Le mot de passe est stockÉ© temporairement dans `localStorage` avec la clÉ© `temp_password`
- L'utilisateur est redirigÉ© vers `/organization/pending-approval` avec :
  - `organizationName` : nom de l'entreprise
  - `email` : email de l'organisation

### 2. Page d'Attente (PendingApproval.js)
La page d'attente effectue automatiquement :
- **VÉ©rification toutes les 5 secondes** du statut d'approbation
- Tentative de connexion avec l'email et le mot de passe temporaire
- Si la connexion rÉ©ussit †’ l'organisation est approuvÉ©e
- **Redirection automatique** vers `/organization/dashboard`

### 3. Approbation (Frontend-Creator)
Lorsque le super admin approuve l'organisation :
- Le statut passe de `pending` É  `approved`
- La prochaine tentative de connexion automatique rÉ©ussira
- L'utilisateur est redirigÉ© sans intervention manuelle

## Avantages

œ… **Pas de notification par email nÉ©cessaire**
œ… **Redirection automatique et instantanÉ©e**
œ… **ExpÉ©rience utilisateur fluide**
œ… **Pas besoin de rafraÉ®chir la page manuellement**

## SÉ©curitÉ©

- Le mot de passe temporaire est stockÉ© uniquement dans `localStorage` du navigateur
- Il est supprimÉ© aprÉ¨s la connexion rÉ©ussie
- La vÉ©rification se fait via l'API backend sÉ©curisÉ©e

## Interface Utilisateur

La page d'attente affiche :
- Logo Brainet
- Message de bienvenue avec le nom de l'organisation
- 3 É©tapes visuelles :
  1. œ… Inscription effectuÉ©e
  2. ³ VÉ©rification en cours (actif)
  3. ³ Redirection automatique (en attente)
- Message : "Cette page se mettra É  jour automatiquement dÉ¨s l'approbation"
- Informations de contact pour le support
- Bouton "Retour É  l'accueil"

## Code Technique

### Polling automatique
```javascript
const interval = setInterval(checkStatus, 5000); // Toutes les 5 secondes
```

### VÉ©rification du statut
```javascript
const response = await axios.post('/organization/login', {
  email,
  password: localStorage.getItem('temp_password')
});

if (response.data.token) {
  // ApprouvÉ© ! Rediriger
  navigate('/organization/dashboard');
}
```

## Routes

- `/organization/register` †’ Inscription
- `/organization/pending-approval` †’ Page d'attente avec auto-redirect
- `/organization/dashboard` †’ Dashboard aprÉ¨s approbation

