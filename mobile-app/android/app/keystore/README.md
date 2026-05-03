# Keystore Brainet

## Informations du Keystore

- **Fichier**: brainet-release-key.keystore
- **Alias**: brainet-key
- **Validité**: 25 ans (9125 jours)

## Commande de génération

Pour générer le keystore, exécutez cette commande dans le terminal:

```bash
keytool -genkey -v -keystore mobile-app/android/app/keystore/brainet-release-key.keystore -alias brainet-key -keyalg RSA -keysize 2048 -validity 9125
```

## Informations à fournir lors de la génération

Vous serez invité à fournir:
1. **Mot de passe du keystore** (à retenir absolument!)
2. **Prénom et nom**: Brainet Team
3. **Unité organisationnelle**: Development
4. **Organisation**: Brainet
5. **Ville**: [Votre ville]
6. **État/Province**: [Votre région]
7. **Code pays**: TG (ou votre pays)

## ⚠️ IMPORTANT - SÉCURITÉ

1. **NE JAMAIS COMMITER CE FICHIER DANS GIT**
2. **Sauvegarder le keystore dans un endroit sûr** (cloud privé, coffre-fort numérique)
3. **Noter le mot de passe dans un gestionnaire de mots de passe**
4. **Si vous perdez ce keystore, vous ne pourrez JAMAIS mettre à jour votre app sur le Play Store**

## Configuration dans key.properties

Créez le fichier `mobile-app/android/key.properties` avec:

```properties
storePassword=VOTRE_MOT_DE_PASSE
keyPassword=VOTRE_MOT_DE_PASSE
keyAlias=brainet-key
storeFile=keystore/brainet-release-key.keystore
```

## Vérification du keystore

Pour vérifier que le keystore a été créé correctement:

```bash
keytool -list -v -keystore mobile-app/android/app/keystore/brainet-release-key.keystore -alias brainet-key
```
