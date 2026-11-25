# Export complet du Figma mobile Brainet (`m8sHJqCQtsIvw8mIlP8lwG`)

Généré le 25/11/2026 par le plugin `mobile/tool/figma-export` (branche `Daven-mobile`).
Une page = un dossier :

- `index.json` : liste des écrans (id Figma, nom, section, taille).
- `ref/<id>.png` : capture du cadre **normalisée 390 × 844** (repère extérieur retiré) — c'est la référence des comparaisons.
- `noeuds/<id>.txt` : arbre lisible du cadre (type, nom, x,y relatifs au cadre, taille, couleurs, bord, rayon, auto-layout, texte + police/taille/interligne/espacement). **À lire avant de coder un écran.**
- `json/<id>.json.gz` : JSON complet (format REST Figma) — pour les détails absents du .txt (runs de texte `characterStyleOverrides`, `arcData`, effets…).
- `01-design-system/composants/<id>.svg` : géométrie des composants (logo, G Google, barre système…), sauf ceux > 1 Mo.

Ids : `12:6513` dans Figma → `12-6513` dans les noms de fichiers.
