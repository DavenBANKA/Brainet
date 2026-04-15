# Système de Suggestions de Following

## Vue d'ensemble

L'onglet "Following" remplace l'ancien onglet "Tendances" et affiche des suggestions de comptes à suivre basées sur un algorithme intelligent.

## Fonctionnalités actuelles

### Interface utilisateur
- **Design professionnel**: Cartes de profil avec avatar, nom, username, bio
- **Badge système**: Affichage des badges utilisateur (vérifié, premium, etc.)
- **Actions rapides**: Bouton "Suivre" / "Suivi(e)" avec feedback instantané
- **Navigation**: Clic sur avatar ou nom pour voir le profil complet
- **Responsive**: Adapté mobile et desktop

### Logique de suggestions
Pour le moment, le système affiche:
- Les 20 premiers utilisateurs de la plateforme
- Exclusion de l'utilisateur actuel
- Exclusion des comptes déjà suivis
- Tri aléatoire (ordre de la base de données)

## Algorithme futur (à implémenter)

### Critères de recommandation

1. **Similarité d'intérêts**
   - Analyse des hashtags utilisés
   - Communautés communes
   - Sujets de posts similaires

2. **Engagement mutuel**
   - Interactions passées (likes, commentaires)
   - Amis en commun (followers communs)
   - Activité dans les mêmes communautés

3. **Popularité et pertinence**
   - Score d'engagement du compte
   - Fréquence de publication
   - Qualité du contenu (likes/vues ratio)

4. **Diversité**
   - Mélange de comptes populaires et émergents
   - Différents domaines d'expertise
   - Équilibre géographique

### Score de recommandation

```javascript
score = (
    similarityScore * 0.4 +      // 40% - Intérêts communs
    engagementScore * 0.3 +      // 30% - Interactions
    popularityScore * 0.2 +      // 20% - Popularité
    diversityScore * 0.1         // 10% - Diversité
)
```

## Implémentation technique

### Backend (à créer)

Créer un endpoint `/social/suggestions/:userId` qui:
1. Analyse le profil de l'utilisateur
2. Calcule les scores de similarité
3. Applique les filtres (déjà suivis, bloqués)
4. Retourne les 20 meilleures suggestions

### Base de données

Tables nécessaires:
- `user_interests` - Hashtags et sujets d'intérêt
- `user_interactions` - Historique des interactions
- `suggestion_cache` - Cache des suggestions calculées

### Optimisation

- **Cache**: Recalculer les suggestions toutes les 24h
- **Batch processing**: Calculer les suggestions en arrière-plan
- **Indexation**: Index sur les colonnes de filtrage

## Migration progressive

1. **Phase 1** (actuelle): Suggestions basiques
2. **Phase 2**: Ajout de la similarité d'intérêts
3. **Phase 3**: Intégration de l'engagement mutuel
4. **Phase 4**: Algorithme complet avec ML

## Métriques à suivre

- Taux de clic sur les suggestions
- Taux de follow après suggestion
- Engagement avec les comptes suggérés
- Temps passé sur l'onglet Following

## Notes

- Le système est conçu pour évoluer avec la croissance de la plateforme
- L'algorithme s'améliorera avec plus de données utilisateur
- Les suggestions sont personnalisées par utilisateur
