# Masques (08A)

`masques.json` : zones exclues de la mesure d'écart, par cadre (x, y, largeur, hauteur dans le cadre 390 × 844).

Tuiles de la grille de contenus (« Tuile de publication ») : dans le Figma, la tuile est une instance de
publication complète écrasée à 127 × 128 (photo de 64 en haut, puis des bouts de « Voir les 12 commentaires »
coupés). Défaut du Figma : l'app affiche une vraie tuile (photo pleine) et la zone n'est pas mesurée.
Généré automatiquement depuis `json/*.json.gz` (nœuds FRAME « Tuile de publication » contenant l'instance).

Bouton de suivi de 89.4 « Suivi » (268-59538, 268-59643) et 89.5 « Demande en attente » (268-59748, 268-59818), ainsi que 89.7 « Suivi mutuel » (268-60100, 268-60206) :
le cadre garde « Suivre » / « Demander ». Le design system (Brainet/Recherche/Résultat personne, 112:10423 et
112:10431) définit « Abonné » / « Demandé » en bouton surface ; l'app suit le design system, la zone du bouton
n'est pas mesurée.

Recherche dans les listes d'abonnés / abonnements (91.2, 92.2) : le libellé du champ est remplacé par le texte
saisi (« Ama ») dans le Figma ; l'app garde « Rechercher parmi les … ». Zone du libellé non mesurée.
