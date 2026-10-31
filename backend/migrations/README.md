# Guide des Migrations Brainet (Neon PostgreSQL)

Ce dossier regroupe tous les scripts SQL nécessaires pour provisionner la base de données Brainet sur **Neon Serverless PostgreSQL**.

---

## ⚡ Démarrage Rapide (Recommandé)

Pour initialiser toute la base en une seule fois :
1. Connectez-vous à la console Neon : [https://console.neon.tech](https://console.neon.tech)
2. Sélectionnez votre projet (ex. `brainet-production`) et ouvrez l'onglet **SQL Editor**.
3. Copiez l'intégralité du contenu du fichier :
   👉 [`00_master_neon_init.sql`](./00_master_neon_init.sql)
4. Cliquez sur **Run**.
5. Récupérez la variable de connexion avec pooler :
   `DATABASE_URL=postgresql://user:password@ep-xyz-pooler.c-2.aws.neon.tech/neondb?sslmode=require`
   et renseignez-la dans le fichier `.env` du backend et sur le dashboard Vercel.

---

## 📚 Migrations Détaillées

Si vous préférez exécuter les scripts étape par étape :

| Script | Description |
| :--- | :--- |
| `00_master_neon_init.sql` | Schéma complet unifié (utilisateurs, posts, likes, follows, chat, parrainage, triggers) |
| `FINAL_SETUP.sql` | Schéma social historique et triggers de compteurs |
| `migration_groups_system.sql` | Gestion des communautés et espaces de discussion |
| `migration_comment_likes.sql` | Système de likes sur les commentaires |
| `migration_reposts_count.sql` | Compteurs de partages et republications |
| `migration_add_filename_extra.sql` | Métadonnées de format Combiné et carrousels |
| `add_soft_delete_to_posts.sql` | Suppression douce (soft delete) des publications |
| `supabase_schema.sql` | Schéma étendu d'administration et de modération |
