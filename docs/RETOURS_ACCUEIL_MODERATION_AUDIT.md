# Retours Accueil, Modération et Audit

Périmètre de Mike, repris sur la branche `console-control`. Le thème, la palette et les pages Gestion / Permissions et Paramètres ne sont pas modifiés.

## Accueil

- Les boutons d’indicateur n’ont plus de cadre. L’indicateur choisi reste un fond blanc, sans lueur.
- Chaque bouton a une icône qui correspond à son sens : membres, nouveaux comptes, présence, publications du jour, moyenne sur 30 jours, nouveaux comptes du mois, publications du mois, santé de la plateforme.
- Le détail s’affiche au centre, à la place du logo, sans carte autour.
- Sur un écran assez large, la page ne défile plus quand les indicateurs tiennent déjà. En dessous de 720 px, le défilement reste pour que les chiffres empilés ne soient pas coupés.

## Modération

- Les pastilles de catégorie n’ont plus de bordure lumineuse. La catégorie choisie est blanche, texte noir.
- Chaque catégorie a sa propre icône. La ligne sous les boutons indique le nom et le nombre de dossiers affichés.
- Un changement de catégorie recharge la liste demandée (`type`) et ne garde que les dossiers de cette catégorie.
- La catégorie Combinés a un dossier de démonstration lorsque le backend est absent.
- Les titres et les motifs sont un peu plus petits. La décision, les notes et la journalisation restent les mêmes.

## Audit

- Les lignes ne sont plus des cartes. L’action, la cible, l’identifiant, l’heure et le motif éventuel restent lisibles, directement dans la page.
- La requête `GET /admin/audit` est inchangée.

## Commun

- L’en-tête affiche « Consol Control ».
- Le trait sous l’en-tête et le trait à droite de la barre sont retirés.
- Le logo blanc est atténué pour ne plus dominer le fond noir.
- Le favicon est une version noire du même signe, en 512 px, dans `public/brand/brainet-mark-black.png`.
- Déconnexion ouvre une confirmation. Annuler laisse la session ouverte. Se déconnecter efface le jeton et renvoie à la connexion.
