# Masques (07B)

`masques.json` : zones exclues de la mesure d'écart (x, y, largeur, hauteur dans le cadre 390 × 844),
généré depuis `json/*.json.gz`.

- `_exclus` (50 cadres) : cadres « Clair » dessinés en sombre dans le Figma (fond #000, textes blancs) :
  vues 01 de 74 à 81, vues 02 à 05 de 75, toute la section 78, toute la section 82. L'app les rend en clair ;
  ils restent mesurés et affichés mais ne comptent pas dans le score.
- Zones par cadre (17 cadres « Clair », sections 79, 80, 84, 86) : instances « Carte partie », « Poignée
  réorganisation », « Couverture », « Aperçu Mémo » restées avec le fond sombre #000 (composant non thémé).
  L'app les rend avec les couleurs du thème clair ; zones non mesurées.
