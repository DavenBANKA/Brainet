# 📱 Guide de Publication sur Google Play Store

## 🎯 Vue d'ensemble

Ce guide vous accompagne étape par étape pour publier l'application Brainet sur le Google Play Store.

---

## 📋 Prérequis

### 1. Compte Google Play Console
- [ ] Créer un compte développeur Google Play (25$ one-time fee)
- [ ] URL: https://play.google.com/console/signup

### 2. Outils nécessaires
- [ ] Node.js installé
- [ ] Java JDK installé (pour keytool et gradle)
- [ ] Android Studio (optionnel mais recommandé)

---

## 🔐 ÉTAPE 1: Générer le Keystore (CRITIQUE)

### Pourquoi c'est important?
Le keystore est votre "signature numérique". Sans lui, vous ne pourrez JAMAIS mettre à jour votre app sur le Play Store!

### Génération

#### Sur Windows:
```bash
cd mobile-app/android/app/keystore
generate-keystore.bat
```

#### Sur Mac/Linux:
```bash
cd mobile-app/android/app/keystore
chmod +x generate-keystore.sh
./generate-keystore.sh
```

### Informations à fournir:
- **Mot de passe**: Choisissez un mot de passe FORT (notez-le dans un gestionnaire de mots de passe!)
- **Nom**: Brainet Team
- **Organisation**: Brainet
- **Ville**: Lomé (ou votre ville)
- **État**: Maritime (ou votre région)
- **Code pays**: TG (pour Togo)

### Configuration post-génération:
1. Copiez `keystore.properties.example` vers `keystore.properties`
2. Remplissez avec vos vraies valeurs:
```properties
storePassword=VOTRE_MOT_DE_PASSE
keyPassword=VOTRE_MOT_DE_PASSE
keyAlias=brainet-key
storeFile=keystore/brainet-release-key.keystore
```

### ⚠️ SÉCURITÉ CRITIQUE
- ✅ Sauvegardez le keystore dans un cloud privé (Google Drive, Dropbox, etc.)
- ✅ Notez le mot de passe dans un gestionnaire sécurisé (LastPass, 1Password, etc.)
- ❌ Ne commitez JAMAIS le keystore sur Git
- ❌ Ne partagez JAMAIS le keystore publiquement

---

## 🏗️ ÉTAPE 2: Build de l'Application

### Build AAB (recommandé pour Play Store)
```bash
cd mobile-app
node build-release.js aab
```

### Build APK (pour tests locaux)
```bash
cd mobile-app
node build-release.js apk
```

### Fichiers générés:
- `mobile-app/brainet-release.aab` - Pour le Play Store
- `mobile-app/brainet-release.apk` - Pour tests locaux

---

## 🎨 ÉTAPE 3: Préparer les Assets Play Store

### 3.1 Icône de l'application
- **Format**: PNG
- **Taille**: 512 x 512 px
- **Fond**: Transparent ou couleur unie
- **Contenu**: Logo Brainet

### 3.2 Bannière de fonctionnalité (Feature Graphic)
- **Format**: PNG ou JPEG
- **Taille**: 1024 x 500 px
- **Contenu**: Logo + slogan "Le réseau social où l'intelligence recalcule l'avenir"

### 3.3 Captures d'écran
**Minimum requis**: 2 captures
**Recommandé**: 8 captures

**Téléphone (obligatoire)**:
- Format: 16:9 ou 9:16
- Taille min: 320px
- Taille max: 3840px
- Suggestions de captures:
  1. Écran de connexion
  2. Fil d'actualité
  3. Profil utilisateur
  4. Messagerie
  5. Communautés
  6. Cours/Formations
  7. Notifications
  8. Paramètres

**Tablette 7" (optionnel)**:
- Même format que téléphone

**Tablette 10" (optionnel)**:
- Même format que téléphone

### 3.4 Vidéo de présentation (optionnel mais recommandé)
- **Durée**: 30 secondes à 2 minutes
- **Format**: YouTube
- **Contenu**: Démo des fonctionnalités principales

---

## 📝 ÉTAPE 4: Informations de l'Application

### 4.1 Titre et description

**Titre de l'application** (30 caractères max):
```
Brainet - Réseau Social
```

**Description courte** (80 caractères max):
```
Le réseau social où l'intelligence recalcule l'avenir. Apprenez et connectez.
```

**Description complète** (4000 caractères max):
```
🌟 Brainet - Le Réseau Social Professionnel Africain

Brainet est bien plus qu'un simple réseau social. C'est une plateforme révolutionnaire qui combine l'apprentissage, le networking professionnel et l'intelligence artificielle pour créer un écosystème unique dédié à l'excellence et au développement des compétences.

🎓 APPRENTISSAGE & FORMATION
• Accédez à des cours et formations de qualité
• Certifications reconnues
• Parcours d'apprentissage personnalisés
• Contenu créé par des experts

🤝 NETWORKING PROFESSIONNEL
• Connectez-vous avec des professionnels de votre domaine
• Rejoignez des communautés thématiques
• Participez à des discussions enrichissantes
• Développez votre réseau professionnel

💬 MESSAGERIE & COLLABORATION
• Messagerie instantanée sécurisée
• Groupes privés pour vos projets
• Partage de fichiers et médias
• Notifications en temps réel

🏆 GAMIFICATION & MOTIVATION
• Système de points et badges
• Classements et défis
• Récompenses pour votre progression
• Suivi de vos accomplissements

🔒 SÉCURITÉ & CONFIDENTIALITÉ
• Données chiffrées
• Contrôle total de votre vie privée
• Authentification sécurisée
• Conformité RGPD

🌍 POUR QUI?
• Étudiants cherchant à développer leurs compétences
• Professionnels en quête de formation continue
• Entreprises souhaitant former leurs équipes
• Créateurs de contenu éducatif
• Communautés d'apprentissage

✨ FONCTIONNALITÉS PRINCIPALES
• Fil d'actualité personnalisé
• Profil professionnel complet
• Système de recommandations intelligent
• Calendrier et planning
• Mode hors ligne
• Interface moderne et intuitive

Rejoignez Brainet aujourd'hui et faites partie de la révolution de l'apprentissage social en Afrique!

📧 Support: support@lebrainet.com
🌐 Site web: https://www.lebrainet.com
```

### 4.2 Catégorie
**Catégorie principale**: Éducation
**Catégorie secondaire**: Réseaux sociaux

### 4.3 Tags
```
réseau social, éducation, formation, apprentissage, e-learning, 
networking, professionnel, afrique, intelligence artificielle, 
cours en ligne, certification, communauté
```

---

## 🔗 ÉTAPE 5: Liens et Contacts

### 5.1 Site web
```
https://www.lebrainet.com
```

### 5.2 Email de contact
```
support@lebrainet.com
```

### 5.3 Politique de confidentialité (OBLIGATOIRE)
Créez une page sur votre site:
```
https://www.lebrainet.com/privacy-policy
```

Contenu minimum requis:
- Données collectées
- Utilisation des données
- Partage des données
- Droits des utilisateurs
- Contact pour questions

### 5.4 Conditions d'utilisation
```
https://www.lebrainet.com/terms
```

---

## 🎯 ÉTAPE 6: Configuration Play Console

### 6.1 Créer l'application
1. Connectez-vous à https://play.google.com/console
2. Cliquez sur "Créer une application"
3. Remplissez les informations de base

### 6.2 Fiche du Play Store
1. Allez dans "Présence sur le Play Store" > "Fiche du Play Store"
2. Uploadez tous les assets (icône, captures, bannière)
3. Remplissez les descriptions
4. Ajoutez les informations de contact

### 6.3 Classification du contenu
1. Allez dans "Règles" > "Classification du contenu"
2. Répondez au questionnaire
3. Catégorie suggérée: "Réseaux sociaux" ou "Éducation"

### 6.4 Public cible et contenu
1. Définissez la tranche d'âge: 13+
2. Indiquez si l'app contient des publicités: Non (ou Oui si applicable)
3. Précisez si c'est une app pour enfants: Non

### 6.5 Tarification et distribution
1. **Gratuit** ou **Payant**: Gratuit
2. **Pays de distribution**: Sélectionnez tous les pays ou ceux qui vous intéressent
3. **Consentement**: Acceptez les conditions

---

## 📤 ÉTAPE 7: Upload de l'AAB

### 7.1 Créer une release
1. Allez dans "Release" > "Production"
2. Cliquez sur "Créer une release"
3. Uploadez `brainet-release.aab`

### 7.2 Notes de version
```
Version 1.0 - Lancement initial

🎉 Bienvenue sur Brainet!

Fonctionnalités de cette version:
• Création de compte et connexion
• Fil d'actualité personnalisé
• Profil utilisateur complet
• Messagerie instantanée
• Communautés et groupes
• Système de notifications
• Mode hors ligne
• Et bien plus encore!

Nous sommes ravis de vous accueillir dans notre communauté!
```

### 7.3 Soumettre pour révision
1. Vérifiez que tous les champs sont remplis
2. Cliquez sur "Envoyer pour révision"
3. Attendez l'approbation de Google (généralement 1-3 jours)

---

## 🧪 ÉTAPE 8: Tests (Optionnel mais recommandé)

### 8.1 Test interne
1. Créez une release de test interne
2. Ajoutez des testeurs (emails)
3. Partagez le lien de test
4. Collectez les retours

### 8.2 Test fermé (Alpha/Beta)
1. Créez une release alpha ou beta
2. Définissez le nombre de testeurs
3. Partagez le lien public ou privé
4. Analysez les crashs et retours

---

## ✅ Checklist finale avant publication

- [ ] Keystore généré et sauvegardé
- [ ] AAB buildé et testé
- [ ] Icône 512x512 créée
- [ ] Bannière 1024x500 créée
- [ ] 2-8 captures d'écran prêtes
- [ ] Descriptions rédigées
- [ ] Politique de confidentialité publiée
- [ ] Conditions d'utilisation publiées
- [ ] Classification du contenu complétée
- [ ] Public cible défini
- [ ] Pays de distribution sélectionnés
- [ ] Notes de version rédigées
- [ ] AAB uploadé
- [ ] Tous les champs Play Console remplis

---

## 🚀 Après la publication

### Suivi
- Consultez les statistiques dans Play Console
- Répondez aux avis utilisateurs
- Surveillez les crashs et erreurs
- Analysez les métriques d'engagement

### Mises à jour
1. Incrémentez `versionCode` et `versionName` dans `build.gradle`
2. Buildez un nouvel AAB
3. Créez une nouvelle release
4. Rédigez les notes de version
5. Soumettez pour révision

---

## 🆘 Support

En cas de problème:
- Documentation Google: https://support.google.com/googleplay/android-developer
- Support Brainet: support@lebrainet.com

---

## 📚 Ressources utiles

- [Guide officiel Google Play](https://developer.android.com/distribute/best-practices/launch)
- [Checklist de lancement](https://developer.android.com/distribute/best-practices/launch/launch-checklist)
- [Règles du Play Store](https://play.google.com/about/developer-content-policy/)
- [Optimisation de la fiche](https://developer.android.com/distribute/best-practices/launch/store-listing)

---

Bonne chance avec votre publication! 🎉
