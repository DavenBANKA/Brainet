# Guide de Publication sur Google Play Store

## 📋 Checklist Complète

### Avant de Commencer

- [ ] Compte développeur Google Play créé (25$ one-time)
- [ ] Keystore généré et sauvegardé
- [ ] google-services.json configuré
- [ ] Application testée sur plusieurs appareils
- [ ] Toutes les fonctionnalités vérifiées

## 🔧 Étape 1: Préparation Technique

### 1.1 Générer le Keystore

```powershell
cd mobile-app
.\generate-keystore.ps1
```

**Important:** Sauvegardez le keystore et le mot de passe dans un endroit sûr!

### 1.2 Configurer Firebase (Notifications)

1. Allez sur https://console.firebase.google.com/
2. Téléchargez `google-services.json`
3. Placez-le dans `mobile-app/android/app/`

Voir: `android/app/GOOGLE_SERVICES_SETUP.md`

### 1.3 Générer le Build de Production

```powershell
cd mobile-app
.\build-production.ps1
```

Choisissez l'option 1 (AAB) pour le Play Store.

Le fichier sera généré dans: `mobile-app/output/brainet-release.aab`

## 📱 Étape 2: Création de la Fiche Play Store

### 2.1 Assets Graphiques Requis

#### Icône de l'Application
- **Taille:** 512 x 512 px
- **Format:** PNG 32-bit
- **Fond:** Transparent ou couleur unie
- **Fichier:** Utilisez votre logo Brainet

#### Bannière de Fonctionnalité (Feature Graphic)
- **Taille:** 1024 x 500 px
- **Format:** PNG ou JPEG
- **Contenu:** Logo + slogan + visuel attractif

#### Captures d'Écran (Screenshots)

**Téléphone (Obligatoire - minimum 2, maximum 8):**
- **Taille:** 16:9 ou 9:16
- **Résolution min:** 320px
- **Résolution max:** 3840px
- **Format:** PNG ou JPEG

**Recommandations:**
1. Écran d'accueil / Dashboard
2. Page de profil
3. Messagerie
4. Communautés
5. Fonctionnalité unique (IA, gamification)
6. Écran de connexion
7. Notifications
8. Paramètres

**Tablette 7" (Optionnel):**
- Même format que téléphone
- Adapté pour tablettes

**Tablette 10" (Optionnel):**
- Même format que téléphone
- Adapté pour grandes tablettes

#### Vidéo de Présentation (Optionnel mais Recommandé)
- **Durée:** 30 secondes à 2 minutes
- **Format:** YouTube
- **Contenu:** Démo des fonctionnalités principales

### 2.2 Textes et Descriptions

#### Titre de l'Application
```
Brainet
```
(30 caractères max)

#### Description Courte
```
Le réseau social professionnel africain dédié à l'apprentissage et à l'excellence. Connectez-vous, apprenez et développez vos compétences avec l'IA.
```
(80 caractères max)

#### Description Complète
```
🌟 BRAINET - LE RÉSEAU SOCIAL DE L'EXCELLENCE

Brainet est le premier réseau social professionnel africain entièrement dédié à l'apprentissage, au développement des compétences et à l'excellence académique.

🎓 FONCTIONNALITÉS PRINCIPALES

• Réseau Social Éducatif
  - Partagez vos connaissances et expériences
  - Connectez-vous avec des apprenants du monde entier
  - Rejoignez des communautés thématiques

• Intelligence Artificielle
  - Assistant IA personnalisé pour l'apprentissage
  - Recommandations de contenu adaptées
  - Analyse de progression

• Messagerie Instantanée
  - Discussions privées et de groupe
  - Partage de fichiers et médias
  - Notifications en temps réel

• Communautés et Groupes
  - Créez ou rejoignez des communautés
  - Groupes privés pour projets collaboratifs
  - Événements et calendrier partagé

• Gamification
  - Système de points et badges
  - Classements et défis
  - Récompenses pour l'engagement

• Profil Professionnel
  - CV numérique
  - Portfolio de projets
  - Certifications et compétences

🌍 POUR QUI?

• Étudiants et apprenants
• Professionnels en reconversion
• Enseignants et formateurs
• Entreprises et organisations
• Passionnés d'apprentissage continu

🔒 SÉCURITÉ ET CONFIDENTIALITÉ

• Données chiffrées
• Contrôle total de votre vie privée
• Conformité RGPD
• Modération active

💡 POURQUOI BRAINET?

Brainet n'est pas juste un réseau social, c'est une plateforme complète qui combine:
- L'aspect social de LinkedIn
- L'apprentissage de Coursera
- La collaboration de Slack
- L'engagement de TikTok

Le tout dans une interface moderne, intuitive et optimisée pour l'Afrique.

📱 TÉLÉCHARGEZ MAINTENANT

Rejoignez des milliers d'apprenants qui transforment leur avenir avec Brainet!

🌐 RESTEZ CONNECTÉS

Site web: https://www.lebrainet.com
Support: support@lebrainet.com
```
(4000 caractères max)

### 2.3 Catégorie et Tags

**Catégorie Principale:** Éducation

**Catégorie Secondaire:** Réseaux Sociaux

**Tags:**
- Apprentissage
- Éducation
- Réseau social
- IA
- Professionnel
- Communauté
- Formation
- Compétences

## 🚀 Étape 3: Publication sur Play Console

### 3.1 Créer une Nouvelle Application

1. Allez sur https://play.google.com/console
2. Cliquez sur "Créer une application"
3. Remplissez:
   - **Nom:** Brainet
   - **Langue par défaut:** Français
   - **Type:** Application
   - **Gratuit/Payant:** Gratuit

### 3.2 Configurer la Fiche du Store

#### Détails de l'Application
1. Allez dans "Présence sur le Store" > "Fiche du Store principale"
2. Uploadez tous les assets graphiques
3. Remplissez les descriptions
4. Ajoutez les captures d'écran

#### Catégorisation du Contenu
1. Répondez au questionnaire
2. Pour Brainet:
   - Pas de violence
   - Pas de contenu pour adultes
   - Interactions utilisateurs (réseau social)
   - Partage de localisation (optionnel)

#### Coordonnées
1. Email: support@lebrainet.com
2. Téléphone: +228 91596788
3. Site web: https://www.lebrainet.com

#### Politique de Confidentialité
**URL:** https://www.lebrainet.com/privacy

### 3.3 Configurer la Version

1. Allez dans "Production" > "Créer une version"
2. Uploadez le fichier AAB: `brainet-release.aab`
3. Remplissez les notes de version:

```
Version 1.0 - Lancement Initial

🎉 Bienvenue sur Brainet!

Fonctionnalités de cette version:
• Réseau social éducatif complet
• Messagerie instantanée
• Communautés et groupes privés
• Système de gamification
• Assistant IA
• Profil professionnel
• Notifications push
• Mode hors ligne

Nous sommes ravis de vous accueillir dans la communauté Brainet!
```

### 3.4 Pays et Régions

**Pays de distribution recommandés:**
- Tous les pays africains
- France
- Canada
- Belgique
- Suisse
- Autres pays francophones

### 3.5 Prix et Distribution

- **Prix:** Gratuit
- **Achats intégrés:** Non (pour l'instant)
- **Publicités:** Non
- **Distribution:** Tous les appareils compatibles

## 📊 Étape 4: Tests et Validation

### 4.1 Tests Internes (Recommandé)

1. Créez une liste de testeurs internes
2. Uploadez l'AAB en "Tests internes"
3. Testez pendant 1-2 semaines
4. Corrigez les bugs

### 4.2 Tests Fermés (Optionnel)

1. Créez une liste de 20-100 testeurs
2. Uploadez en "Tests fermés"
3. Collectez les retours
4. Améliorez l'application

### 4.3 Tests Ouverts (Optionnel)

1. Ouvrez à un public plus large
2. Limitez le nombre de testeurs si nécessaire
3. Derniers ajustements

## ✅ Étape 5: Soumission Finale

### 5.1 Vérifications Finales

- [ ] Toutes les captures d'écran uploadées
- [ ] Description complète et attractive
- [ ] Politique de confidentialité accessible
- [ ] Catégorisation du contenu complétée
- [ ] AAB uploadé et validé
- [ ] Notes de version rédigées
- [ ] Pays de distribution sélectionnés

### 5.2 Soumettre pour Révision

1. Cliquez sur "Envoyer pour révision"
2. Attendez la validation (généralement 1-3 jours)
3. Répondez aux questions si nécessaire

### 5.3 Après Publication

**Délai de révision:** 1-7 jours (généralement 24-48h)

**Statuts possibles:**
- ✅ Approuvé: L'app est publiée!
- ⏳ En révision: Patience...
- ❌ Rejeté: Lisez les raisons et corrigez

## 📈 Étape 6: Après la Publication

### 6.1 Monitoring

- Consultez les statistiques quotidiennement
- Lisez les avis utilisateurs
- Répondez aux commentaires
- Surveillez les crashs

### 6.2 Mises à Jour

Pour publier une mise à jour:

1. Incrémentez `versionCode` et `versionName` dans `build.gradle`
2. Générez un nouveau AAB
3. Uploadez dans "Production" > "Créer une version"
4. Rédigez les notes de version
5. Soumettez

### 6.3 Marketing

- Partagez le lien Play Store sur vos réseaux
- Créez une campagne de lancement
- Contactez des influenceurs
- Faites de la publicité ciblée

## 🔗 Liens Utiles

- **Play Console:** https://play.google.com/console
- **Firebase Console:** https://console.firebase.google.com/
- **Documentation Android:** https://developer.android.com/
- **Capacitor Docs:** https://capacitorjs.com/docs

## 📞 Support

En cas de problème:
- Email: support@lebrainet.com
- Documentation: Ce fichier
- Communauté: Forum Brainet

---

**Bonne chance avec votre publication! 🚀**
