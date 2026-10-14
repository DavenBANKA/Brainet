# Brainet — réseau social

Brainet est un réseau social centré sur les publications, photos, vidéos, Reels, Moments et échanges entre membres, avec une expérience mobile de type Instagram.

## Périmètre du dépôt

- `backend/` : API Node.js / Express, authentification, comptes, fonctions sociales, messagerie, notifications et administration.
- `gateway/` : passerelle Go, proxy, limitation de débit et compteur d'inscriptions aux comptes.
- `media-service/` : traitement des images, vidéos, audio et documents en Rust.
- `infra/` : déploiement des services avec Docker Compose.

Les anciennes interfaces utilisateur ont été retirées. La future interface peut être développée indépendamment et appeler l'API.

## Fonctions conservées

- Authentification e-mail / mot de passe et Firebase, onboarding et paramètres du compte.
- Profils, photos de profil et couvertures, abonnés et abonnements.
- Fil social, découverte, recherche et recommandations de contenus ou de membres.
- Publications texte et médias, albums, Reels et Moments.
- Commentaires, réactions, republications, partages et publications collaboratives.
- Publications et vidéos enregistrées en favoris privés.
- Parrainage : lien personnel, filleuls et remise de 10 % sur le badge payant pour le parrain par filleul validé, non cumulable.
- Combiné : publication structurée composée de parties Post et Mémo (contrat historique album).
- Messagerie privée avec texte, images, vidéos, documents, vocaux et localisation ; blocage et suppression des conversations.
- Communautés et groupes privés : membres, invitations et permissions.
- Notifications et notifications push.
- Comptes organisation, groupes et statistiques sociales ; administration, modération, annonces et feedback.
- Graphe social Constellation, limité aux publications et abonnements.
- Outils IA sociaux Ollama : rédaction, recommandations et modération.
- Traitement et stockage des médias, prévisualisations Open Graph des liens partagés.

Ce périmètre décrit le code conservé, pas une certification du fonctionnement en production de chaque fonction.

## Compatibilité des comptes

Les noms historiques `students`, `student_groups`, `student_notifications`, le rôle `student` et les routes `/api/students` désignent désormais des membres du réseau social. Ils sont conservés pour préserver les données et les contrats API. Les organisations restent des comptes sociaux collectifs. Les inscriptions publiques sont des créations de compte.

## Surface API pour la nouvelle interface

| Préfixe | Usage |
| --- | --- |
| `/api/auth` | Authentification |
| `/api/students` | Membres, onboarding, groupes, notifications, paramètres |
| `/api/social` | Publications, profils, interactions, abonnements, Reels |
| `/api/social/search` | Recherche sociale |
| `/api/messages` | Messagerie |
| `/api/favorites` | Publications enregistrées uniquement |
| `/api/referrals` | Parrainage et avantages sur le badge payant |
| `/api/social/explore` | Recherche sociale, onglet Explorer |
| `/api/recommendations` | Recommandations sociales |
| `/api/constellation` | Graphe social |
| `/api/ai/ollama` | Outils IA sociaux |
| `/api/upload` | Médias |
| `/api/push` | Notifications push |
| `/api/organization` | Comptes organisation et groupes |
| `/api/admin`, `/api/system`, `/api/flux` | Administration et statistiques sociales |
| `/api/announcements`, `/api/feedbacks` | Annonces et feedback |
| `/api/public` | Informations publiques et inscriptions aux comptes |
| `/api/health` | Santé de l'API |

Consulter les fichiers de routes pour les méthodes, paramètres et permissions précis.

## Démarrage

Configurer `backend/.env` à partir de `backend/.env.example`. Depuis la racine : `npm run setup`, puis `npm run dev`. Le traitement média nécessite le service Rust.

Pour lancer toute la stack : `docker compose -f infra/docker-compose.yml up --build`. La passerelle expose le port 8080. Aucun déploiement distant n'est effectué par le nettoyage du dépôt.

## Données existantes

Les fichiers SQL du dépôt ont été recentrés sur le social. Modifier ces fichiers ne modifie pas une base déjà déployée. Aucun script n'a été exécuté sur une base distante. Les anciennes données pédagogiques et de récompenses éventuellement présentes dans Supabase nécessitent une migration de base séparée avant suppression définitive.

## Maquettes de la future application

Prévoir : bienvenue, connexion et inscription ; accueil et découverte ; recherche ; détail des contenus et commentaires ; création de publication, album, Reel et Moment ; profils et abonnements ; messages ; communautés et groupes privés ; activité ; favoris ; paramètres, sécurité, apparence, langue, aide, confidentialité et suppression du compte.

Pour chaque parcours, prévoir les permissions, le clavier, les chargements, listes vides, erreurs réseau, transferts de médias et accès refusés.

La navigation mobile retenue est **Accueil · Explorer/recherche · Reels · Messages · Profil**. Voir [l’inventaire Figma](docs/MAQUETTES_MOBILE.md) et [le module Parrainage](docs/PARRAINAGE.md). Le badge payant nécessite encore le branchement d’un prestataire de paiement.
