# Specs Figma — Brainet Admin (extraites le 2026-11-20)

Fichier qUE606Pz6GmpT4tIqMncUD. Format de référence 1366×1024. Police Inter (Regular 400 / Medium 500).

## Tokens
- fond #000 ; texte principal #fff ; secondaire rgba(255,255,255,.66) ; discret .42 ; désactivé .28
- contour normal .18 ; contour survol .36 ; contour fonctionnel .12 ; interaction survol .06 ; contrôle défaut .05 (#ffffff0e)
- erreur #ff9b9b ; succès / évolution positive #a8dfc0
- rayon contrôle 12 ; rayon menu 16 ; rayon espace 10 ; case 5
- Icônes : Lucide, trait 1.5 absolu (20 px et 32 px), blanc

## Accès (A001–A012) — colonne 440 px, x=572 (centre de l'écran + 109 px), centrée verticalement (+16 px)
- En-tête : symbole 36×36 à (48,40) ; texte à (96,38) « Brainet Admin » 16 Medium blanc / « Administration · Accès sécurisé » 12 Regular .66, interligne 150 %
- Pile verticale gap 24 : [icône 32 optionnelle] titre 32 Medium 120 % ; texte 16 Regular .66 150 % ; [message 14 Regular, couleur selon état] ; formulaire gap 20 ; case ; actions gap 4
- Champ : label 14 Regular .66 ; gap 8 ; zone 56 h, contour 1px .18, rayon 12, padding 0 16 ; valeur 16 Regular (placeholder .42 ; saisie blanc) ; focus contour 2px blanc ; erreur contour #ff9b9b (2px si actif) + texte 13 Regular #ff9b9b sous la zone (gap 8)
- Mot de passe : zone padding 0 4 0 16, bouton circulaire 48 fond .06 rayon 100, icône eye 20 .66 ; « Verr Maj est activé. » 13 Regular .66 sous la zone
- Case : 22×22 rayon 5, contour .36, fond noir ; cochée fond blanc + check 16 noir ; libellé 14 Regular .66 ; hauteur ligne 48, gap 12
- Bouton principal : 56 h, rayon 12, fond blanc, texte 15 Medium noir ; désactivé fond .28 ; chargement : loader-circle 20 noir + libellé
- Bouton secondaire : 56 h, rayon 12, fond noir, contour 1px .18, texte 15 Medium blanc (désactivé texte .28)
- Lien : 48 h, 15 Medium blanc, aligné à gauche (désactivé .28)
- Code : 6 cases 63.33×56 espacées de 12 (440 total), chiffre 24 Regular centré, contour 1px .18 (2px blanc quand actif/vide) rayon 12 ; « – » quand vide ; compte à rebours 13 Regular .66
- Espace : ligne 440×80 rayon 10 ; icône 20 à x+12 ; titre 15 Medium + sous-titre 13 Regular .66 à x+46 ; flèche/check 20 à x+408 ; sélectionné fond .10 ; survol .06
- Chargement de page : loader 20 + « Veuillez patienter… » 14 Regular .66 (gap 12)

## Navigation (A013/A014/A016)
- Rail gauche : boutons squircle 84×84 (x=30, y=374, pas 96 ; premier à y=278 en 90×84 x=27 sélectionné), fond .03 (sélectionné .06), rayon 28.5, icône 36 (.66, sélectionné 1)
- Barre du bas : 5 boutons 64×64 à y=942, x=24 + 76·i ; intérieur 59.43 fond .05 contour 1.14 .12 rayon 21.7 ; icône 27.43 .66
- Agrandir : 56×56 à (1286|1288, 946) ; intérieur 52 fond .05 contour .12 rayon 19 ; icône 24 trait 1.75 .66
- Squircle 56 : intérieur 52 (défaut .05/.12, r19) ; survol 56 fond .10 ; sélectionné 56 fond .14 ; focus contour 2px .72 ; appuyé 50 ; désactivé opacité .28 ; icône 24 .66 → 1 sélectionné
- Menu profil (A016) : 320×300 à (252,626), fond noir, contour .12, rayon 16, padding 12, gap 12 ; avatar initiales 40 « NN » 16 Medium .66 ; nom 15 Medium ; rôle 14 Medium .66 ; 4 actions 296×48 rayon 12 padding 12, 15 Medium blanc : Voir mon profil / Paramètres / Sécurité et sessions / Se déconnecter
- Menu « … » (A014D, navigation réduite) : 260×160 à (176,768), contour .12 rayon 16 ; items icône 22 (.66) + 15 Medium : Journal d’audit / Paramètres / Déconnexion

## Accueil (A024–A035)
- Coins : x=172 (gauche) / x=856 largeur 370 aligné droite ; libellé 14 Regular .66 (y=78) ; valeur 32 Regular (y=103) ; détail 14 Regular .66 (y=150). Bas : y=790/815/862 ; « Ce mois » valeur 28 Regular ; « +8,4 % sur les 30 jours précédents » #a8dfc0
- Symbole 500×500 à (449,262) ; « Actualisé à 18:42:06 » 12 Regular .42 centré (519,916, 360)
- Détail indicateur (A026…) : coins atténués (libellés .42, valeurs .66, détail .42, positif .42) ; titre 16 Regular .66 centré y=261 ; valeur 96 Regular centrée y=294 ; sous-titre 14 (#a8dfc0 ou .66) y=414 ; graphique 598×176 à (411,534) axes .19, courbe blanche 1.7 opacité .78, libellé 11 Regular .42 en (411,512), repères 11 Regular .42 à y=723
- A028/A029 : sélecteur Jour/Mois 13 (actif Medium blanc, inactif Regular .42) à y=269 ; titre y=236 ; valeur y=299 ; « Aujourd’hui »/« Ce mois » 14 .66 y=419 ; évolution y=450
- Navigation contextuelle : 5 squircles 56 à x=1286, y=348 + 68·i : Membres, Présence, Créations de comptes, Publications, Santé de la plateforme
- A030 Publications : titre « Publications créées », valeur 9 706, « Aujourd’hui » 14 .66 (662,414), « 286 430 durant le mois » 14 .66 centré y=445 ; repères 00h 06h 12h 18h 24h ; libellé « Publications »
- A027 Présence : repères « Dernières minutes » / « Maintenant » ; sous-titre « Présence détectée durant les dernières minutes » .66
- A031 Santé : « Santé de la plateforme » 16 .66 (614,287) ; « Disponibilité globale » 14 .66 (633,336) ; « 99,98 % » 96 Regular (524,365) ; 3 colonnes 349 px à x=176/525/873 : libellé 14 .66 centré y=537, valeur 32 Regular y=566 (Requêtes traitées 48,2 M ; Temps de réponse moyen 184 ms ; Erreurs récentes 0,12 %)
- A032 Agrandi : sans navigation ; titre y=184 ; valeur 128 Regular y=217 ; sous-titre y=372 ; graphique 1164×350 à (112,503), repères y=866 ; « Actualisé » y=952
- A033 Indisponible : cloud-off 32 (683,371) ; « Donnée momentanément indisponible » 24 Regular centré y=427 ; texte 15 Regular .66 y=468 ; « Dernière actualisation à … » 12 .42 y=510 ; lien « Réessayer » 15 Medium y=566
- A034 Chargement : valeurs « — — » opacité .35, détails « — » .42
- A035 Erreur : circle-alert 32 (683,391) ; « Impossible de charger l’accueil » 24 y=447 ; « Les données administratives n’ont pas pu être récupérées. » 15 .66 y=488 ; « Réessayer » 15 Medium (546,547) + bouton « Actualiser la session » 208×56 r12 fond noir, texte 15 Medium .66

## Flux (A036–A051) — structure compacte
- Rail gauche compact : icônes 24 à x=60, y=308/404/500/596 (sélectionné opacité 1, autres .66)
- Barre du bas compacte : 5 squircles 56 à y=946, x=24+68·i
- En-tête : « Flux en direct » 16 Regular (214,55) ; « Actualisé à 18:42:06 » 12 .42 (1079,57) ; boutons 56 fond .03 rayon 18 : Pause (1206,36) et Filtres (1274,36)
- Carte active : avatar initiale 14 .66 (275,171) ; nom 14 Regular blanc (310,160) ; @pseudo 13 .66 ; « Photo · 18:42 » 12 .42 (310,183) ; média 708×472 à (262,216) ; légende 15 .66 à y=706
- Aperçus latéraux : gauche (180,260) 510×308 (coupé), droite (988,260) 191×308 rayon 10 ; nom 12 .66 sous l'aperçu (y=580)
- Navigation : précédent (180,842) / suivant (996,842) 56 ; « Ouvrir » 81×56 fond .03 rayon 18, 14 Regular (576,844) ; « 1 / 5 » 12 .42 (600,904)
- Événements (x=1084, largeur 250) : avatar ou icône 36 ; texte 14 Regular blanc (1132) ; type 12 .42 ; heure 12 .42 alignée à droite (≈1334) ; pas ≈78 px
- Vidéo/Reel : barre 2 px .25 + écoulé blanc ; boutons Lire / Volume / Plein écran 56 fond .03 r18 ; « 0:12 / 0:48 » 12 .66 ; Reel média 278×494 r10 centré
- Mémo : texte 31 Regular blanc + 15 .66 ; Combiné : couverture 708×180, titre 24, « 3 parties · Post → Mémo → Post » 13 .66, vignettes 191×99, « Ouvrir le Combiné » 168×56 fond .03 r18
- A042 liste d'événements étendue : colonne x=1024 (texte 1072, largeur 262), pas 70, 6 événements dont « Sena a publié un Mémo. » ; média 648×432 ; suivant à x=936
- A043 pause : en tête de liste « Défilement en pause » 13 .66 (1084,184) + heure 12 .42 ; bouton Pause devient Reprendre ; liste décalée à y=259
- A044 : bouton « 8 nouvelles activités » 175×56 fond .03 r18, 14 Regular blanc (1084,241)
- A045 filtres : pastilles à y=120 (fond .10 r18 pour la sélection, 84×56) ; libellés 14 Regular .66 (sélection blanc) : Tous, Publications, Reels, Moments, Mémos, Combinés, Communautés, Signalements (x = 206, 286, 413, 495, 597, 685, 790, 924) ; contenu décalé de +80 px
- A046 contenu ouvert : bouton retour 56 (180,94) ; méta « Photo · 5 octobre 2026 · 18:42 » ; bouton « Ouvrir le profil » 160×56 fond .03 r18 (262,742)
- A047 auteur : initiale 32 .66 ; nom 32 Regular (262,304) ; @pseudo 15 .66 ; bio 15 .66 ; 3 chiffres 24 Regular + libellés 13 .66 (Publications / Abonnés / Abonnements) à x=262/583/884 ; « Ouvrir le profil »
- A048 agrandi : sans rail ; pause/filtres à (40,36)/(108,36) ; média 831×554 à (127,216) ; Réduire (1286,946)
- A049 : image-off 32 (600,377) ; « Contenu indisponible » 24 centré (262,433,708) ; texte 15 .66 ; bouton « Passer au contenu suivant » 228×56 fond .03 r18
- A050 : « Aucune activité récente » 14 .66 dans la colonne ; radio 32 ; « Aucun contenu à afficher » 24 ; « Aucun contenu public ne correspond à la sélection actuelle. » ; bouton « Afficher tous les contenus » 235×56
- A051 : squelette d'événements « — — » 14 .42 pas 53 ; loader 40 au centre (596,507) ; silhouettes 64×240 fond .02

## Analyses (A052–A072)
- Rail gauche : cellules 84 (x=30, y=278+96·i), squircle intérieur 52 (x=46) fond .05 contour .12 r19 ; sélectionné 56 (x=44) fond .14
- Barre du bas : 5 squircles 56 à y=946, x=24+68·i
- Rail droit : 15 squircles 56 à x=1286, y=32+64·i (sélectionné 62×56 à x=1280) : Vue globale, Croissance, Utilisateurs, Engagement, Rétention, Publications, Reels et Moments, Combinés, Messagerie, Groupes privés, Communautés, Badge payant, Parrainage, Signalements, Performance technique
- A052 : « Analyses » 32 Regular (643,466) ; « Sélectionnez une analyse » 15 Regular (621,525) ; aucun rail droit sélectionné
- A053 en-tête : titre 16 Regular blanc (172,59) ; actions « Comparer » / « Exporter » 13 Regular avec icône 20 (.66) à (1048,58) et (1167,58)
- Périodes 13 Regular (actif Medium) à y=120 : 24 h (172), 7 jours (240), 30 jours (308), 3 mois (379), 1 an (447)
- 4 chiffres : libellé 14 Regular blanc y=190, valeur 28 Regular y=215 ; x=172/448/723/999 (largeur 252) : Membres 248 760 · Présents 18 492 · Nouveaux comptes / jour 1 284 · Moyenne sur 30 jours 1 106
- Graphique : zone 978×398 à (220,360) axes blancs 1 px ; axe gauche 200 k/230 k/260 k (12 Regular, aligné droite x=172 w38, y=751/552/353) ; axe droit 0/10 k/20 k (x=1206) ; titres « Membres » (220,330) / « Présents / comptes par jour » (1040,330 w160 droite)
- Séries : Total des membres courbe blanche 1.7 ; Présents courbe #8cb9ea pointillée 2,6 ; Nouveaux comptes / jour barres #b6a1db opacité .7 (bas) ; Moyenne 30 j aire #d8bd85 5 % contour 24 % ; repère vertical blanc 1 px au jour survolé (x=1198)
- Repères X : J1 (220) J8 (460) J15 (699) J22 (939) J30 (1178) à y=781, 12 Regular
- Infobulle 228×144 fond noir à (236,366) : « J30 » 13 Medium ; lignes 12 Regular : marqueur (cercle blanc / losange #8cb9ea / carré #b6a1db / croix #d8bd85) + libellé + valeur alignée à droite ; pas 25
- Légende y=843 : encodage 28×14 + libellé 12 Regular blanc, x = 220 / 389 / 501 / 701
- « Actualisé à 18:42:06 » 12 Regular blanc centré (172,926, w1078)
