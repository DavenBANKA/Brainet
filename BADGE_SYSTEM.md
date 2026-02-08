# 🎖️ Système de Badges Brainet - Documentation Complète

## 📋 Vue d'ensemble

Le système de badges Brainet permet de certifier et différencier les utilisateurs et organisations avec des badges visuels officiels, via des images PNG authentiques.

---

## 🏅 Types de Badges

| Badge | Type | Couleur | Prix Mensuel | Prix Annuel (Eco) | Cible | Paiement |
|-------|------|---------|--------------|-------------------|-------|----------|
| 🔵 **Vérifié** | `verified` | Bleu | **$5/mois** | **$50/an** | Individus | PayDunya |
| 🏆 **Or Basic** | `enterprise` | Or | **$150/mois** | **$1,500/an** | PME | PayDunya |
| 🏆 **Or Full** | `enterprise` | Or | **$1,000/mois** | **$10,000/an** | Grands Groupes | PayDunya |
| ⚪ **Gouvernemental** | `government` | Gris | **$1,000/mois** | **$10,000/an** | Entités Publiques | Contrat |

---

## 🎨 Utilisation Frontend

### 1. Import du composant Badge

```jsx
import { BadgeIcon } from '../components/RealBadges';
```

### 2. Affichage dans un profil utilisateur

```jsx
<div className="user-profile">
    <h3>
        {user.firstName} {user.lastName}
        <BadgeIcon type={user.badge_type} size={22} />
    </h3>
</div>
```

### Tailles recommandées
- **Petit** : 16px (commentaires, messages)
- **Moyen** : 22px (profils, posts)
- **Grand** : 28px (titres de pages)

---

## 🔌 API Backend

### 1. Récupérer le badge d'un utilisateur
**GET** `/api/badges/:userId/:userType`

### 2. Attribuer un badge
**POST** `/api/badges/award`
```json
{
    "userId": "user-uuid",
    "badgeType": "verified",
    "paymentMethod": "paydunya",
    "expiryDate": "2027-02-08"
}
```

---

## 💳 Intégration Paiement (PayDunya)

Le système utilise **PayDunya** pour le traitement des paiements locaux et internationaux. **Aucun remboursement n'est possible après l'activation du badge.**

### Exemple d'initialisation de paiement (Backend)

```javascript
const paydunya = require('paydunya');

// Configuration (à mettre dans .env)
paydunya.setup({
  master_key: process.env.PAYDUNYA_MASTER_KEY,
  private_key: process.env.PAYDUNYA_PRIVATE_KEY,
  token: process.env.PAYDUNYA_TOKEN,
  mode: 'live' 
});

async function createBadgeInvoice(userId, badgeType, amount) {
    const invoice = new paydunya.Checkout.Invoice();
    invoice.addItem(`Badge ${badgeType} Brainet`, 1, amount, amount);
    invoice.total_amount = amount;
    
    // Données personnalisées pour le traitement après paiement
    invoice.addCustomData("userId", userId);
    invoice.addCustomData("badgeType", badgeType);

    const response = await invoice.create();
    if (response.response_code === '00') {
        return response.response_text; // URL de redirection PayDunya
    }
}
```

### Callback / IPN (Instant Payment Notification)

```javascript
app.post('/api/webhooks/paydunya', async (req, res) => {
    // Vérifier la notification avec PayDunya
    const token = req.body.token;
    const invoice = new paydunya.Checkout.Invoice();
    
    if (await invoice.confirm(token)) {
        const userId = invoice.getCustomData("userId");
        const badgeType = invoice.getCustomData("badgeType");
        
        // Activer le badge en base de données
        await activateBadge(userId, badgeType);
        
        res.status(200).send("Success");
    } else {
        res.status(400).send("Verification failed");
    }
});
```

---

## ✅ Conditions d'Utilisation Premium

- ✓ **Renouvellement** : Automatique à la date anniversaire.
- ✓ **Annulation** : Possible à tout moment (le badge reste actif jusqu'à la fin de la période payée).
- ⚠️ **Remboursement** : **Aucun remboursement** n'est effectué une fois le badge activé sur le compte.
- ✓ **Sécurité** : Transactions sécurisées et cryptées via PayDunya.

---

## ⏰ Gestion des Expirations

Un script automatique (Cron) vérifie quotidiennement les abonnements arrivant à échéance pour révoquer les badges non renouvelés.

---

## 📞 Support

Pour toute question technique ou commerciale :
- **Email** : support@brainet.com
- **Tickets** : Espace "Aide" du dashboard

---

**Dernière mise à jour** : 8 février 2026  
**Version** : 1.1.0 (Migration PayDunya)
