# Brainet — Document de Spécifications Globales & Cahier des Charges

Ce document présente une vue d'ensemble exhaustive du projet **Brainet**, une plateforme d'apprentissage collaboratif professionnelle personnalisée qui intègre une couche de réseau social et d'intelligence artificielle avancée (locale et cloud).

---

## 📋 Table des Matières

1. [Introduction & Vision du Projet](#1-introduction--vision-du-projet)
2. [Architecture Technique & Écosystème](#2-architecture-technique--écosystème)
3. [Structure de la Base de Données (Supabase/PostgreSQL)](#3-structure-de-la-base-de-données-supabasepostgresql)
4. [Fonctionnalités Détaillées (Cahier des Charges)](#4-fonctionnalités-détaillées-cahier-des-charges)
   - [4.1 LMS (Gestion de l'Apprentissage & Formation)](#41-lms-gestion-de-lapprentissage--formation)
   - [4.2 Répétition Espacée (Spaced Repetition)](#42-répétition-espacée-spaced-repetition)
   - [4.3 Mentorat Intelligent & Matchmaking](#43-mentorat-intelligent--matchmaking)
   - [4.4 Réseau Social Professionnel & Algorithmes de Flux](#44-réseau-social-professionnel--algorithmes-de-flux)
   - [4.5 Reels (Vidéos Verticales) & Moments (Stories)](#45-reels-vidéos-verticales--moments-stories)
   - [4.6 Messagerie Instantanée Multimédia](#46-messagerie-instantanée-multimédia)
   - [4.7 Diffusion en Direct (Live Streaming)](#47-diffusion-en-direct-live-streaming)
   - [4.8 Couches d'Intelligence Artificielle (Mistral Cloud & Ollama Local)](#48-couches-dintelligence-artificielle-mistral-cloud--ollama-local)
   - [4.9 DRM, Sécurisation des Médias & Compression](#49-drm-sécurisation-des-médias--compression)
   - [4.10 Portail Administrateur / Créateur (Vite/React 19)](#410-portail-administrateur--créateur-vitereact-19)
   - [4.11 Applications Mobiles & Application Desktop](#411-applications-mobiles--application-desktop)
   - [4.12 Compteur Public de Suivi des Inscriptions](#412-compteur-public-de-suivi-des-inscriptions)
5. [Spécifications Non Fonctionnelles & SEO](#5-spécifications-non-fonctionnelles--seo)

---

## 1. Introduction & Vision du Projet

**Brainet** est conçu pour transformer la formation en entreprise et l'apprentissage individuel en remplaçant les LMS traditionnels, souvent passifs et isolés, par un **réseau social d'apprentissage actif**. 

L'approche repose sur trois piliers fondamentaux :
1. **L'Apprentissage Actif et Rythmé** : Cours découpés en modules quotidiens avec quiz immédiats, évaluations hebdomadaires, examens finaux et mémorisation à long terme via répétition espacée.
2. **La Collaboration Sociale** : Échanges de connaissances via des publications (posts, vidéos, documents, reels, moments), des groupes de discussion thématiques (publics ou privés) et du mentorat automatique basé sur les compétences.
3. **L'Assistance IA Hybride** : Un chatbot Mistral haut de gamme servant de tuteur pédagogique personnalisé d'un côté, et un moteur IA local (Ollama) de l'autre pour trier les flux, résumer l'actualité, modérer les contenus et guider les créations.

---

## 2. Architecture Technique & Écosystème

Brainet est architecturé sous la forme d'un monorepo contenant les applications et services suivants :

```mermaid
graph TD
    subgraph Clients
        FE[frontend / React 18 SPA]
        FC[frontend-creator / React 19 + Vite]
    end

    GW["gateway / Go — proxy + SSE + rate-limit"]

    subgraph Runtimes
        BE[core-api / Node.js + Express]
        MED[media-service / Rust — Axum]
    end

    subgraph Services Externes
        DB[(Supabase / PostgreSQL)]
        AI1[Mistral AI API]
        AI2[Ollama Local / Qwen-3:8B]
        STR[Cloudflare R2 / S3]
        NOTIF[Firebase Cloud Messaging]
    end

    FE -->|/api/*| GW
    FC -->|/api/*| GW
    GW -->|proxy /api/*| BE
    GW -->|/media/*| MED
    GW -.->|SSE signups-stream| GW

    BE -->|SQL Query / RPC| DB
    BE -->|Tuteur Pédagogique| AI1
    BE -->|Scoring Feed / Recommandations / Modération| AI2
    BE -->|traitement média| MED
    BE -->|Push Notifications| NOTIF
    MED -->|Watermark / compression / OG| STR
```

### 🛠️ Stack Technique par Composant

> **Architecture (évolution) :** le backend est passé à une cible **polyglotte** — core-api Node (métier + orchestration), passerelle **Go** (`/gateway`, edge + SSE + rate-limit) et **media-service Rust** (`/media-service`, traitement média). Détails et plan : [`docs/ARCHITECTURE_BACKEND.md`](docs/ARCHITECTURE_BACKEND.md).

*   **Core-API (`/backend`)** — métier & orchestration :
    *   Node.js (type `module` ES6), Express, découpé en **6 modules** de domaine + couche `platform/` (config, db, logger pino, auth).
    *   Client `@supabase/supabase-js` et driver `pg` pour PostgreSQL.
    *   Client `@aws-sdk/client-s3` pour l'upload de médias volumineux vers Cloudflare R2.
    *   SDK `@mistralai/mistralai` pour le tutorat pédagogique + serveur local Ollama.
    *   `firebase-admin` pour les notifications push.
    *   **Tout le traitement média est délégué au media-service** (plus de `sharp`/`ffmpeg` côté Node).

*   **Passerelle (`/gateway`)** — Go :
    *   Reverse proxy streaming devant le core-api, **hub SSE natif** (`/api/public/signups-stream`), rate-limiting par IP. Point d'entrée unique (`:8080`).

*   **Media-service (`/media-service`)** — Rust (Axum) :
    *   Compression d'images (crate `image`), rasterisation SVG→PNG des OG (resvg), watermark + transcodage vidéo (ffmpeg), audio, miniatures, sonde de durée (ffprobe), compression PDF (ghostscript).

*   **Frontend Principal (`/frontend`)** :
    *   Single Page Application (SPA) React 18.
    *   CSS Natif (CSS Variables, thèmes dynamiques light/dark configurables).
    *   Routage via `react-router-dom` v6.
    *   Bibliothèques : `recharts` (graphiques analytiques), `lucide-react` (iconographie), `canvas-confetti` (célébrations ludiques), `use-sound` (retours sonores), `react-helmet-async` (balises SEO meta & OpenGraph).
    *   Configuration Capacitor intégrée (`@capacitor/core`, `@capacitor/push-notifications`) pour compiler en une seule commande vers iOS et Android.

*   **Portail Créateurs / Admins (`/frontend-creator`)** :
    *   SPA React 19 + Vite pour des performances optimales.
    *   Recharts pour les indicateurs financiers, les statistiques d'utilisation sociale, d'engagement sur les cours et de rétention utilisateur.
    *   Système de modération de contenu en temps réel et de validation d'entreprises (multi-tenant).

> **Retirés :** les clients **mobile** (Capacitor `/mobile-app`, Flutter `/mobile-flutter`) et **desktop** (Electron `/desktop-app`) ont été supprimés — le projet est recentré sur le web. L'ex-app **`/following`** (compteur public d'inscriptions temps réel) a été **fusionnée dans le portail creator** (route publique `/live`).

---

## 3. Structure de la Base de Données (Supabase/PostgreSQL)

La base de données repose sur l'écosystème PostgreSQL managé de Supabase. Les clés primaires utilisent majoritairement le type `UUID` avec génération automatique.

```mermaid
erDiagram
    ORGANIZATIONS {
        uuid id PK
        string name
        string email
        string password_hash
        string access_code
        string status
        string subscription_status
    }
    STUDENTS {
        uuid id PK
        uuid uid FK "Firebase / Auth ID"
        uuid organization_id FK
        string first_name
        string last_name
        string email
        string password_hash
        string avatar_url
        string cover_url
        integer followers_count
        integer following_count
    }
    COURSES {
        uuid id PK
        string title
        string description
        integer duration_days
    }
    COURSE_METADATA {
        uuid id PK
        uuid course_id FK
        string subject
        string level
    }
    ENROLLMENTS {
        uuid id PK
        uuid student_id FK
        uuid course_id FK
        integer current_day
        string status
        decimal final_grade
    }
    DAILY_MODULES {
        uuid id PK
        uuid course_id FK
        integer day_number
        string title
        jsonb content
        jsonb exercises
        jsonb daily_quiz
    }
    EVALUATIONS {
        uuid id PK
        uuid course_id FK
        integer day_number
        jsonb questions
        jsonb correct_answers
    }
    EVALUATION_SUBMISSIONS {
        uuid id PK
        uuid enrollment_id FK
        uuid evaluation_id FK
        jsonb answers
        decimal grade
    }
    CERTIFICATES {
        uuid id PK
        uuid enrollment_id FK
        string student_name
        string course_title
        decimal grade
        timestamp issued_at
    }
    STUDENT_LEARNING_MEMORY {
        bigint id PK
        uuid student_id FK
        uuid enrollment_id FK
        jsonb question_data
        integer success_count
        float ease_factor
        integer interval_days
        date next_review_date
    }
    SOCIAL_POSTS {
        uuid id PK
        uuid author_id
        string author_type
        string content
        string media_type
        string media_url
        uuid original_post_id FK
        uuid group_id FK
        integer likes_count
        integer comments_count
        integer shares_count
        integer views_count
    }
    SOCIAL_FOLLOWS {
        uuid id PK
        uuid follower_id
        string follower_type
        uuid following_id
        string following_type
    }
    ORGANIZATION_GROUPS {
        uuid id PK
        uuid organization_id FK
        string name
        string description
        string type "public/private/closed"
        uuid created_by
    }

    ORGANIZATIONS ||--o{ STUDENTS : hosts
    ORGANIZATIONS ||--o{ ORGANIZATION_GROUPS : owns
    STUDENTS ||--o{ ENROLLMENTS : takes
    COURSES ||--o{ ENROLLMENTS : has
    COURSES ||--o| COURSE_METADATA : describes
    COURSES ||--o{ DAILY_MODULES : contains
    COURSES ||--o{ EVALUATIONS : schedules
    ENROLLMENTS ||--o{ EVALUATION_SUBMISSIONS : grades
    ENROLLMENTS ||--o{ DAILY_QUIZ_SUBMISSIONS : tracks
    ENROLLMENTS ||--o| CERTIFICATES : issues
    STUDENTS ||--o{ STUDENT_LEARNING_MEMORY : remembers
    STUDENTS ||--o{ SOCIAL_POSTS : publishes
    SOCIAL_POSTS ||--o{ SOCIAL_LIKES : receives
    SOCIAL_POSTS ||--o{ SOCIAL_COMMENTS : receives
    STUDENTS ||--o{ SOCIAL_FOLLOWS : follows
```

### Triggers SQL & Fonctions Stockées (RPC) notables :
*   `trigger_update_likes_count` & `trigger_update_comments_count` : Maintiennent en temps réel les compteurs de popularité des posts lors d'insertions/suppressions de likes ou commentaires.
*   `trigger_update_follow_counts` : Met à jour dynamiquement `followers_count` et `following_count` sur les profils étudiants/organisations dès qu'une relation est créée ou rompue.
*   `check_and_award_badges()` : Analyse la table `certificates` et décerne automatiquement des badges de gamification (`scholar`, `master`, `legend`, `boss`) basés sur le taux de réussite académique (ex: note supérieure à 80%).
*   `notify_students_new_group()` : Envoie automatiquement une invitation système / notification à tous les membres d'une organisation lorsqu'un nouveau groupe interne privé est mis en ligne.

---

## 4. Fonctionnalités Détaillées (Cahier des Charges)

### 4.1 LMS (Gestion de l'Apprentissage & Formation)
Le système gère des parcours de formation structurés avec une granularité temporelle :
*   **Parcours Linéaire Quotidien** : Chaque cours dispose d'un programme étalé sur $N$ jours (`duration_days`). Les étudiants progressent jour après jour (`current_day`).
*   **Structure d'un Module Quotidien** :
    *   **Leçon** : Contenu théorique au format JSON structuré, rendu de manière responsive et stylisée.
    *   **Exercices** : Activités pratiques interactives.
    *   **Quiz du Jour** : Questionnaire à choix multiples pour valider l'accès au jour suivant.
*   **Évaluations Hebdomadaires** : Examens obligatoires récapitulatifs pour valider les acquis de la semaine.
*   **Examen Final & Certification** : À la fin de la durée réglementaire, l'élève effectue un examen final global. En cas de succès (note minimale requise), un certificat de réussite infalsifiable est généré (`certificates`).

### 4.2 Répétition Espacée (Spaced Repetition)
Afin d'éviter la courbe de l'oubli, Brainet intègre un système d'apprentissage basé sur l'algorithme **SuperMemo SM-2** :
*   Chaque question à laquelle l'étudiant répond incorrectement ou avec difficulté dans ses quiz est enregistrée dans sa mémoire d'apprentissage (`student_learning_memory`).
*   L'algorithme calcule dynamiquement le facteur de facilité (`ease_factor`), le nombre de réussites consécutives (`success_count`) et le délai de révision optimal en jours (`interval_days`).
*   Chaque jour, la plateforme propose à l'étudiant une liste personnalisée de questions à revoir (`next_review_date <= CURRENT_DATE`), maximisant la rétention d'informations sur le long terme.

### 4.3 Mentorat Intelligent & Matchmaking
Favoriser l'entraide sociale est au cœur de Brainet. La base de données calcule des affinités d'expertise :
*   **Calcul de l'Expertise** : La vue SQL `user_expertise_stats` analyse le niveau de réussite de chaque étudiant par sujet en fonction de ses performances dans les modules de répétition espacée.
*   **Algorithme de Matchmaking (`get_smart_matches`)** : 
    *   Identifie les thématiques dans lesquelles un apprenant éprouve des difficultés ou vient de s'inscrire.
    *   Recherche les autres membres de la plateforme (hors lui-même) qualifiés d'**experts** (seuil de réussite élevé sur cette même matière).
    *   Propose à l'étudiant des contacts "Mentors" pertinents à suivre et avec qui démarrer une conversation d'entraide.

### 4.4 Réseau Social Professionnel & Algorithmes de Flux
Brainet inclut un fil d'actualité social complet :
*   **Création de Posts** : Prise en charge des textes enrichis, images (redimensionnées et converties), vidéos (watermarkées) et documents PDF.
*   **Interactions** : Aimer (Likes), Commenter, Reposter (Partager une publication existante) et Suivre des comptes (Follow).
*   **Espaces de Discussion (Groupes)** :
    *   `public` : Communautés thématiques ouvertes à tous les inscrits de la plateforme.
    *   `private` : Groupes fermés réservés aux employés d'une entreprise / organisation spécifique.
    *   `closed` : Cercles de travail privés, accessibles uniquement sur invitation manuelle du créateur du groupe.
*   **Algorithme de Tendance (Trending Feed - avec Jitter)** :
    *   Trie les publications publiques selon un score de pertinence : 
        $$\text{Score} = \left( \frac{\text{Engagement} + \text{Bonus Découverte}}{\text{Temps écoulé (Gravité)}} \right) \times \text{Jitter}$$
    *   *Engagement* : $\text{Likes} \times 12 + \text{Commentaires} \times 25 + \text{Reposts} \times 40 + \ln(\text{Vues}) \times 10$.
    *   *Bonus Découverte* : Accorde $+60$ points aux publications de moins de 12 heures et $+30$ points aux publications n'ayant pas encore reçu de vues pour donner une chance aux nouveaux créateurs.
    *   *Jitter* : Modifie aléatoirement le score de $\pm 10\%$ à chaque rafraîchissement pour éviter la monotonie du fil d'actualité.

### 4.5 Reels (Vidéos Verticales) & Moments (Stories)
Inspiré des réseaux sociaux modernes, Brainet implémente des formats d'engagement rapides :
*   **Reels** : Flux vertical infini de vidéos courtes, optimisé pour les appareils mobiles. Idéal pour partager des micro-cours, astuces professionnelles ou témoignages.
*   **Moments (Stories)** : Publications éphémères composées d'images ou vidéos courtes avec légendes, visibles par les abonnés pendant une durée limitée.

### 4.6 Messagerie Instantanée Multimédia
Une messagerie sécurisée en tête-à-tête (ou de groupe) :
*   **Messagerie Vocale Intégrée** : Permet d'enregistrer des vocaux directement depuis l'interface (appui long sur 🎤, relâchement pour téléverser). Les fichiers audio sont compressés sur le serveur pour économiser la bande passante.
*   **Partage Géographique** : Module permettant d'envoyer sa localisation géographique en direct sous forme de coordonnées GPS interactives.
*   **Fonctionnalités Clés** : Blocage de contacts, suppression de messages individuels par leur auteur, suppression unilatérale de l'historique d'une conversation (masquage thread).

### 4.7 Diffusion en Direct (Live Streaming) — _retiré_
> La fonctionnalité de diffusion en direct (LiveKit) et les « spaces » audio ont été **retirés du produit**. Cette section est conservée pour l'historique.

### 4.8 Couches d'Intelligence Artificielle (Mistral Cloud & Ollama Local)
Brainet tire parti de l'IA à deux niveaux distincts :

#### A. L'Assistant Pédagogique (Mistral Cloud)
Un tuteur virtuel disponible en continu au sein du tchat de formation :
*   **Modèle** : `mistral-large-latest`.
*   **Contextualisation** : L'IA reçoit automatiquement les détails du cours en cours de lecture par l'étudiant (Titre, Module, et Contenu textuel de la leçon active) ainsi que l'historique récent de la discussion.
*   **Formatage Premium** : Les réponses du tuteur sont structurées en Markdown avec des titres clairs, des paragraphes aérés, des émojis didactiques et des **tableaux comparatifs** pour simplifier la compréhension de concepts complexes.

#### B. Les Outils Sociaux Autonomes (Ollama Local)
Afin de préserver la vie privée et de réduire les coûts d'infrastructure, un modèle de langage local (ex: `qwen3:8b` ou équivalent) traite les tâches courantes du réseau social via `/api/ai/ollama` :
*   **Suggestions d'Écriture** : Complète ou propose des idées de contenus basés sur les premiers mots écrits par l'utilisateur.
*   **Ajusteur de Ton** : Reformule un texte selon le style désiré (*professionnel, détendu, académique, inspirant*).
*   **Générateur de Hashtags** : Extrait automatiquement les mots-clés d'une publication pour y associer des hashtags pertinents.
*   **Modération Automatique** : Analyse la toxicité, le spam ou le contenu inapproprié, attribue un score de risque et liste les raisons d'un signalement potentiel.
*   **Synthèse de Flux (Feed Summary)** : Génère un briefing matinal condensé personnalisé résumant les 15 publications les plus importantes du réseau de l'utilisateur.
*   **Why Follow (Pourquoi Suivre)** : Analyse le profil d'un autre membre (matières étudiées, centres d'intérêt) par rapport au profil de l'utilisateur connecté pour lui expliquer en quoi ce contact lui serait bénéfique.
*   **Sentiment Analyse** : Analyse la tonalité d'un contenu (positif, négatif, neutre) avec un score quantitatif.
*   **AI Feed Ranking** : Réorganise dynamiquement le fil d'actualité d'un étudiant en fonction de ses préférences d'apprentissage historiques et de ses sujets d'intérêt professionnels.

### 4.9 DRM, Sécurisation des Médias & Compression
Afin de protéger le contenu pédagogique payant et de réduire les coûts de stockage :
*   **Filigrane Vidéo Dynamique (DRM Watermark)** : 
    *   Toutes les vidéos téléversées par les formateurs passent par un microservice backend qui utilise FFmpeg pour superposer un logo officiel "Brainet" semi-transparent dans le coin de l'image.
    *   Cela décourage l'enregistrement sauvage de l'écran et la fuite de contenus exclusifs.
*   **Pipeline de Compression de Médias** :
    *   *Images* : Traitées par le **media-service (Rust, crate `image`)**, redimensionnées selon leur usage (Avatar, Couverture, Post) et sauvegardées en JPEG (qualité 75 à 85%).
    *   *Vidéos* : Ré-encodées en H.264 / AAC au format MP4 compressé avec une résolution maximale de 720p et un bitrate maîtrisé.
    *   *Audios* : Compressés au format MP3 mono 22kHz à 64kbps pour assurer une écoute claire et ultra-légère des notes vocales.
    *   *Documents PDF* : Réduits en taille via un traitement Ghostscript (`gs` avec profil `/ebook`).

### 4.10 Portail Administrateur / Créateur (Vite/React 19)
Cette interface à part entière (`/frontend-creator`) s'adresse aux gestionnaires de la plateforme :
*   **Analytics Utilisateurs** : Indicateurs d'inscriptions, volume d'utilisateurs actifs journaliers (DAU), mensuels (MAU) et courbes de rétention.
*   **Analytics Social** : Suivi de l'activité globale (volume de posts, likes, partages et commentaires créés sur le réseau).
*   **Analytics Formations** : Suivi de l'avancement des cours, taux d'abandon et résultats aux examens.
*   **Suivi des Revenus** : Modèle de facturation multi-tenant pour les organisations avec graphiques de chiffre d'affaires, abonnements en cours et statuts de facturation.
*   **Modération Centralisée** : Interface permettant d'approuver, rejeter ou supprimer les publications ou commentaires signalés par les utilisateurs ou l'IA Ollama.
*   **Gestion des Organisations** : Validation et validation d'accès pour les nouvelles entreprises désireuses de créer leur espace fermé sur Brainet.
*   **Annonces Globales** : Planification et diffusion de bandeaux d'information et d'annonces urgentes visibles par tous les utilisateurs de la plateforme.

### 4.11 Applications Mobiles & Application Desktop
Brainet offre une expérience native multiplateforme :
*   **Client Desktop (Electron)** : Enveloppe le portail web dans une application de bureau fluide avec raccourcis clavier, gestion automatique des icônes de la barre des tâches et détection automatique de la perte de réseau (affichage d'une page de déconnexion stylisée).
*   **Client Mobile Capacitor** : Compile l'application React en exploitant les fonctionnalités des smartphones : notifications push natives, retours haptiques tactiles, gestion optimisée du clavier virtuel et des barres d'état système.
*   **Client Mobile Flutter WebView** : Alternative légère et performante qui charge la web app de manière transparente avec gestion intelligente du cache, blocage des ouvertures d'URL externes non sécurisées et demandeurs de permissions (caméra, micro pour les Lives et vocaux).

### 4.12 Compteur Public de Suivi des Inscriptions
Ce compteur événementiel (affichage public / présentations) est désormais **intégré au portail creator** (route publique `/live`, ex-app `/following`) :
*   Alimenté par le **hub SSE de la passerelle Go** (`/api/public/signups-stream`), qui interroge le core-api et diffuse à tous les clients.
*   Compteur temps réel avec animations d'incrémentation fluides (interpolations cubiques en 720 ms).
*   Passage en plein écran via double-tap, masquage des détails de marque par appui long de 2 secondes.

---

## 5. Spécifications Non Fonctionnelles & SEO

*   **Premium Design & Thèmes** : 
    *   Identité visuelle soignée utilisant des variables CSS unifiées.
    *   Prise en charge native du mode sombre (`.dark-theme`) s'adaptant automatiquement aux préférences du système d'exploitation de l'utilisateur.
    *   Transition fluide entre les vues et micro-animations (confettis lors d'une réussite d'évaluation, vibrations haptiques sur mobile).
*   **SEO & OpenGraph Dynamique** :
    *   Brainet intègre des mécanismes pour que les publications partagées publiquement s'affichent avec des aperçus riches sur les réseaux externes (LinkedIn, X, Facebook, etc.).
    *   Le backend intègre un générateur d'images de prévisualisation à la volée (`ogImageRoutes.js` / `ogImageGenerator.js`) qui crée dynamiquement une carte image SVG/Canvas reprenant le titre de la publication et le logo de Brainet.
    *   Des sitemaps XML sont générés de manière dynamique (`sitemapRoutes.js`) pour indexer le contenu public de la plateforme sur les moteurs de recherche.
    *   Utilisation de `react-helmet-async` pour le rendu côté client des balises Meta Titre et Description.
*   **Sécurité RLS (Row Level Security)** :
    *   La base de données Supabase applique des règles RLS strictes garantissant qu'un membre d'une organisation A ne peut en aucun cas lire les cours, discussions, groupes ou profils liés à une organisation B.
