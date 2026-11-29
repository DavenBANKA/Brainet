# Brainet — état au 23 octobre 2026

L’application Flutter est maintenant présente dans `mobile/`. Le paiement reste explicitement en attente. Le backend de l’équipe n’a pas été déployé ni connecté à une base distante pendant ce travail. L’aperçu et l’APK configurés avec `demo.json` utilisent un serveur local en mémoire, distinct du vrai backend Node.

## Réalisé

- Authentification e-mail, échange Google vers une session interne, onboarding, récupération et vérification d’e-mail, profil, paramètres, confidentialité, sessions et déconnexion.
- Fil, recherche, Reels, Moments, photos/vidéos/mémos/Combinés, commentaires et réponses, likes, favoris, partage, signalements, brouillons et recadrage.
- Conversations et pièces jointes, groupes et communautés, invitations, demandes de suivi et décisions de collaboration.
- Hashtags recherchés dans les contenus accessibles, création et historique local ; assistance par catégorie et lecture de l’historique privé des tickets ; parrainage raccordé aux routes existantes.
- Contrôles serveur renforcés : identité canonique/Firebase, accès aux contenus privés, permissions des fichiers de groupes, sessions révoquées, préférences de notifications et opérations SQL atomiques.
- Notifications Android/iOS raccordées au serveur : permission explicite, renouvellement, changement de compte, suppression à la déconnexion, filtrage des sessions et ouverture de la destination. Configuration Firebase/APNs réelle encore nécessaire.
- Logo Brainet pour les icônes Android/iOS/PWA et favicon. Bandeau « DÉMO LOCALE » retiré à la demande de l’utilisateur. Cette modification est visuelle, les données restent celles de la configuration choisie.

## Vérifications constatées

| Vérification | Résultat |
| --- | --- |
| Backend Node | 52 tests réussis, dont 5 pour les notifications |
| Migration mobile PostgreSQL embarqué | Réussie, y compris lien appareil/session et nettoyage à la suppression du compte |
| ESLint backend | 0 erreur, 28 avertissements de variables inutilisées |
| Flutter | 22 tests réussis ; API, sessions, invitations, recadrage, notifications, navigation et mises en page |
| Analyse Flutter | Aucune anomalie après intégration des logos originaux |
| Démonstration HTTP | 6 tests réussis |
| Compilation web | Réussie avec les logos originaux et le bandeau retiré |
| Aperçu navigateur | Fil affiché avec le nouveau logo ; page et favicon HTTP 200, connexion et fil testés via API locale |
| Passerelle Go | Tests et analyse statique réussis lors de la précédente vérification |
| Android | APK de test recompilé le 23 octobre à 15:56 UTC, signature vérifiée ; logos embarqués identiques aux originaux par SHA-256, icône extraite et vérifiée visuellement. Aucun appareil connecté pour un essai physique |
| iOS | Préparé, non compilé sous Windows |

Les 13 références visuelles couvrent les principaux écrans. Le chargement des images est attendu avant comparaison. Les références concernées par la marque ont été actualisées pour utiliser les logos originaux fournis par l’utilisateur le 23 octobre, sans recoloration.

## Écarts encore ouverts

- Le profil Figma possède un quatrième onglet « Identifications ». Le client actuel possède trois onglets ; les mentions saisies dans la légende ne constituent pas encore des identifications structurées avec notification et application complète des règles de confidentialité. Cette partie reste à implémenter.
- L’assistance permet de créer un ticket et lire les réponses ; la réponse du membre dans un ticket existant reste à compléter.
- La pagination des Reels et la gestion complète des collaborations par leur auteur restent à finaliser.
- La conformité de chaque variante des nombreuses maquettes n’est pas certifiée par les 13 références de test. Les écrans et comportements doivent encore être confrontés à une recette exhaustive.
- Paiement du badge en attente. Textes juridiques définitifs, domaine, identifiants de signature et configuration de services à fournir par l’équipe.
- Envoi réel des e-mails, Google, push, stockage R2, traitement média et IA à tester avec les services configurés. Rust/Cargo et Docker ne sont pas disponibles dans l’environnement inspecté.

## Démarrer

Suivre `mobile/README.md` : serveur API local sur 18080, aperçu web sur 8081, deux comptes fictifs. Pour Android, le script `mobile/tool/connect-android.ps1 -Install` installe l’APK et établit les redirections USB. Pour un usage partagé sans ordinateur, configurer un backend HTTPS et compiler avec `config/team.json`.
