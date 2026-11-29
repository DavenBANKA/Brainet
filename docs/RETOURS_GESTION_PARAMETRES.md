# Retours Gestion / Permissions et Paramètres

Référence visuelle : [Brainet Administration design](https://www.figma.com/design/qUE606Pz6GmpT4tIqMncUD/Brainet-Administration-design?node-id=2-2). Le fichier est verrouillé en lecture. La couverture confirme le thème déjà en place : fond sombre, texte blanc, interface tablette en français. Les couleurs du design system ne sont pas remplacées.

Le retour de revue porte d’abord sur les icônes et leur espacement, puis sur les dix points de la page Gestion / Permissions et de la page Paramètres.

## Gestion et accès

- Les rangées n’ont plus de cadre lumineux ni de survol qui les soulève.
- Le rôle sous le nom n’a plus de pastille. Le statut « Actif » est un texte, sans cadre. Les autres statuts restent un texte atténué, sans pastille verte.
- Chaque onglet de gestion a une icône propre : membres, groupes privés, communautés, abonnements, paiements, parrainage, assistance. L’espace entre les icônes de la barre et entre ces onglets est augmenté.
- Créer ou modifier un accès ouvre une sous-page, avec un retour. Les boutons reprennent le couple bouton principal / bouton texte de la modération.
- Le détail d’une ressource de gestion s’ouvre de la même façon, au lieu d’une fenêtre centrale.

## Paramètres

- Le réglage « Réduire les animations » est en tête de page. La case blanche a été retirée : l’état se lit en texte et s’applique tout de suite (`data-motion="reduced"`).
- La langue se choisit entre français et anglais. Le choix traduit la navigation, la gestion, les accès, les paramètres et le profil.
- La densité confortable ou compacte s’applique aux rangées de gestion.
- L’enregistrement envoie toujours `language`, `reducedMotion` et `dataDensity` à `PATCH /api/admin/settings/preferences`.
- `admin@brainet.com` et le code `super_admin` ne sont plus affichés comme identité de démonstration. Un rôle réel reste affiché par son libellé.

## À ne pas refaire

Le thème, la palette, les arrière-plans et les composants existants (barre, boutons, listes) restent ceux du design. Les autres pages ne sont pas reconstruites.
