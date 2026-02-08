# 🛍️ Boutique de Badges Brainet - Guide d'utilisation

## 📍 Accès

La boutique est accessible à l'adresse : **`/dashboard/shop`**

Ou via le lien direct : `http://localhost:3000/dashboard/shop`

## 💎 Offres Disponibles

### 1. Badge Bleu Vérifié - Premium Individuel
- **Prix** : 5 $ / mois
- **Pour** : Étudiants / Utilisateurs individuels
- **Fonctionnalités** :
  - Badge de vérification bleu
  - Priorité dans les recherches
  - Profil mis en avant
  - Support prioritaire
  - Statistiques avancées

### 2. Badge Or - Business Basic
- **Prix** : 150 $ / mois (~2 000 $ / an)
- **Pour** : Petites entreprises
- **Fonctionnalités** :
  - Badge or certifié
  - Jusqu'à 10 employés
  - Tableau de bord entreprise
  - Analytics de base
  - Support email prioritaire
  - Intégration API basique

### 3. Badge Or - Business Full Access
- **Prix** : 1 000 $ / mois (~10 000 $ / an)
- **Pour** : Grandes entreprises
- **Fonctionnalités** :
  - Badge or certifié premium
  - Employés illimités
  - Toutes les fonctionnalités
  - Analytics avancés & BI
  - Support 24/7 dédié
  - API complète + webhooks
  - White-label disponible
  - Account manager dédié

### 4. Badge Gris Gouvernemental
- **Prix** : 1 000 $ / mois
- **Pour** : Entités publiques & gouvernementales
- **Modalité** : Contrat sur-mesure (cliquer sur "Nous Contacter")
- **Fonctionnalités** :
  - Badge gouvernemental certifié
  - Contrat personnalisé
  - Conformité RGPD/ISO
  - Hébergement sécurisé
  - Support dédié 24/7
  - Formation incluse
  - SLA garanti 99.9%
  - Audit de sécurité régulier

## 🔧 Intégration dans la Navigation

Pour ajouter un lien vers la boutique dans le menu :

```javascript
// Dans DashboardLayout.js ou votre composant de navigation
import { ShoppingBag } from 'lucide-react';

<Link
 to="/dashboard/shop"
  className="menu-item"
>
  <ShoppingBag size={20} />
  <span>Boutique</span>
</Link>
```

## 💳 Intégration Paiement (À venir)

Le système de paiement sera intégré avec **Stripe** :

```javascript
// Exemple d'intégration Stripe
import { loadStripe } from '@stripe/stripe-js';

const handleCheckout = async (planId) => {
  const stripe = await loadStripe(process.env.REACT_APP_STRIPE_KEY);
  
  const response = await fetch('/api/create-checkout-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planId })
  });
  
  const session = await response.json();
  await stripe.redirectToCheckout({ sessionId: session.id });
};
```

## 🎯 Prochaines Étapes

1. ✅ Migration SQL appliquée
2. ✅ API Routes créées
3. ✅ Page Boutique créée
4. ⏳ Intégration Stripe
5. ⏳ Webhooks de paiement
6. ⏳ Email de confirmation
7. ⏳ Gestion des renouvellements
8. ⏳ Dashboard admin pour badges gouvernementaux

## 🔐 Sécurité

- Tous les paiements sont traités via Stripe (PCI-DSS compliant)
- Les badges gouvernementaux nécessitent une validation manuelle
- Les abonnements sont gérés via `badge_subscriptions` table
- Expiration automatique après 30 jours sans renouvellement

## 📞 Support

Pour toute question concernant les badges :
- Badge Bleu/Or : Support standard
- Badge Gouvernemental : Contacter directement l'équipe commerciale via `/contact?subject=government-badge`
