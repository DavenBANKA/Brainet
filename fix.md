# Registre des Correctifs et Ajouts Spécifiques (Branche vps-deploy)

Ce document recense les corrections de code, les fichiers manquants et les ajustements de base de données que nous avons dû réaliser et ajouter de notre côté pour faire fonctionner le projet en production. 

*(Ces ajouts compensent des oublis lors des récupérations de la branche `main` du collègue et sont spécifiques à notre stabilisation sur le VPS).*

---

## Date : 18 Juin 2026

### 1. Ajout de la méthode `.not()` au `LocalQueryBuilder`
- **Fichier modifié :** `backend/src/config/supabase.js`
- **Contexte :** Le collègue a intégré de nouvelles fonctionnalités (l'Onboarding et des filtres sur le feed social) qui utilisent la fonction `.not()` de Supabase (exemple : `.not('settings', 'is', null)`).
- **Le problème :** Sur notre VPS, nous utilisons un constructeur de requête local (`LocalQueryBuilder`) comme alternative au client natif Supabase. Ce constructeur n'avait pas été mis à jour par le collègue pour gérer `.not()`. Résultat : les appels API plantaient avec l'erreur `is(...).not is not a function`.
- **Ce que nous avons ajouté :**
  - Ajout de la fonction `not(column, operator, value)` dans la classe `LocalQueryBuilder`.
  - Ajout de la logique de traduction en requêtes SQL valides (`IS NOT NULL`, `NOT ILIKE`, `<>`, `NOT IN`) dans la fonction `buildWhereClause`.

### 2. Création de la colonne manquante `settings` (Base de données)
- **Nouveau fichier créé :** `backend/migrations/add_settings_to_students_5.sql`
- **Contexte :** Le nouveau système d'Onboarding exige de sauvegarder le pseudo et l'état d'avancement du profil dans une colonne JSON nommée `settings` dans la table `students`.
- **Le problème :** Le collègue a poussé le code JavaScript mais **n'a fourni aucun script SQL de migration** pour créer cette colonne. Sans elle, la base de données rejetait les requêtes (`column "settings" does not exist`), ce qui bloquait les utilisateurs dans une boucle infinie sur la page de profil.
- **Ce que nous avons ajouté :**
  - Création et exécution d'un script SQL contenant la commande suivante :
    ```sql
    ALTER TABLE public.students 
    ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{}'::jsonb;
    ```
  - Exécution du script directement sur la base de données de production du VPS pour débloquer la fonctionnalité.
