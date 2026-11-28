// Captures 390 × 844 de la page Figma « 07A — Création », sombre et clair
// (appairage par nom « — Sombre » / « — Clair »). Pas de barre de navigation.
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/creation/abandon.dart';
import 'package:brainet_app/features/creation/assistance.dart';
import 'package:brainet_app/features/creation/cadrage.dart';
import 'package:brainet_app/features/creation/collaborateurs.dart';
import 'package:brainet_app/features/creation/envoi.dart';
import 'package:brainet_app/features/creation/creation_screen.dart';
import 'package:brainet_app/features/creation/galerie.dart';
import 'package:brainet_app/features/creation/hashtags.dart';
import 'package:brainet_app/features/creation/legende.dart';
import 'package:brainet_app/features/creation/lieux.dart';
import 'package:brainet_app/features/creation/memo.dart';
import 'package:brainet_app/features/creation/mentions.dart';
import 'package:brainet_app/features/creation/moment.dart';
import 'package:brainet_app/features/creation/reel_creation.dart';
import 'package:brainet_app/features/profil/personnes.dart' show PersonneVue;
import 'package:brainet_app/ui/icons.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fil_figma_test.dart' show cadreFil, JetonsTest;

ImageProvider _f(String nom, bool clair) => MemoryImage(File('test/figma/fixtures/07A/${nom}_${clair ? 'clair' : 'sombre'}.png').readAsBytesSync());

List<BrouillonVue> _brouillons(bool c) => [
      BrouillonVue(id: '1', titre: 'Les ruelles de Porto', resume: 'Publication · 3 médias', extrait: 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto…', image: _f('brouillon', c)),
      const BrouillonVue(id: '2', titre: 'Prendre le temps', type: 'Mémo', icone: BrainetIcons.fichier, conservation: 'Texte conservé'),
      const BrouillonVue(id: '3', titre: 'Le Douro au petit matin', type: 'Reel', icone: BrainetIcons.clap, conservation: 'Vidéo et couverture conservées'),
    ];

CreationScreen _vue(bool c, VueCreation v) => CreationScreen(vue: v, brouillons: _brouillons(c), avatar: _f('claire40', c), nom: 'Claire Martin', pseudo: 'claire.photo');

List<MediaGalerie> _medias(bool c) => [
      for (var r = 0; r < 3; r++) ...[
        MediaGalerie(image: _f('vignette0', c)),
        MediaGalerie(image: _f('vignette1', c), duree: '0:18'),
        MediaGalerie(image: _f('vignette2', c)),
      ],
    ];

GalerieScreen _galerie(bool c, {List<int> selection = const [], bool multiple = false, bool limitee = false, AlerteGalerie alerte = AlerteGalerie.aucune}) => GalerieScreen(
      charger: false,
      etat: EtatGalerie.galerie,
      medias: _medias(c),
      apercu: _f('apercu', c),
      vignettes: [for (var i = 0; i < 3; i++) _f('selection$i', c)],
      selection: selection,
      multiple: multiple,
      limitee: limitee,
      alerte: alerte,
    );

const _texte = 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. Des pavés, des façades, et le plaisir de prendre le temps.';

LegendeScreen _legende(bool c, {String legende = _texte, int caracteres = 128, String? mention, EtatLegende etat = EtatLegende.normal, bool commentairesDesactives = false, bool avances = false, ConfirmationLegende confirmation = ConfirmationLegende.aucune, bool clavier = false}) => LegendeScreen(
      media: _f('legende_media', c),
      legende: legende,
      caracteres: caracteres,
      mention: mention,
      etat: etat,
      commentairesDesactives: commentairesDesactives,
      avances: avances,
      texteAlternatif: 'Une rue pavée de Porto bordée de façades anciennes, avec une personne marchant au centre.',
      confirmation: confirmation,
      clavier: clavier ? Image(image: _f('clavier', c), width: 390, height: 291) : null,
      avatar: _f('claire40', c),
      nom: 'Claire Martin',
      pseudo: 'claire.photo',
    );

List<PersonneVue> _recents(bool c) => [
      PersonneVue(id: 'leo', nom: 'Léo Dubois', pseudo: 'leo.vagabond', avatar: _f('leo40', c)),
      PersonneVue(id: 'ines', nom: 'Inès Moreau', pseudo: 'ines.crea', avatar: _f('ines40', c)),
      PersonneVue(id: 'claire', nom: 'Claire Martin', pseudo: 'claire.photo', avatar: _f('claire40', c)),
    ];

MentionsScreen _mentions(bool c, {EtatMentions etat = EtatMentions.pret, String requete = '', List<String> selection = const ['leo', 'ines'], int n = 3, bool clavier = false, bool photo = false}) => MentionsScreen(
      recents: _recents(c).take(n).toList(),
      selection: selection,
      requete: requete,
      etat: etat,
      photo: photo ? _f('identification', c) : null,
      etiquette: photo ? '@leo.vagabond' : null,
      clavier: clavier ? Image(image: _f('clavier', c), width: 390, height: 291) : null,
    );

/// (id sombre, id clair) → écran selon le thème.
final Map<(String, String), Widget Function(bool clair)> ecrans = {
  // 60 — Créer.
  ('151-84992', '151-85035'): (c) => _vue(c, VueCreation.principal),
  ('151-85079', '151-85126'): (c) => _vue(c, VueCreation.raccourcis),
  ('151-85866', '151-85916'): (c) => _vue(c, VueCreation.combine),
  ('151-85967', '151-86006'): (c) => _vue(c, VueCreation.brouillons),
  ('151-86489', '151-86528'): (c) => _vue(c, VueCreation.reprise),
  // 61 — Choisir les médias.
  ('151-86602', '151-86660'): (c) => _galerie(c),
  ('151-86719', '151-86755'): (c) => const GalerieScreen(charger: false),
  ('151-86832', '151-86893'): (c) => _galerie(c, limitee: true),
  ('151-86955', '151-86991'): (c) => const GalerieScreen(charger: false, etat: EtatGalerie.refusee),
  ('151-87068', '151-87104'): (c) => const GalerieScreen(charger: false, etat: EtatGalerie.vide),
  ('151-87141', '151-87188'): (c) => const GalerieScreen(charger: false, etat: EtatGalerie.chargement),
  ('151-87276', '151-87336'): (c) => _galerie(c, selection: [0]),
  ('151-87397', '151-87478'): (c) => _galerie(c, selection: [0, 1, 2], multiple: true),
  ('151-87979', '151-88063'): (c) => _galerie(c, selection: [0, 1, 2], multiple: true, alerte: AlerteGalerie.limite),
  ('151-88148', '151-88209'): (c) => _galerie(c, alerte: AlerteGalerie.nonPrisEnCharge),
  // 62 — Cadrer les médias.
  ('151-88311', '151-88357'): (c) => CadrageScreen(image: _f('cadrage_photo', c)),
  ('151-88404', '151-88445'): (c) => CadrageScreen(image: _f('cadrage_video', c), type: TypeCadrage.video, progression: 115 / 358),
  ('151-88521', '151-88584'): (c) => CadrageScreen(image: _f('cadrage_carrousel', c), type: TypeCadrage.carrousel, miniatures: [for (var i = 0; i < 5; i++) _f('mini$i', c)]),
  ('151-88648', '151-88694'): (c) => CadrageScreen(image: _f('cadrage_photo', c), format: FormatCadrage.paysage),
  ('151-88745', '151-88791'): (c) => CadrageScreen(image: _f('cadrage_photo', c), format: FormatCadrage.portrait),
  ('151-88838', '151-88875'): (c) => CadrageScreen(image: _f('cadrage_photo', c), etat: EtatCadrage.preparation, progression: 125 / 358),
  ('151-88917', '151-88956'): (c) => CadrageScreen(image: _f('cadrage_photo', c), etat: EtatCadrage.erreurLecture),
  ('151-88996', '151-89035'): (c) => CadrageScreen(image: _f('cadrage_photo', c), etat: EtatCadrage.incompatible),
  ('151-89079', '151-89126'): (c) => CadrageScreen(image: _f('cadrage_video', c), type: TypeCadrage.video, decoupage: true, progression: 115 / 358),
  // 63 — Légende et options.
  ('151-89208', '151-89284'): (c) => _legende(c, legende: ''),
  ('151-89361', '151-89437'): (c) => _legende(c),
  ('151-89662', '151-89788'): (c) => _legende(c, clavier: true),
  ('151-89915', '151-89991'): (c) => _legende(c, legende: '$_texte Avec @leo.vagabond #photographie #voyage', caracteres: 156, mention: '@leo.vagabond'),
  ('151-90156', '151-90235'): (c) => _legende(c, etat: EtatLegende.preparation),
  ('151-90315', '151-90391'): (c) => _legende(c, etat: EtatLegende.limite),
  ('151-90616', '151-90692'): (c) => _legende(c, commentairesDesactives: true),
  ('151-90769', '151-90848'): (c) => _legende(c, etat: EtatLegende.brouillon),
  ('151-91076', '151-91145'): (c) => _legende(c, avances: true),
  ('151-91215', '151-91307'): (c) => _legende(c, confirmation: ConfirmationLegende.verifiee),
  ('151-91536', '151-91628'): (c) => _legende(c, confirmation: ConfirmationLegende.personnesAVerifier),
  // 64 — Mentionner des personnes.
  ('151-91821', '151-91953'): (c) => _mentions(c),
  ('151-92086', '151-92259'): (c) => _mentions(c, requete: 'Léo', n: 2, clavier: true),
  ('151-92449', '151-92488'): (c) => _mentions(c, requete: 'sophie.porto', etat: EtatMentions.aucun),
  ('151-92528', '151-92663'): (c) => _mentions(c, etat: EtatMentions.nonMentionnable),
  ('151-92803', '151-92938'): (c) => _mentions(c, etat: EtatMentions.limite),
  ('151-93074', '151-93144'): (c) => _mentions(c, etat: EtatMentions.chargement),
  ('151-93219', '151-93260'): (c) => _mentions(c, etat: EtatMentions.echec),
  ('151-93302', '151-93407'): (c) => _mentions(c, n: 2, photo: true),
  // 65 — Ajouter des hashtags.
  ('151-93517', '151-93574'): (c) => const HashtagsScreen(),
  ('151-93632', '151-93749'): (c) => HashtagsScreen(requete: '#photo', etat: EtatHashtags.recherche, suggestions: const ['photographie', 'lomé'], clavier: Image(image: _f('clavier', c), width: 390, height: 291)),
  ('151-93967', '151-94009'): (c) => const HashtagsScreen(requete: '#carnetporto', etat: EtatHashtags.aucun),
  ('151-94052', '151-94092'): (c) => const HashtagsScreen(requete: '#ruellesdeporto', etat: EtatHashtags.nouveau),
  ('151-94993', '151-95053'): (c) => const HashtagsScreen(etat: EtatHashtags.limite),
  ('151-95114', '151-95152'): (c) => const HashtagsScreen(etat: EtatHashtags.chargement),
  ('151-95255', '151-95313'): (c) => const HashtagsScreen(requete: '#photo Porto'),
  // 66 — Ajouter une localisation.
  ('151-95436', '151-95479'): (c) => const LieuxScreen(),
  ('151-95523', '151-95565'): (c) => const LieuxScreen(etat: EtatLieux.autorisation),
  ('151-95672', '151-95709'): (c) => const LieuxScreen(etat: EtatLieux.refusee),
  ('151-95747', '151-95786'): (c) => const LieuxScreen(etat: EtatLieux.desactivee),
  ('151-95842', '151-95958'): (c) => LieuxScreen(requete: 'Porto', etat: EtatLieux.resultats, clavier: Image(image: _f('clavier', c), width: 390, height: 291)),
  ('151-96075', '151-96108'): (c) => const LieuxScreen(requete: 'Lieu introuvable', etat: EtatLieux.aucun),
  ('151-96194', '151-96227'): (c) => const LieuxScreen(etat: EtatLieux.chargement),
  ('151-96261', '151-96296'): (c) => const LieuxScreen(etat: EtatLieux.erreur),
  ('151-96336', '151-96376'): (c) => const LieuxScreen(requete: 'Porto', etat: EtatLieux.choisi),
  ('151-96417', '151-96464'): (c) => const LieuxScreen(etat: EtatLieux.autorisee),
  // 67 — Inviter des collaborateurs.
  ('151-96576', '151-96672'): (c) => _collab(c),
  ('151-96769', '151-96864'): (c) => _collab(c, selection: ['leo', 'ines']),
  ('151-96964', '151-96997'): (c) => _collab(c, requete: 'sophie.porto', etat: EtatCollaborateurs.sansResultat),
  ('151-97031', '151-97129'): (c) => _collab(c, etat: EtatCollaborateurs.nonEligible),
  ('151-98332', '151-98430'): (c) => _collab(c, selection: ['leo', 'ines'], etat: EtatCollaborateurs.limite),
  ('151-98529', '151-98596'): (c) => _collab(c, selection: ['leo'], etat: EtatCollaborateurs.attente),
  ('151-98668', '151-98735'): (c) => _collab(c, selection: ['leo'], etat: EtatCollaborateurs.acceptee),
  ('151-98803', '151-98870'): (c) => _collab(c, selection: ['leo'], etat: EtatCollaborateurs.refusee),
  ('151-98942', '151-99110'): (c) => _collab(c, requete: 'Léo', clavier: true),
  ('151-99279', '151-99311'): (c) => _collab(c, etat: EtatCollaborateurs.chargement),
  ('151-99360', '151-99395'): (c) => _collab(c, etat: EtatCollaborateurs.echec),
  // 68 — Aide à la rédaction.
  ('151-99435', '151-99488'): (c) => _aide(EtatAssistance.actions),
  ('151-99542', '151-99575'): (c) => const AssistanceScreen(etat: EtatAssistance.vide),
  ('151-99697', '151-99730'): (c) => _aide(EtatAssistance.generation),
  ('151-99764', '151-99807'): (c) => _aide(EtatAssistance.proposition),
  ('151-99867', '151-99918'): (c) => _aide(EtatAssistance.ton),
  ('151-99970', '151-100012'): (c) => _aide(EtatAssistance.remplacer),
  ('151-101057', '151-101099'): (c) => _aide(EtatAssistance.inserer),
  ('151-101142', '151-101177'): (c) => _aide(EtatAssistance.erreur),
  ('151-101229', '151-101264'): (c) => _aide(EtatAssistance.indisponible),
  ('151-101300', '151-101335'): (c) => _aide(EtatAssistance.tropLong),
  ('151-101387', '151-101489'): (c) => AssistanceScreen(texte: _texte, clavier: Image(image: _f('clavier', c), width: 390, height: 291)),
  // 69 — Nouveau Mémo.
  ('151-101614', '151-101681'): (c) => _memo(c),
  ('151-101749', '151-101804'): (c) => _memo(c, texte: _memoLong, caracteres: 382, options: true),
  ('151-101984', '151-102062'): (c) => _memo(c, texte: '« Ce sont souvent ces détours qui font naître les choses que je préfère. »', citation: true),
  ('151-102141', '151-102257'): (c) => _memo(c, clavier: Image(image: _f('clavier', c), width: 390, height: 291)),
  ('151-102474', '151-102529'): (c) => _memo(c, texte: _memoLong, caracteres: 382, etat: EtatMemo.limite),
  ('151-102585', '151-102655'): (c) => _memo(c, etat: EtatMemo.brouillon),
  ('151-103012', '151-103136'): (c) => MemoScreen(
        texte: 'Créer, c’est aussi prendre le temps.\n\nÀ l’atelier, je garde une place pour les essais. Une tasse un peu de travers, une couleur inattendue, un carnet rempli de petites idées.\n\nCe sont souvent ces détours qui font naître les choses que je préfère. Aujourd’hui, j’ai laissé les outils de côté pour regarder.',
        apercu: true,
        compteurs: (128, 12, 24),
        avatar: _f('claire40', c),
        nom: 'Claire Martin',
        pseudo: 'claire.photo',
      ),
  ('151-103261', '151-103328'): (c) => _memo(c, texte: '', caracteres: 0),
  ('151-103484', '151-103554'): (c) => _memo(c, etat: EtatMemo.erreur),
  ('151-103625', '151-103695'): (c) => _memo(c, etat: EtatMemo.chargement),
  ('151-103926', '151-104004'): (c) => _memo(c, miseEnForme: true),
  ('151-104083', '151-104133'): (c) => _memo(c, etat: EtatMemo.confirmation),
  // 70 — Nouveau Reel.
  ('151-104272', '151-104311'): (c) => _reel(c),
  ('151-104351', '151-104392'): (c) => ReelApercuScreen(image: _f('reel_horizontal', c), horizontal: true),
  ('151-104510', '151-104552'): (c) => _reel(c, etat: EtatReelCreation.tropCourte),
  ('151-104595', '151-104637'): (c) => _reel(c, etat: EtatReelCreation.tropLongue),
  ('151-104756', '151-104795'): (c) => _reel(c),
  ('151-104835', '151-104874'): (c) => ReelApercuScreen(image: _f('reel_vertical', c), son: false),
  ('151-104990', '151-105032'): (c) => _reel(c, etat: EtatReelCreation.sousTitres),
  ('151-105075', '151-105116'): (c) => _reel(c, etat: EtatReelCreation.preparation),
  ('151-105234', '151-105278'): (c) => _reel(c, etat: EtatReelCreation.erreur),
  ('151-105323', '151-105365'): (c) => _reel(c, etat: EtatReelCreation.brouillon),
  ('151-105484', '151-105532'): (c) => ReelApercuScreen(image: _f('reel_vertical', c), outils: true),
  ('151-105581', '151-105663'): (c) => _reelLegende(c),
  ('151-105870', '151-105994'): (c) => _reelLegende(c, clavier: Image(image: _f('clavier', c), width: 390, height: 291)),
  ('151-106119', '151-106176'): (c) => _reelLegende(c, confirmation: true),
  // 71 — Nouveau Moment.
  ('151-106274', '151-106314'): (c) => _moment(c),
  ('151-106355', '151-106401'): (c) => MomentScreen(format: FormatMoment.video, fond: _f('moment_video', c)),
  ('151-106488', '151-106539'): (c) => const MomentScreen(format: FormatMoment.texte, texte: 'Prendre le temps de regarder.'),
  ('151-106591', '151-106633'): (c) => _moment(c, calque: CalqueMoment.mention),
  ('151-106716', '151-106758'): (c) => _moment(c, calque: CalqueMoment.lieu),
  ('151-106801', '151-106848'): (c) => const AudienceMomentScreen(),
  ('151-106972', '151-107023'): (c) => const AudienceMomentScreen(limitee: true),
  ('151-107075', '151-107122'): (c) => const AudienceMomentScreen(reponses: false),
  ('151-107294', '151-107337'): (c) => _moment(c, calque: CalqueMoment.preparation),
  ('151-107381', '151-107426'): (c) => _moment(c, calque: CalqueMoment.erreur),
  ('151-107512', '151-107555'): (c) => _moment(c, calque: CalqueMoment.brouillon),
  ('151-107599', '151-107715'): (c) => MomentScreen(format: FormatMoment.texte, texte: 'Prendre le temps de regarder.', clavier: Image(image: _f('clavier', c), width: 390, height: 291)),
  ('151-108189', '151-108241'): (c) => const AudienceMomentScreen(masques: ['Inès Moreau'], recherche: 'Inès'),
  ('151-108294', '151-108350'): (c) => MomentScreen(fond: _f('moment_photo', c), outils: true),
  ('151-108483', '151-108523'): (c) => MomentScreen(fond: _f('moment_photo', c), duree24: true),
  ('151-108564', '151-108606'): (c) => MomentScreen(fond: _f('moment_photo', c), lien: 'brainet.fr'),
  ('151-108689', '151-108736'): (c) => _moment(c, calque: CalqueMoment.confirmation),
  // 72 — Préparation et publication.
  ('151-108806', '151-108839'): (c) => _envoi(c, TypeEnvoi.publication, EtapeEnvoi.preparation, progression: 86 / 358),
  ('151-108873', '151-108906'): (c) => _envoi(c, TypeEnvoi.reel, EtapeEnvoi.preparation, progression: 86 / 358),
  ('151-108962', '151-108993'): (c) => _envoi(c, TypeEnvoi.moment, EtapeEnvoi.preparation, progression: 86 / 358),
  ('151-109025', '151-109058'): (c) => _envoi(c, TypeEnvoi.combine, EtapeEnvoi.preparation, progression: 86 / 358),
  ('151-109252', '151-109285'): (c) => _envoi(c, TypeEnvoi.publication, EtapeEnvoi.televersement, progression: 0.42),
  ('151-109319', '151-109352'): (c) => _envoi(c, TypeEnvoi.reel, EtapeEnvoi.televersement, progression: 0.42),
  ('151-109408', '151-109439'): (c) => _envoi(c, TypeEnvoi.moment, EtapeEnvoi.televersement, progression: 0.42),
  ('151-109471', '151-109504'): (c) => _envoi(c, TypeEnvoi.combine, EtapeEnvoi.televersement, progression: 0.42),
  ('151-109554', '151-109590'): (c) => _envoi(c, TypeEnvoi.publication, EtapeEnvoi.arrierePlan, progression: 0.42),
  ('151-109627', '151-109663'): (c) => _envoi(c, TypeEnvoi.reel, EtapeEnvoi.arrierePlan, progression: 0.42),
  ('151-109722', '151-109756'): (c) => _envoi(c, TypeEnvoi.moment, EtapeEnvoi.arrierePlan, progression: 0.42),
  ('151-109791', '151-109827'): (c) => _envoi(c, TypeEnvoi.combine, EtapeEnvoi.arrierePlan, progression: 0.42),
  ('151-110782', '151-110814'): (c) => _envoi(c, TypeEnvoi.publication, EtapeEnvoi.succes, progression: 0.42),
  ('151-110847', '151-110879'): (c) => _envoi(c, TypeEnvoi.reel, EtapeEnvoi.succes, progression: 0.42),
  ('151-110974', '151-111004'): (c) => _envoi(c, TypeEnvoi.moment, EtapeEnvoi.succes, progression: 0.42),
  ('151-111035', '151-111067'): (c) => _envoi(c, TypeEnvoi.combine, EtapeEnvoi.succes, progression: 0.42),
  ('151-111116', '151-111153'): (c) => _envoi(c, TypeEnvoi.publication, EtapeEnvoi.connexion, progression: 0.42),
  ('151-111191', '151-111228'): (c) => _envoi(c, TypeEnvoi.publication, EtapeEnvoi.nonPrisEnCharge, progression: 0.42),
  ('151-111282', '151-111319'): (c) => _envoi(c, TypeEnvoi.publication, EtapeEnvoi.tropVolumineux, progression: 0.42),
  ('151-111357', '151-111394'): (c) => _envoi(c, TypeEnvoi.publication, EtapeEnvoi.sessionExpiree, progression: 0.42),
  ('151-111448', '151-111485'): (c) => _envoi(c, TypeEnvoi.reel, EtapeEnvoi.connexion, progression: 0.42),
  ('151-111523', '151-111560'): (c) => _envoi(c, TypeEnvoi.reel, EtapeEnvoi.nonPrisEnCharge, progression: 0.42),
  ('151-111626', '151-111663'): (c) => _envoi(c, TypeEnvoi.reel, EtapeEnvoi.tropVolumineux, progression: 0.42),
  ('151-111701', '151-111738'): (c) => _envoi(c, TypeEnvoi.reel, EtapeEnvoi.sessionExpiree, progression: 0.42),
  ('151-111804', '151-111839'): (c) => _envoi(c, TypeEnvoi.moment, EtapeEnvoi.connexion, progression: 0.42),
  ('151-111875', '151-111910'): (c) => _envoi(c, TypeEnvoi.moment, EtapeEnvoi.nonPrisEnCharge, progression: 0.42),
  ('151-111962', '151-111997'): (c) => _envoi(c, TypeEnvoi.moment, EtapeEnvoi.tropVolumineux, progression: 0.42),
  ('151-112033', '151-112068'): (c) => _envoi(c, TypeEnvoi.moment, EtapeEnvoi.sessionExpiree, progression: 0.42),
  ('151-112120', '151-112157'): (c) => _envoi(c, TypeEnvoi.combine, EtapeEnvoi.connexion, progression: 0.42),
  ('151-112195', '151-112232'): (c) => _envoi(c, TypeEnvoi.combine, EtapeEnvoi.nonPrisEnCharge, progression: 0.42),
  ('151-112286', '151-112323'): (c) => _envoi(c, TypeEnvoi.combine, EtapeEnvoi.tropVolumineux, progression: 0.42),
  ('151-112361', '151-112398'): (c) => _envoi(c, TypeEnvoi.combine, EtapeEnvoi.sessionExpiree, progression: 0.42),
  ('151-112452', '151-112493'): (c) => _envoi(c, TypeEnvoi.publication, EtapeEnvoi.partiel, progression: 0.42),
  ('151-112535', '151-112568'): (c) => _envoi(c, TypeEnvoi.publication, EtapeEnvoi.horsConnexion, progression: 0.42),
  ('151-112618', '151-112651'): (c) => _envoi(c, TypeEnvoi.reel, EtapeEnvoi.horsConnexion, progression: 0.42),
  ('151-112685', '151-112716'): (c) => _envoi(c, TypeEnvoi.moment, EtapeEnvoi.horsConnexion, progression: 0.42),
  ('151-112770', '151-112803'): (c) => _envoi(c, TypeEnvoi.combine, EtapeEnvoi.horsConnexion, progression: 0.42),
  // 73 — Abandon et sauvegarde.
  ('151-112847', '151-112903'): (c) => _abandon(c, TypeAbandon.memo),
  ('151-112960', '151-113017'): (c) => _abandon(c, TypeAbandon.publication),
  ('151-113115', '151-113174'): (c) => _abandon(c, TypeAbandon.carrousel),
  ('151-113234', '151-113288'): (c) => _abandon(c, TypeAbandon.reel),
  ('151-113389', '151-113441'): (c) => _abandon(c, TypeAbandon.moment),
  ('151-113494', '151-113559'): (c) => _abandon(c, TypeAbandon.combine),
  ('151-113689', '151-113749'): (c) => _abandon(c, TypeAbandon.publication, etat: EtatAbandon.brouillon),
  ('151-113810', '151-113870'): (c) => _abandon(c, TypeAbandon.publication, etat: EtatAbandon.echecBrouillon),
  ('151-113971', '151-114031'): (c) => _abandon(c, TypeAbandon.publication, etat: EtatAbandon.envoi),
  ('151-114092', '151-114143'): (c) => _abandon(c, TypeAbandon.publication, etat: EtatAbandon.sauvegardeLocale),
  ('151-114235', '151-114287'): (c) => _abandon(c, TypeAbandon.publication, etat: EtatAbandon.reprise),
};

AbandonScreen _abandon(bool c, TypeAbandon t, {EtatAbandon etat = EtatAbandon.dialogue}) => AbandonScreen(
      type: t,
      etat: etat,
      media: _f(switch (t) { TypeAbandon.reel => 'abandon_reel', TypeAbandon.moment => 'abandon_moment', _ => 'abandon_photo' }, c),
      texte: t == TypeAbandon.memo ? _memoCourt : _texte,
      avatar: _f('claire40', c),
      nom: 'Claire Martin',
      pseudo: 'claire.photo',
    );

EnvoiScreen _envoi(bool c, TypeEnvoi t, EtapeEnvoi e, {double progression = 0.42}) {
  final reel = t == TypeEnvoi.reel;
  final grand = e == EtapeEnvoi.succes;
  return EnvoiScreen(
    type: t,
    etape: e,
    auteur: 'Claire Martin',
    media: _f('envoi_${reel ? 'reel' : 'photo'}${grand ? 240 : 200}', c),
    partiels: [_f('envoi_partiel1', c), _f('envoi_partiel2', c)],
    legende: reel ? 'Le Douro au petit matin. Une pause avant que la ville s’éveille.' : _texte,
    progression: progression,
  );
}

MomentScreen _moment(bool c, {CalqueMoment calque = CalqueMoment.aucun}) => MomentScreen(fond: _f('moment_photo', c), calque: calque);

ReelApercuScreen _reel(bool c, {EtatReelCreation etat = EtatReelCreation.normal}) => ReelApercuScreen(image: _f('reel_vertical', c), etat: etat);

ReelLegendeScreen _reelLegende(bool c, {bool confirmation = false, Widget? clavier}) => ReelLegendeScreen(
      miniature: _f('reel_mini', c),
      legende: 'Le Douro au petit matin. Une pause avant que la ville s’éveille.',
      confirmation: confirmation,
      clavier: clavier,
      avatar: _f('claire40', c),
      nom: 'Claire Martin',
      pseudo: 'claire.photo',
    );

const _memoCourt = 'Créer, c’est aussi prendre le temps.\n\nCe sont souvent ces détours qui font naître les choses que je préfère.';
const _memoLong = 'Créer, c’est aussi prendre le temps.\n\nCe sont souvent ces détours qui font naître les choses que je préfère.\n\nÀ chaque promenade, je garde une place pour les détails : une porte entrouverte, une façade, une ombre sur les pavés. Rien de spectaculaire, seulement une autre façon de regarder.\n\nAujourd’hui, je laisse mon carnet ouvert.';

MemoScreen _memo(bool c, {String texte = _memoCourt, int caracteres = 118, EtatMemo etat = EtatMemo.normal, bool citation = false, bool miseEnForme = false, bool options = false, Widget? clavier}) => MemoScreen(
      texte: texte,
      caracteres: caracteres,
      etat: etat,
      citation: citation,
      miseEnForme: miseEnForme,
      options: options,
      clavier: clavier,
      avatar: _f('claire40', c),
      nom: 'Claire Martin',
      pseudo: 'claire.photo',
    );

AssistanceScreen _aide(EtatAssistance e) => AssistanceScreen(
      texte: _texte,
      proposition: 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. Entre pavés et façades, j’ai pris le temps de regarder.',
      etat: e,
    );

CollaborateursScreen _collab(bool c, {List<String> selection = const [], String requete = '', EtatCollaborateurs etat = EtatCollaborateurs.pret, bool clavier = false}) => CollaborateursScreen(
      recents: _recents(c).take(2).toList(),
      selection: selection,
      requete: requete,
      etat: etat,
      photo: _f('collab_photo', c),
      clavier: clavier ? Image(image: _f('clavier', c), width: 390, height: 291) : null,
    );

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final e in ecrans.entries) {
    for (final clair in [false, true]) {
      final id = clair ? e.key.$2 : e.key.$1;
      testWidgets('Figma 07A · $id', (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final session = Session(
          BrainetApi(client: MockClient((r) async => http.Response(jsonEncode([]), 200))),
          tokenStore: JetonsTest(),
        )..loading = false;
        await tester.pumpWidget(RepaintBoundary(
          key: const ValueKey('ecran'),
          child: cadreFil(session, e.value(clair), clair: clair, navigation: false),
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
        await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/07A/$id.png'));
      });
    }
  }
}
