// Captures 390 × 844 de la page Figma « 08B — Paramètres », sombre et clair.
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/parametres/aide.dart';
import 'package:brainet_app/features/parametres/apparence.dart';
import 'package:brainet_app/features/parametres/assistance.dart';
import 'package:brainet_app/features/parametres/compte.dart';
import 'package:brainet_app/features/parametres/badge.dart';
import 'package:brainet_app/features/parametres/comptes_bloques.dart';
import 'package:brainet_app/features/parametres/confidentialite.dart';
import 'package:brainet_app/features/parametres/deconnexion.dart';
import 'package:brainet_app/features/parametres/documents.dart';
import 'package:brainet_app/features/parametres/favori_detail.dart';
import 'package:brainet_app/features/parametres/favoris.dart';
import 'package:brainet_app/features/parametres/favoris_video.dart';
import 'package:brainet_app/features/parametres/gestion_badge.dart';
import 'package:brainet_app/features/parametres/langue.dart';
import 'package:brainet_app/features/parametres/notifications.dart';
import 'package:brainet_app/features/parametres/offre.dart';
import 'package:brainet_app/features/parametres/paiement.dart';
import 'package:brainet_app/features/parametres/parametres_screen.dart';
import 'package:brainet_app/features/parametres/feedback.dart';
import 'package:brainet_app/features/parametres/filleuls.dart';
import 'package:brainet_app/features/parametres/parrainage.dart';
import 'package:brainet_app/features/parametres/remises.dart';
import 'package:brainet_app/features/parametres/suppression_compte.dart';
import 'package:brainet_app/features/parametres/suppression_finale.dart';
import 'package:brainet_app/features/parametres/resultat_paiement.dart';
import 'package:brainet_app/features/parametres/utiliser_remise.dart';
import 'package:brainet_app/features/parametres/securite.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fil_figma_test.dart' show cadreFil, JetonsTest;

ImageProvider _f(String nom, bool clair) => MemoryImage(File('test/figma/fixtures/08B/${nom}_${clair ? 'clair' : 'sombre'}.png').readAsBytesSync());

const _badge = <ResultatParametre>[
  ('Badge Brainet', 'Voir les offres et gérer votre abonnement'),
  ('Remises de parrainage', 'Une remise disponible'),
  ('Badge et paiement', 'Centre d’aide'),
];

final Map<(String, String), Widget Function(bool clair)> ecrans = {
  // 97 — Paramètres.
  ('253-46867', '253-71658'): (c) => const ParametresScreen(page: 1),
  ('253-46954', '253-71743'): (c) => const ParametresScreen(page: 2),
  ('253-47036', '253-71827'): (c) => const ParametresScreen(page: 3),
  ('253-47830', '253-71871'): (c) => const ParametresScreen(etat: EtatParametresListe.chargement),
  ('253-47913', '253-71907'): (c) => const ParametresScreen(etat: EtatParametresListe.erreur),
  ('253-47987', '253-71934'): (c) => const ParametresScreen(recherche: 'badge', resultats: _badge),
  ('253-48088', '253-71985'): (c) => const ParametresScreen(recherche: 'inexistant'),
  ('253-48169', '253-72019'): (c) => ParametresScreen(recherche: 'badge', resultats: _badge, detailResultats: false, clavier: Image(image: _f('clavier', c), width: 390, height: 240)),
  // 98 — Informations personnelles.
  ('250-46555', '253-72137'): (c) => const InfosPersonnellesScreen(),
  ('253-46489', '253-72200'): (c) => const InfosPersonnellesScreen(verifie: false),
  ('253-48336', '253-72263'): (c) => const InfosPersonnellesScreen(etat: EtatEmail.modification),
  ('253-48414', '253-72307'): (c) => const InfosPersonnellesScreen(etat: EtatEmail.reauthentification),
  ('253-48495', '253-72354'): (c) => const InfosPersonnellesScreen(etat: EtatEmail.lienEnvoye),
  ('253-48556', '253-72381'): (c) => const InfosPersonnellesScreen(etat: EtatEmail.succes),
  ('253-48623', '253-72413'): (c) => const InfosPersonnellesScreen(etat: EtatEmail.echec),
  ('253-48702', '253-72458'): (c) => const InfosPersonnellesScreen(etat: EtatEmail.adresseUtilisee),
  ('253-48781', '253-72503'): (c) => const InfosPersonnellesScreen(etat: EtatEmail.lienExpire),
  ('253-48860', '253-72548'): (c) => InfosPersonnellesScreen(etat: EtatEmail.modification, clavier: Image(image: _f('clavier98', c), width: 390, height: 240)),
  // 99 — Sécurité.
  ('250-46615', '253-72660'): (c) => SecuriteScreen(vue: VueSecurite.accueil),
  ('253-49005', '253-72729'): (c) => SecuriteScreen(vue: VueSecurite.sessions),
  ('253-49089', '253-72768'): (c) => SecuriteScreen(vue: VueSecurite.motDePasse),
  ('253-49186', '253-72822'): (c) => SecuriteScreen(vue: VueSecurite.motDePasse, saisie: true, clavier: Image(image: _f('clavier99', c), width: 390, height: 240)),
  ('253-49346', '253-72941'): (c) => SecuriteScreen(vue: VueSecurite.motDePasseSuite),
  ('253-49423', '253-72964'): (c) => SecuriteScreen(vue: VueSecurite.actuelIncorrect),
  ('253-49521', '253-73019'): (c) => SecuriteScreen(vue: VueSecurite.criteres),
  ('253-49619', '253-73074'): (c) => SecuriteScreen(vue: VueSecurite.confirmations),
  ('253-49717', '253-73129'): (c) => SecuriteScreen(vue: VueSecurite.echec),
  ('253-49815', '253-73184'): (c) => SecuriteScreen(vue: VueSecurite.enregistrement),
  ('253-49912', '253-73238'): (c) => SecuriteScreen(vue: VueSecurite.succes),
  ('253-49981', '253-73264'): (c) => SecuriteScreen(vue: VueSecurite.sessionExpiree),
  ('253-50051', '253-73291'): (c) => SecuriteScreen(vue: VueSecurite.deconnecterAppareil),
  ('253-50143', '253-73338'): (c) => SecuriteScreen(vue: VueSecurite.deconnecterTous),
  ('253-50235', '253-73385'): (c) => SecuriteScreen(vue: VueSecurite.appareils),
  // 100 — Notifications.
  ('253-46372', '253-73422'): (c) => const NotificationsScreen(vue: VueNotifications.proposition, fin: 9, page: '1 / 2'),
  ('253-46438', '253-73490'): (c) => const NotificationsScreen(vue: VueNotifications.proposition, debut: 9, page: '2 / 2'),
  ('253-50316', '253-73540'): (c) => const NotificationsScreen(fin: 8),
  ('253-50426', '253-73605'): (c) => const NotificationsScreen(debut: 8),
  ('253-50521', '253-73660'): (c) => const NotificationsScreen(toutes: false, actives: {'Sécurité'}, fin: 8),
  ('253-50631', '253-73725'): (c) => const NotificationsScreen(toutes: false, actives: {'Sécurité'}, debut: 8),
  ('253-50726', '253-73780'): (c) => const NotificationsScreen(vue: VueNotifications.pushRefusees),
  ('253-50816', '253-73827'): (c) => const NotificationsScreen(vue: VueNotifications.silence),
  ('253-50909', '253-73879'): (c) => const NotificationsScreen(vue: VueNotifications.silence, enregistrement: true),
  ('253-51004', '253-73933'): (c) => const NotificationsScreen(echec: true, fin: 7),
  ('253-51114', '253-73998'): (c) => const NotificationsScreen(debut: 7),
  ('253-51214', '253-74058'): (c) => const NotificationsScreen(vue: VueNotifications.detail),
  // 101 — Confidentialité.
  ('250-46802', '253-74108'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.principale),
  ('250-46857', '253-74174'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.principaleSuite),
  ('253-51304', '253-74242'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.detail),
  ('253-51449', '253-74326'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.detailSuite),
  ('253-51526', '253-74363'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.detail, prive: true),
  ('253-51671', '253-74447'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.detailSuite, prive: true),
  ('253-51748', '253-74484'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.selecteur),
  ('253-51840', '253-74534'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.modification),
  ('253-51916', '253-74571'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.enregistrement),
  ('253-51986', '253-74603'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.succes),
  ('253-52059', '253-74637'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.echec),
  ('253-52136', '253-74675'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.indisponible),
  ('253-52203', '253-74704'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.confirmationPrive),
  ('253-52279', '253-74742'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.motsMasques),
  ('253-70400', '253-74798'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.detailLecture2),
  ('253-70483', '253-74829'): (c) => const ConfidentialiteScreen(vue: VueConfidentialite.detailLecture2, prive: true),
  // 102 — Comptes bloqués.
  ('250-46922', '253-74861'): (c) => ComptesBloquesScreen(vue: VueBloques.liste, avatar: _f('bloque', c)),
  ('253-52376', '253-74930'): (c) => const ComptesBloquesScreen(vue: VueBloques.comptes),
  ('253-52444', '253-74980'): (c) => const ComptesBloquesScreen(vue: VueBloques.conversations),
  ('253-52503', '253-75015'): (c) => const ComptesBloquesScreen(vue: VueBloques.recherche),
  ('253-52564', '253-75056'): (c) => const ComptesBloquesScreen(vue: VueBloques.aucunCompte),
  ('253-52611', '253-75081'): (c) => const ComptesBloquesScreen(vue: VueBloques.aucuneConversation),
  ('253-52657', '253-75105'): (c) => const ComptesBloquesScreen(vue: VueBloques.chargement),
  ('253-52713', '253-75139'): (c) => const ComptesBloquesScreen(vue: VueBloques.erreur),
  ('253-52761', '253-75165'): (c) => const ComptesBloquesScreen(vue: VueBloques.confirmation),
  // 103 — Apparence.
  ('250-47004', '253-75215'): (c) => const ApparenceScreen(vue: VueApparence.principale),
  ('253-52828', '253-75281'): (c) => const ApparenceScreen(vue: VueApparence.detail),
  ('253-52902', '253-75328'): (c) => const ApparenceScreen(vue: VueApparence.detail, theme: ThemeChoisi.clair),
  ('253-52976', '253-75375'): (c) => const ApparenceScreen(vue: VueApparence.detail, theme: ThemeChoisi.systeme),
  ('253-53050', '253-75422'): (c) => const ApparenceScreen(vue: VueApparence.transition, theme: ThemeChoisi.clair),
  ('253-53112', '253-75457'): (c) => const ApparenceScreen(vue: VueApparence.echec),
  // 104 — Langue.
  ('250-47064', '253-75501'): (c) => const LangueScreen(),
  ('253-53184', '253-75537'): (c) => const LangueScreen(vue: VueLangue.detail),
  ('253-53226', '253-75575'): (c) => const LangueScreen(vue: VueLangue.recherche),
  ('253-53267', '253-75612'): (c) => const LangueScreen(vue: VueLangue.changement),
  ('253-53301', '253-75642'): (c) => const LangueScreen(vue: VueLangue.indisponible),
  ('253-53339', '253-75676'): (c) => const LangueScreen(vue: VueLangue.echec),
  ('253-53378', '253-75711'): (c) => LangueScreen(vue: VueLangue.recherche, clavier: Image(image: _f('clavier104', c), width: 390, height: 240)),
  // 105 — Favoris.
  ('250-47106', '253-75816'): (c) => FavorisScreen(tri: 'Plus récents', page: '1 / 3', favoris: [FavoriMedia(_f('fav_47106_0', c), 'Photo · La lumière de Porto', 'Claire Martin · @claire.photo · 3 octobre'), FavoriMedia(_f('fav_47106_1', c), 'Carrousel · Petits instants', 'Carrousel · Claire Martin · @claire.photo')]),
  ('250-47161', '253-75876'): (c) => FavorisScreen(entete: false, page: '2 / 3', favoris: [FavoriMedia(_f('fav_47161_0', c), 'Vidéo · Au bord du Douro', 'Vidéo · [DURÉE] · @claire.photo'), FavoriMedia(_f('fav_47161_1', c), 'Reel · Le Douro au petit matin', 'Reel · [DURÉE] · @leo.vagabond'), FavoriMedia(_f('fav_47161_2', c), 'Porto, au fil des ruelles', 'Combiné · 3 parties · Posts et Mémos · @claire.photo')]),
  ('250-47204', '253-75924'): (c) => const FavorisScreen(entete: false, page: '3 / 3', favoris: [FavoriMemo('À Porto, prendre le temps de se perdre.', 'Mémo · @claire.photo')]),
  ('253-53486', '253-75953'): (c) => FavorisScreen(detaillee: true, recherche: '', favoris: [FavoriMedia(_f('fav_53486_0', c), 'Photo · La lumière de Porto', 'Claire Martin · @claire.photo · [DATE_ENREGISTREMENT] · Favori actif · …'), FavoriMedia(_f('fav_53486_1', c), 'Carrousel · Petits instants · 1 / 3', '@claire.photo · Favori actif · …')]),
  ('253-53578', '253-75994'): (c) => FavorisScreen(detaillee: true, recherche: 'Porto', favoris: [FavoriMedia(_f('fav_53578_0', c), 'Photo · La lumière de Porto', 'Claire Martin · @claire.photo · [DATE_ENREGISTREMENT] · Favori actif · …'), FavoriMedia(_f('fav_53578_1', c), 'Combiné · Porto, au fil des ruelles · 3 parties', '@claire.photo · Posts et Mémos · Favori actif · …')]),
  ('253-53651', '253-76035'): (c) => FavorisScreen(detaillee: true, tri: 'Plus récents', favoris: [FavoriMedia(_f('fav_53651_0', c), 'Photo · La lumière de Porto', 'Claire Martin · @claire.photo · [DATE_ENREGISTREMENT] · Favori actif · …'), FavoriMedia(_f('fav_53651_1', c), 'Carrousel · Petits instants · 1 / 3', '@claire.photo · Favori actif · …')]),
  ('253-53746', '253-76078'): (c) => FavorisScreen(detaillee: true, tri: 'Plus anciens', favoris: [const FavoriMemoLigne('Mémo · Prendre le temps', '« Regarder les ruelles avant de repartir. »', '@ines.crea · Favori actif · …'), FavoriMedia(_f('fav_53746_0', c), 'Combiné · Porto, au fil des ruelles · 3 parties', '@claire.photo · Posts et Mémos · Favori actif · …'), FavoriMedia(_f('fav_53746_1', c), 'Reel · Le Douro au petit matin · [DURÉE]', '@leo.vagabond · Favori actif · …')]),
  ('253-53841', '253-76127'): (c) => const FavorisScreen(detaillee: true, chargement: true),
  ('253-53915', '253-76169'): (c) => const FavorisScreen(detaillee: true, pagination: true, favoris: [FavoriMemoLigne('Mémo · Prendre le temps', '« Regarder les ruelles avant de repartir. »', '@ines.crea · Favori actif · …')]),
  ('253-53988', '253-76209'): (c) => const FavorisScreen(detaillee: true, erreur: true),
  ('253-54052', '253-76241'): (c) => const FavorisScreen(detaillee: true, vide: true),
  ('253-54115', '253-76272'): (c) => FavorisScreen(detaillee: true, recherche: 'Porto', filtres: false, clavier: Image(image: _f('clavier105', c), width: 390, height: 240), favoris: [FavoriMedia(_f('fav_54115_0', c), 'Photo · La lumière de Porto', 'Claire Martin · @claire.photo · [DATE_ENREGISTREMENT] · Favori actif · …')]),
  ('253-70566', '253-76370'): (c) => FavorisScreen(detaillee: true, filtres: false, favoris: [FavoriMedia(_f('fav_70566_0', c), 'Publication vidéo · [DURÉE]', '@claire.photo · Favori actif · …'), FavoriMedia(_f('fav_70566_1', c), 'Reel · Le Douro au petit matin · [DURÉE]', '@leo.vagabond · Favori actif · …'), FavoriMedia(_f('fav_70566_2', c), 'Combiné · Porto, au fil des ruelles · 3 parties', '@claire.photo · Posts et Mémos · Favori actif · …')]),
  ('253-70618', '253-76405'): (c) => const FavorisScreen(detaillee: true, filtres: false, favoris: [FavoriMemoLigne('Mémo · Prendre le temps', '« Regarder les ruelles avant de repartir. »', '@ines.crea · Favori actif · …')]),
  ('253-70658', '253-76434'): (c) => FavorisScreen(detaillee: true, filtres: false, favoris: [FavoriMedia(_f('fav_70658_0', c), 'Publication vidéo · [DURÉE]', '@claire.photo · Favori actif · …'), FavoriMedia(_f('fav_70658_1', c), 'Reel · Le Douro au petit matin · [DURÉE]', '@leo.vagabond · Favori actif · …'), FavoriMedia(_f('fav_70658_2', c), 'Combiné · Porto, au fil des ruelles · 3 parties', '@claire.photo · Posts et Mémos · Favori actif · …')]),
  ('253-70712', '253-76469'): (c) => const FavorisScreen(detaillee: true, filtres: false, favoris: [FavoriMemoLigne('Mémo · Prendre le temps', '« Regarder les ruelles avant de repartir. »', '@ines.crea · Favori actif · …')]),
  ('253-70754', '253-76498'): (c) => FavorisScreen(detaillee: true, filtres: false, favoris: [FavoriMedia(_f('fav_70754_0', c), 'Publication vidéo · [DURÉE]', '@claire.photo · Favori actif · …'), FavoriMedia(_f('fav_70754_1', c), 'Carrousel · Petits instants · 1 / 3', '@claire.photo · Favori actif · …'), FavoriMedia(_f('fav_70754_2', c), 'Photo · La lumière de Porto', 'Claire Martin · @claire.photo · [DATE_ENREGISTREMENT] · Favori actif · …')]),
  // 106 — Favoris vidéo.
  ('250-47239', '253-76534'): (c) => FavorisVideoScreen(videos: [VideoFavorite(_f('vid_47239_0', c), 'Reel', '@leo.vagabond'), VideoFavorite(_f('vid_47239_1', c), 'Vidéo de publication', '@claire.photo'), VideoFavorite(_f('vid_47239_2', c), 'Vidéo de publication', '@claire.photo'), VideoFavorite(_f('vid_47239_3', c), 'Reel', '@leo.vagabond')]),
  ('253-54244', '253-76616'): (c) => FavorisVideoScreen(vue: VueFavorisVideo.grille, grille: [(_f('vid_54244_0', c), 'Reel · [DURÉE]\n@leo.vagabond'), (_f('vid_54244_1', c), 'Publication vidéo · [DURÉE]\n@claire.photo')]),
  ('253-54335', '253-76653'): (c) => FavorisVideoScreen(vue: VueFavorisVideo.liste, filtre: 'Reels · Sélectionné', liste: FavoriMedia(_f('vid_54335_0', c), 'Reel · Le Douro au petit matin · [DURÉE]', '@leo.vagabond · Favori actif')),
  ('253-54422', '253-76686'): (c) => FavorisVideoScreen(vue: VueFavorisVideo.liste, filtre: 'Publications vidéo · Sélectionné', liste: FavoriMedia(_f('vid_54422_0', c), 'Publication vidéo · Porto · [DURÉE]', '@claire.photo · Favori actif')),
  ('253-54509', '253-76719'): (c) => const FavorisVideoScreen(vue: VueFavorisVideo.indisponible),
  ('253-54595', '253-76751'): (c) => const FavorisVideoScreen(vue: VueFavorisVideo.aucunReel),
  ('253-54680', '253-76782'): (c) => const FavorisVideoScreen(vue: VueFavorisVideo.chargement),
  ('253-54769', '253-76818'): (c) => const FavorisVideoScreen(vue: VueFavorisVideo.erreur),
  // 108 — Parrainage.
  ('250-47442', '253-77398'): (c) => const ParrainageScreen(vue: VueParrainage.principale),
  ('250-47498', '253-77465'): (c) => const ParrainageScreen(vue: VueParrainage.principaleSuite),
  ('253-55400', '253-77505'): (c) => const ParrainageScreen(vue: VueParrainage.detail),
  ('253-55510', '253-77573'): (c) => const ParrainageScreen(vue: VueParrainage.detailSuite),
  ('253-55569', '253-77597'): (c) => const ParrainageScreen(vue: VueParrainage.codeCopie),
  ('253-55650', '253-77641'): (c) => const ParrainageScreen(vue: VueParrainage.lienCopie),
  ('253-55731', '253-77685'): (c) => const ParrainageScreen(vue: VueParrainage.partageSysteme),
  ('253-55806', '253-77723'): (c) => const ParrainageScreen(vue: VueParrainage.partageBrainet),
  ('253-55892', '253-77771'): (c) => const ParrainageScreen(vue: VueParrainage.chargement),
  ('253-55959', '253-77803'): (c) => const ParrainageScreen(vue: VueParrainage.indisponible),
  ('253-56021', '253-77830'): (c) => const ParrainageScreen(vue: VueParrainage.erreur),
  // 109 — Mes filleuls.
  ('250-47542', '253-77857'): (c) => FilleulsScreen(vue: VueFilleuls.liste, avatarClaire: _f('filleul_cm', c), avatarInes: _f('filleul_im', c)),
  ('250-47629', '253-77936'): (c) => const FilleulsScreen(vue: VueFilleuls.listeSuite),
  ('253-56082', '253-77964'): (c) => const FilleulsScreen(vue: VueFilleuls.tous),
  ('253-56180', '253-78045'): (c) => const FilleulsScreen(vue: VueFilleuls.enAttente),
  ('253-56257', '253-78101'): (c) => const FilleulsScreen(vue: VueFilleuls.valides),
  ('253-56327', '253-78146'): (c) => const FilleulsScreen(vue: VueFilleuls.aucun),
  ('253-56387', '253-78179'): (c) => const FilleulsScreen(vue: VueFilleuls.chargement),
  ('253-56454', '253-78219'): (c) => const FilleulsScreen(vue: VueFilleuls.pagination),
  ('253-56536', '253-78280'): (c) => const FilleulsScreen(vue: VueFilleuls.erreur),
  // 110 — Mes remises.
  ('250-47663', '253-78313'): (c) => const RemisesScreen(vue: VueRemises.disponibles),
  ('253-56595', '253-78361'): (c) => const RemisesScreen(vue: VueRemises.disponible),
  ('253-56649', '253-78396'): (c) => const RemisesScreen(vue: VueRemises.reservee),
  ('253-56703', '253-78431'): (c) => const RemisesScreen(vue: VueRemises.utilisee),
  ('253-56757', '253-78466'): (c) => const RemisesScreen(vue: VueRemises.expiree),
  ('253-56811', '253-78501'): (c) => const RemisesScreen(vue: VueRemises.expireBientot),
  ('253-56865', '253-78536'): (c) => const RemisesScreen(vue: VueRemises.aucune),
  ('253-56911', '253-78563'): (c) => const RemisesScreen(vue: VueRemises.chargement),
  ('253-56964', '253-78597'): (c) => const RemisesScreen(vue: VueRemises.erreur),
  // 111 — Badge Brainet.
  ('250-47714', '253-78625'): (c) => const BadgeScreen(vue: VueBadge.principale),
  ('250-47777', '253-78697'): (c) => const BadgeScreen(vue: VueBadge.principaleSuite),
  ('253-57010', '253-78732'): (c) => const BadgeScreen(vue: VueBadge.detail),
  ('253-57109', '253-78794'): (c) => const BadgeScreen(vue: VueBadge.actif),
  ('253-57197', '253-78845'): (c) => const BadgeScreen(vue: VueBadge.chargement),
  ('253-57289', '253-78900'): (c) => const BadgeScreen(vue: VueBadge.indisponible),
  ('253-57377', '253-78951'): (c) => const BadgeScreen(vue: VueBadge.erreur),
  // 112 — Choix de l'offre.
  ('250-47818', '253-79003'): (c) => const OffreScreen(vue: VueOffre.sansChoix),
  ('253-57465', '253-79067'): (c) => const OffreScreen(vue: VueOffre.aucune),
  ('253-57568', '253-79132'): (c) => const OffreScreen(vue: VueOffre.aucuneSuite),
  ('253-57624', '253-79157'): (c) => const OffreScreen(vue: VueOffre.mensuelle),
  ('253-57727', '253-79223'): (c) => const OffreScreen(vue: VueOffre.mensuelleSuite),
  ('253-57783', '253-79248'): (c) => const OffreScreen(vue: VueOffre.annuelle),
  ('253-57886', '253-79314'): (c) => const OffreScreen(vue: VueOffre.annuelleSuite),
  ('253-57942', '253-79339'): (c) => const OffreScreen(vue: VueOffre.chargement),
  ('253-58008', '253-79374'): (c) => const OffreScreen(vue: VueOffre.erreur),
  // 113 — Utiliser une remise.
  ('250-47882', '253-79401'): (c) => const UtiliserRemiseScreen(vue: VueUtiliserRemise.principale),
  ('253-58065', '253-79441'): (c) => const UtiliserRemiseScreen(vue: VueUtiliserRemise.aucune),
  ('253-58107', '253-79473'): (c) => const UtiliserRemiseScreen(vue: VueUtiliserRemise.detail),
  ('253-58160', '253-79513'): (c) => const UtiliserRemiseScreen(vue: VueUtiliserRemise.selectionnee),
  ('253-58220', '253-79561'): (c) => const UtiliserRemiseScreen(vue: VueUtiliserRemise.expirationProche),
  ('253-58274', '253-79603'): (c) => const UtiliserRemiseScreen(vue: VueUtiliserRemise.reservee),
  ('253-58320', '253-79638'): (c) => const UtiliserRemiseScreen(vue: VueUtiliserRemise.expiree),
  ('253-58362', '253-79669'): (c) => const UtiliserRemiseScreen(vue: VueUtiliserRemise.erreurReservation),
  ('253-58411', '253-79706'): (c) => const UtiliserRemiseScreen(vue: VueUtiliserRemise.sansRemise),
  // 114 — Récapitulatif et paiement.
  ('250-47927', '253-79741'): (c) => const PaiementScreen(vue: VuePaiement.principale),
  ('253-58455', '253-79853'): (c) => const PaiementScreen(vue: VuePaiement.avecRemise),
  ('250-47982', '253-79806'): (c) => const PaiementScreen(vue: VuePaiement.principaleSuite),
  ('253-58562', '253-79912'): (c) => const PaiementScreen(vue: VuePaiement.avecRemiseSuite),
  ('253-58632', '253-79943'): (c) => const PaiementScreen(vue: VuePaiement.sansRemise),
  ('253-58739', '253-80002'): (c) => const PaiementScreen(vue: VuePaiement.sansRemiseSuite),
  ('253-58809', '253-80033'): (c) => const PaiementScreen(vue: VuePaiement.moyenAbsent),
  ('253-58893', '253-80078'): (c) => const PaiementScreen(vue: VuePaiement.verification),
  ('253-58969', '253-80115'): (c) => const PaiementScreen(vue: VuePaiement.authentification),
  ('253-59041', '253-80148'): (c) => const PaiementScreen(vue: VuePaiement.enCours),
  ('253-59115', '253-80184'): (c) => const PaiementScreen(vue: VuePaiement.annule),
  ('253-59182', '253-80213'): (c) => const PaiementScreen(vue: VuePaiement.sessionExpiree),
  ('253-59247', '253-80240'): (c) => const PaiementScreen(vue: VuePaiement.remiseExpiree),
  ('253-59317', '253-80272'): (c) => const PaiementScreen(vue: VuePaiement.montantActualise),
  // 115 — Résultat du paiement.
  ('250-48030', '253-80304'): (c) => const ResultatPaiementScreen(vue: VueResultat.principale),
  ('250-48092', '253-80373'): (c) => const ResultatPaiementScreen(vue: VueResultat.principaleSuite),
  ('253-59386', '253-80414'): (c) => const ResultatPaiementScreen(vue: VueResultat.succes),
  ('253-59491', '253-80482'): (c) => const ResultatPaiementScreen(vue: VueResultat.succesSuite),
  ('253-59546', '253-80507'): (c) => const ResultatPaiementScreen(vue: VueResultat.attente),
  ('253-59617', '253-80547'): (c) => const ResultatPaiementScreen(vue: VueResultat.refuse),
  ('253-59686', '253-80585'): (c) => const ResultatPaiementScreen(vue: VueResultat.authentification),
  ('253-59755', '253-80623'): (c) => const ResultatPaiementScreen(vue: VueResultat.moyenExpire),
  ('253-59824', '253-80661'): (c) => const ResultatPaiementScreen(vue: VueResultat.connexion),
  ('253-59893', '253-80699'): (c) => const ResultatPaiementScreen(vue: VueResultat.annule),
  // 116 — Gestion du badge.
  ('250-48135', '253-80729'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.principale),
  ('250-48197', '253-80799'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.principaleSuite),
  ('253-59952', '253-80855'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.actif),
  ('253-60055', '253-80921'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.renouvellement),
  ('253-60158', '253-80987'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.attente),
  ('253-60261', '253-81053'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.annulationProgrammee),
  ('253-60364', '253-81119'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.renouvellementAnnule),
  ('253-60467', '253-81185'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.retard),
  ('253-60570', '253-81251'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.expire),
  ('253-60673', '253-81317'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.aucunJustificatif),
  ('253-60730', '253-81342'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.historique),
  ('253-60794', '253-81374'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.chargement),
  ('253-60861', '253-81409'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.erreur),
  ('253-60919', '253-81435'): (c) => const GestionBadgeScreen(vue: VueGestionBadge.confirmationAnnulation),
  // 117 — Centre d'aide.
  ('250-48249', '253-81500'): (c) => const AideScreen(vue: VueAide.principale),
  ('250-48304', '253-81565'): (c) => const AideScreen(vue: VueAide.principaleSuite),
  ('253-61019', '253-81611'): (c) => const AideScreen(vue: VueAide.accueil),
  ('253-61155', '253-81700'): (c) => const AideScreen(vue: VueAide.recherche),
  ('253-61232', '253-81740'): (c) => const AideScreen(vue: VueAide.resultats),
  ('253-61309', '253-81781'): (c) => const AideScreen(vue: VueAide.aucunResultat),
  ('253-61375', '253-81811'): (c) => const AideScreen(vue: VueAide.chargement),
  ('253-61447', '253-81847'): (c) => const AideScreen(vue: VueAide.erreur),
  ('253-61509', '253-81873'): (c) => const AideScreen(vue: VueAide.article),
  ('253-61590', '253-81916'): (c) => const AideScreen(vue: VueAide.articleUtile),
  ('253-61668', '253-81956'): (c) => const AideScreen(vue: VueAide.articleNonUtile),
  ('253-61753', '253-82003'): (c) => AideScreen(vue: VueAide.clavier, clavier: Image(image: _f('clavier', c), width: 390, height: 240)),
  ('253-70808', '253-82104'): (c) => const AideScreen(vue: VueAide.accueilSuite),
  // 118 — Envoyer un feedback.
  ('250-48351', '253-82130'): (c) => const FeedbackScreen(vue: VueFeedback.principale),
  ('250-48404', '253-82191'): (c) => const FeedbackScreen(vue: VueFeedback.principaleSuite),
  ('253-61890', '253-82226'): (c) => const FeedbackScreen(vue: VueFeedback.detail),
  ('253-61971', '253-82277'): (c) => FeedbackScreen(vue: VueFeedback.clavier, clavier: Image(image: _f('clavier', c), width: 390, height: 240)),
  ('253-62100', '253-82378'): (c) => const FeedbackScreen(vue: VueFeedback.pieceJointe),
  ('253-62188', '253-82435'): (c) => const FeedbackScreen(vue: VueFeedback.envoi),
  ('253-62269', '253-82486'): (c) => const FeedbackScreen(vue: VueFeedback.succes),
  ('253-62324', '253-82513'): (c) => const FeedbackScreen(vue: VueFeedback.echec),
  // 119 — Contacter l'assistance.
  ('250-48445', '253-82566'): (c) => const AssistanceScreen(vue: VueAssistance.principale),
  ('250-48501', '253-82632'): (c) => const AssistanceScreen(vue: VueAssistance.principaleSuite),
  ('253-62406', '253-82687'): (c) => const AssistanceScreen(vue: VueAssistance.detail),
  ('253-62501', '253-82743'): (c) => const AssistanceScreen(vue: VueAssistance.validation),
  ('253-62572', '253-82778'): (c) => AssistanceScreen(vue: VueAssistance.clavier, clavier: Image(image: _f('clavier', c), width: 390, height: 240)),
  ('253-62708', '253-82878'): (c) => const AssistanceScreen(vue: VueAssistance.envoi),
  ('253-62803', '253-82934'): (c) => const AssistanceScreen(vue: VueAssistance.succes),
  ('253-62880', '253-82973'): (c) => const AssistanceScreen(vue: VueAssistance.echec),
  ('253-62976', '253-83030'): (c) => const AssistanceScreen(vue: VueAssistance.indisponible),
  // 120 — À propos ; 121 — Conditions d'utilisation ; 122 — Politique de confidentialité.
  ('250-48558', '253-83060'): (c) => AProposScreen(vue: VueAPropos.principale, logo: _f('apropos_logo', c)),
  ('253-63041', '253-83121'): (c) => AProposScreen(vue: VueAPropos.chargement, logo: _f('apropos_logo', c)),
  ('253-63109', '253-83154'): (c) => AProposScreen(vue: VueAPropos.erreur, logo: _f('apropos_logo', c)),
  ('250-48617', '253-83182'): (c) => const DocumentScreen(conditionsUtilisation, vue: VueDocument.principale),
  ('253-63171', '253-83239'): (c) => const DocumentScreen(conditionsUtilisation, vue: VueDocument.lecture),
  ('253-63277', '253-83307'): (c) => const DocumentScreen(conditionsUtilisation, vue: VueDocument.lectureSuite),
  ('253-63334', '253-83333'): (c) => const DocumentScreen(conditionsUtilisation, vue: VueDocument.recherche),
  ('253-63401', '253-83368'): (c) => DocumentScreen(conditionsUtilisation, vue: VueDocument.clavier, clavier: Image(image: _f('clavier', c), width: 390, height: 240)),
  ('253-63533', '253-83468'): (c) => const DocumentScreen(conditionsUtilisation, vue: VueDocument.chargement),
  ('253-63602', '253-83506'): (c) => const DocumentScreen(conditionsUtilisation, vue: VueDocument.erreur),
  ('250-48673', '253-83533'): (c) => const DocumentScreen(politiqueConfidentialite, vue: VueDocument.principale),
  ('250-48729', '253-83603'): (c) => const DocumentScreen(politiqueConfidentialite, vue: VueDocument.principaleSuite),
  ('253-63659', '253-83643'): (c) => const DocumentScreen(politiqueConfidentialite, vue: VueDocument.lecture),
  ('253-63799', '253-83729'): (c) => const DocumentScreen(politiqueConfidentialite, vue: VueDocument.lectureSuite),
  ('253-63869', '253-83755'): (c) => const DocumentScreen(politiqueConfidentialite, vue: VueDocument.recherche),
  ('253-63949', '253-83790'): (c) => DocumentScreen(politiqueConfidentialite, vue: VueDocument.clavier, clavier: Image(image: _f('clavier', c), width: 390, height: 240)),
  ('253-64094', '253-83890'): (c) => const DocumentScreen(politiqueConfidentialite, vue: VueDocument.chargement),
  ('253-64176', '253-83928'): (c) => const DocumentScreen(politiqueConfidentialite, vue: VueDocument.erreur),
  // 123 — Déconnexion.
  ('250-48772', '253-83955'): (c) => const DeconnexionScreen(vue: VueDeconnexion.principale),
  ('253-64246', '253-84006'): (c) => const DeconnexionScreen(vue: VueDeconnexion.detail),
  ('253-64319', '253-84061'): (c) => const DeconnexionScreen(vue: VueDeconnexion.brouillons),
  ('253-64379', '253-84105'): (c) => const DeconnexionScreen(vue: VueDeconnexion.enCours),
  ('253-64419', '253-84131'): (c) => const DeconnexionScreen(vue: VueDeconnexion.connexion),
  ('253-64472', '253-84187'): (c) => const DeconnexionScreen(vue: VueDeconnexion.echec),
  // 124 — Supprimer le compte.
  ('250-48831', '253-84217'): (c) => const SuppressionCompteScreen(vue: VueSuppression.principale),
  ('250-48888', '253-84288'): (c) => const SuppressionCompteScreen(vue: VueSuppression.principaleSuite),
  ('253-64515', '253-84333'): (c) => const SuppressionCompteScreen(vue: VueSuppression.nonCochee),
  ('253-64628', '253-84399'): (c) => const SuppressionCompteScreen(vue: VueSuppression.cochee),
  ('253-64741', '253-84465'): (c) => const SuppressionCompteScreen(vue: VueSuppression.badgeActif),
  ('253-64854', '253-84529'): (c) => const SuppressionCompteScreen(vue: VueSuppression.badgeActifSuite),
  ('253-64927', '253-84561'): (c) => const SuppressionCompteScreen(vue: VueSuppression.chargement),
  ('253-65006', '253-84599'): (c) => const SuppressionCompteScreen(vue: VueSuppression.erreur),
  // 125 — Suppression du compte.
  ('250-48937', '253-84628'): (c) => SuppressionFinaleScreen(vue: VueSuppressionFinale.motDePasseClavier, clavier: Image(image: _f('clavier125', c), width: 390, height: 294)),
  ('250-48998', '253-84694'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.saisieExacte),
  ('250-49056', '253-84750'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.enCoursPrincipale),
  ('250-49084', '253-84781'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.enregistreePrincipale),
  ('253-65075', '253-84824'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.motDePasse),
  ('253-65142', '253-84861'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.code),
  ('253-65209', '253-84897'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.prestataire),
  ('253-65274', '253-84931'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.verification),
  ('253-65339', '253-84966'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.identiteConfirmee),
  ('253-65395', '253-84992'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.motDePasseIncorrect),
  ('253-65463', '253-85030'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.codeIncorrect),
  ('253-65531', '253-85067'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.codeExpire),
  ('253-65599', '253-85104'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.tropDeTentatives),
  ('253-65658', '253-85133'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.sessionExpiree),
  ('253-65716', '253-85161'): (c) => SuppressionFinaleScreen(vue: VueSuppressionFinale.clavierMotDePasse, clavier: Image(image: _f('clavier', c), width: 390, height: 240)),
  ('253-65850', '253-85265'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.confirmationVide),
  ('253-65920', '253-85304'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.confirmationPartielle),
  ('253-65990', '253-85343'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.supprimerExact),
  ('253-66060', '253-85382'): (c) => SuppressionFinaleScreen(vue: VueSuppressionFinale.clavierConfirmation, clavier: Image(image: _f('clavier', c), width: 390, height: 240)),
  ('253-66197', '253-85488'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.enCours),
  ('253-66254', '253-85515'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.enregistree),
  ('253-66322', '253-85553'): (c) => const SuppressionFinaleScreen(vue: VueSuppressionFinale.echec),
  // 107 — Détail d'un favori (états simples).
  ('250-47322', '253-76845'): (c) => FavoriDetailScreen(vue: VueFavoriDetail.publication, image: _f('fav_porto', c), avatar: _f('fav_avatar', c)),
  ('253-55189', '253-77231'): (c) => FavoriDetailScreen(vue: VueFavoriDetail.partieCombine, image: _f('porto', c)),
  ('253-55239', '253-77271'): (c) => FavoriDetailScreen(vue: VueFavoriDetail.memo, image: _f('porto', c)),
  ('253-55286', '253-77308'): (c) => FavoriDetailScreen(vue: VueFavoriDetail.retire, image: _f('porto', c)),
  ('253-55330', '253-77343'): (c) => FavoriDetailScreen(vue: VueFavoriDetail.retraitAnnule, image: _f('porto', c)),
  ('253-55366', '253-77371'): (c) => FavoriDetailScreen(vue: VueFavoriDetail.indisponible, image: _f('porto', c)),
};

/// Cadres du Figma dont l'indicateur d'accueil n'est pas en bas de l'écran.
const _indicateurs = {'250-47714': 813.5, '253-78625': 813.5, '250-47777': 370.5, '253-78697': 370.5, '250-47882': 433.5, '253-79401': 433.5, '250-47927': 818.5, '253-79741': 818.5, '250-47982': 443.5, '253-79806': 443.5, '250-48030': 783.5, '253-80304': 783.5, '250-48092': 334.5, '253-80373': 334.5, '250-48351': 675.5, '253-82130': 675.5, '250-48404': 363.5, '253-82191': 363.5, '250-48445': 710.5, '253-82566': 710.5, '250-48501': 638.5, '253-82632': 638.5, '250-48831': 773.5, '253-84217': 773.5, '250-48888': 434.5, '253-84288': 434.5, '250-48937': 710.5, '253-84628': 710.5, '250-48998': 762.5, '253-84694': 762.5, '250-49056': 340.5, '253-84750': 340.5, '250-49084': 507.5, '253-84781': 507.5};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final e in ecrans.entries) {
    for (final clair in [false, true]) {
      final id = clair ? e.key.$2 : e.key.$1;
      testWidgets('Figma 08B · $id', (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final session = Session(
          BrainetApi(client: MockClient((r) async => http.Response(jsonEncode([]), 200))),
          tokenStore: JetonsTest(),
        )..loading = false;
        await tester.pumpWidget(RepaintBoundary(
          key: const ValueKey('ecran'),
          child: cadreFil(session, e.value(clair), clair: clair, navigation: false, indicateur: _indicateurs[id] ?? 824.5),
        ));
        await tester.runAsync(() async {
          final ctx = tester.element(find.byType(Scaffold).first);
          for (final w in tester.widgetList<Image>(find.byType(Image))) {
            await precacheImage(w.image, ctx);
          }
          for (final w in tester.widgetList<Container>(find.byType(Container))) {
            final d = w.decoration;
            if (d is BoxDecoration && d.image != null) await precacheImage(d.image!.image, ctx);
          }
        });
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 300));
        expect(tester.takeException(), isNull);
        await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/08B/$id.png'));
      });
    }
  }
}
