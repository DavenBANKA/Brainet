// Captures 390 × 844 de la page Figma « 08A — Profil & activité », sombre et clair.
// Les tuiles de la grille ne sont pas mesurées (masques : défaut du Figma, voir
// figma-exports/08A-profil/ref/LISEZMOI-masques.md).
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/profil/activite.dart';
import 'package:brainet_app/features/profil/contenus.dart';
import 'package:brainet_app/features/profil/menu_profil.dart';
import 'package:brainet_app/features/profil/modifier.dart';
import 'package:brainet_app/features/profil/parametres_apercu.dart';
import 'package:brainet_app/features/profil/personnes.dart';
import 'package:brainet_app/features/profil/profil_screen.dart';
import 'package:brainet_app/ui/icons.dart';
import 'package:brainet_app/ui/social_kit.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fil_figma_test.dart' show cadreFil, JetonsTest;

ImageProvider _img(String nom) => MemoryImage(File('test/figma/fixtures/03A/$nom.png').readAsBytesSync());

final _tuiles = [
  TuileVue(id: '1', image: _img('photo_porto_sombre')),
  const TuileVue(id: '2', format: FormatTuile.memo, extrait: 'À Porto, prendre le temps de se perdre.', auteur: 'camille.martin'),
  TuileVue(id: '3', image: _img('atelier_sombre'), format: FormatTuile.carrousel),
  TuileVue(id: '4', image: _img('video_douro_sombre')),
  TuileVue(id: '5', image: _img('combine_porto_sombre')),
  TuileVue(id: '6', image: _img('lecteur_douro'), format: FormatTuile.video),
];

ProfilVue _camille({
  String bio = 'Balades, images et petits instants du quotidien. Porto, souvent.',
  bool badge = false,
  bool moment = false,
  bool restreint = false,
  int liens = 1,
}) =>
    ProfilVue(
      id: 'camille',
      pseudo: 'camille.martin',
      nom: 'Camille Martin',
      initiales: 'CM',
      publications: 24,
      abonnes: 182,
      abonnements: 214,
      bio: bio,
      infos: 'elle / elle · Porto, Portugal',
      liens: [
        ('camillemartin.fr', 'https://camillemartin.fr'),
        if (liens > 1) ('Portfolio · camillemartin.fr/portfolio', 'https://camillemartin.fr/portfolio'),
        if (liens > 2) ('Carnets · camillemartin.fr/carnets', 'https://camillemartin.fr/carnets'),
      ],
      badge: badge,
      momentActif: moment,
      restreint: restreint,
    );

const _long = 'Photographe et créatrice à Porto. Je collectionne les lumières, les rencontres et les petits moments du quotidien. Découvrez mes carnets de voyage, mes Mémos et mes Combinés.';

ProfilScreen _p(ProfilVue p, {List<TuileVue>? tuiles, EtatProfil etat = EtatProfil.charge, VueProfil vue = VueProfil.normale}) =>
    ProfilScreen(profil: p, tuiles: tuiles ?? _tuiles, etat: etat, vue: vue);

/// Section 88 — Mon profil : (id sombre, id clair) → écran.
final Map<(String, String), Widget Function(bool)> monProfil = {
  ('174-44049', '174-44453'): (_) => _p(_camille()),
  ('268-56226', '268-56349'): (_) => _p(_camille(bio: '')),
  ('268-56472', '268-56600'): (_) => _p(_camille(), tuiles: const []),
  ('268-56728', '268-56852'): (_) => _p(_camille(moment: true)),
  ('268-56976', '268-57101'): (_) => _p(_camille(badge: true)),
  ('268-57226', '268-57349'): (_) => _p(_camille()),
  ('268-57472', '268-57596'): (_) => _p(_camille(liens: 3)),
  ('268-57720', '268-57850'): (_) => _p(_camille(), etat: EtatProfil.chargement),
  ('268-57980', '268-58108'): (_) => _p(_camille(), etat: EtatProfil.erreur),
  ('268-58236', '268-58364'): (_) => _p(_camille(restreint: true)),
  ('268-58492', '268-58615'): (_) => _p(_camille(bio: _long)),
  ('268-58738', '268-58864'): (_) => _p(_camille(), vue: VueProfil.enteteReduit),
  ('268-58990', '268-59118'): (_) => _p(_camille(), vue: VueProfil.avatarAgrandi),
  ('268-59246', '268-59378'): (_) => _p(_camille(liens: 3), vue: VueProfil.liens),
};

ProfilVue _claire(bool clair, {bool badge = false, bool moment = false}) => ProfilVue(
      id: 'claire',
      pseudo: 'claire.photo',
      nom: 'Claire Martin',
      initiales: 'CL',
      avatar: MemoryImage(File('test/figma/fixtures/08A/claire_88_${clair ? 'clair' : 'sombre'}.png').readAsBytesSync()),
      publications: 128,
      abonnes: 2416,
      abonnements: 312,
      bio: 'Photographe · La lumière de Porto et les histoires du quotidien.',
      infos: 'elle / elle · Porto, Portugal',
      liens: const [('clairemartin.photo', 'https://clairemartin.photo')],
      badge: badge,
      momentActif: moment,
    );

ProfilScreen _m(bool c, {Relation relation = Relation.nonSuivi, bool prive = false, bool vousSuit = false, bool message = true, bool badge = false, bool moment = false, List<TuileVue>? tuiles, EtatProfil etat = EtatProfil.charge}) => ProfilScreen(
      membreId: 'claire',
      profil: _claire(c, badge: badge, moment: moment),
      tuiles: tuiles ?? _tuiles,
      etat: etat,
      relation: relation,
      prive: prive,
      vousSuit: vousSuit,
      messageAutorise: message,
    );

/// Section 89 — Profil d'un membre.
final Map<(String, String), Widget Function(bool)> membre = {
  ('174-44863', '174-45268'): (c) => _m(c),
  ('174-45673', '174-45802'): (c) => _m(c, prive: true),
  ('174-45931', '174-46061'): (c) => _m(c, relation: Relation.bloque),
  ('268-59538', '268-59643'): (c) => _m(c, relation: Relation.suivi),
  ('268-59748', '268-59818'): (c) => _m(c, prive: true, relation: Relation.demandeEnvoyee),
  ('268-59888', '268-59994'): (c) => _m(c, vousSuit: true),
  ('268-60100', '268-60206'): (c) => _m(c, vousSuit: true, relation: Relation.suivi),
  ('268-60312', '268-60421'): (c) => _m(c, etat: EtatProfil.indisponible),
  ('268-60530', '268-60636'): (c) => _m(c, moment: true),
  ('268-60742', '268-60849'): (c) => _m(c, badge: true),
  ('268-60956', '268-61061'): (c) => _m(c),
  ('268-61166', '268-61313'): (c) => _m(c, message: false),
  ('268-61460', '268-61572'): (c) => _m(c, etat: EtatProfil.chargement),
  ('268-61684', '268-61794'): (c) => _m(c, etat: EtatProfil.erreur),
  ('268-61904', '268-62029'): (c) => _m(c, tuiles: const []),
};

ImageProvider _f08(String nom, bool c) => MemoryImage(File('test/figma/fixtures/08A/${nom}_${c ? 'clair' : 'sombre'}.png').readAsBytesSync());

List<TuileVue> _neuf() => [..._tuiles, TuileVue(id: '7', image: _img('atelier_sombre')), TuileVue(id: '8', image: _img('photo_porto_sombre')), TuileVue(id: '9', image: _img('lecteur_douro'), format: FormatTuile.carrousel)];

ContenusProfil _c(
  bool c, {
  OngletProfil onglet = OngletProfil.publications,
  bool encadre = false,
  EtatContenus etat = EtatContenus.charge,
  bool vide = false,
  bool membre = false,
  String? epingle,
  bool neuf = false,
}) {
  const vues = ['1,2 k', '986', '24,8 k'];
  final p = _camille();
  return ContenusProfil(
    profil: membre ? ProfilVue(id: 'claire', pseudo: 'claire.photo', nom: p.nom, initiales: 'CM', publications: 24, abonnes: 182) : p,
    membre: membre,
    onglet: onglet,
    encadre: encadre,
    etat: etat,
    epingle: epingle,
    tuiles: vide ? const [] : (neuf ? _neuf() : _tuiles),
    identifications: vide ? const [] : _neuf(),
    reels: vide ? const [] : [for (var i = 0; i < 9; i++) ReelTuileVue(id: 'r$i', image: _f08('reel$i', c), vues: vues[i % 3])],
    combines: vide
        ? const []
        : [
            CombineCarteVue(id: 'c0', titre: 'Porto, au fil des ruelles', parties: 3, couverture: _f08('combine0', c)),
            CombineCarteVue(id: 'c1', titre: 'Carnet de lumière', parties: 4, couverture: _f08('combine1', c)),
            CombineCarteVue(id: 'c2', titre: 'Un matin au bord du Douro', parties: 5, couverture: _f08('combine2', c)),
          ],
  );
}

/// Section 90 — Contenus du profil.
final Map<(String, String), Widget Function(bool)> contenus = {
  ('174-46197', '174-46878'): (c) => _c(c, neuf: true),
  ('268-62184', '268-62328'): (c) => _c(c, onglet: OngletProfil.reels, encadre: true),
  ('268-62472', '268-62598'): (c) => _c(c, onglet: OngletProfil.combines, encadre: true),
  ('268-62724', '268-62839'): (c) => _c(c, onglet: OngletProfil.identifications, encadre: true),
  ('268-62954', '268-63075'): (c) => _c(c, etat: EtatContenus.gestionIdentification),
  ('268-63196', '268-63315'): (c) => _c(c, encadre: true, vide: true),
  ('268-63434', '268-63553'): (c) => _c(c, onglet: OngletProfil.reels, encadre: true, vide: true),
  ('268-63672', '268-63791'): (c) => _c(c, onglet: OngletProfil.combines, encadre: true, vide: true),
  ('268-63910', '268-64027'): (c) => _c(c, onglet: OngletProfil.identifications, encadre: true, vide: true),
  ('268-64144', '268-64261'): (c) => _c(c, encadre: true, vide: true, membre: true),
  ('268-64378', '268-64495'): (c) => _c(c, onglet: OngletProfil.reels, encadre: true, vide: true, membre: true),
  ('268-64612', '268-64729'): (c) => _c(c, onglet: OngletProfil.combines, encadre: true, vide: true, membre: true),
  ('268-64846', '268-64963'): (c) => _c(c, onglet: OngletProfil.identifications, encadre: true, vide: true, membre: true),
  ('268-65080', '268-65200'): (c) => _c(c, etat: EtatContenus.chargement),
  ('268-65320', '268-65435'): (c) => _c(c, etat: EtatContenus.pagination, neuf: true),
  ('268-65550', '268-65669'): (c) => _c(c, etat: EtatContenus.erreur),
  ('268-65788', '268-65906'): (c) => _c(c, etat: EtatContenus.indisponible),
  ('268-66024', '268-66140'): (c) => _c(c, epingle: '1', neuf: true),
};

List<PersonneVue> _gens(bool c, {required bool abonnements}) => [
      PersonneVue(id: 'claire', nom: 'Claire Martin', pseudo: 'claire.photo', avatar: _f08('claire_40', c), officiel: true, contexte: 'Vous suit', suivi: SuiviLigne.abonne),
      PersonneVue(id: 'ama', nom: 'Ama Mensah', pseudo: 'ama.creative', initiales: 'AM', contexte: abonnements ? '' : 'Vous suit', suivi: abonnements ? SuiviLigne.abonne : SuiviLigne.suivre),
      PersonneVue(id: 'koffi', nom: 'Koffi Agbeko', pseudo: 'koffi.images', initiales: 'KA', contexte: abonnements ? '' : 'Suivi par Claire', suivi: SuiviLigne.abonne),
      PersonneVue(id: 'sena', nom: 'Sena Dossou', pseudo: 'sena.design', initiales: 'SD', suivi: abonnements ? SuiviLigne.demande : SuiviLigne.demander),
      PersonneVue(id: 'yao', nom: 'Yao Kossi', pseudo: 'yao.kossi', initiales: 'YK', suivi: abonnements ? SuiviLigne.abonne : SuiviLigne.demande),
      PersonneVue(id: 'abla', nom: 'Abla Adjei', pseudo: 'abla.art', initiales: 'AA', contexte: abonnements ? '' : 'Vous suit', suivi: abonnements ? SuiviLigne.abonne : SuiviLigne.suivre),
      PersonneVue(id: 'dela', nom: 'Dela Wilson', pseudo: 'dela.wilson', initiales: 'DW', suivi: SuiviLigne.abonne),
    ];

Widget _l(
  bool c,
  bool ab, {
  EtatListe etat = EtatListe.charge,
  int? lignes,
  bool vide = false,
  String recherche = '',
  FeuilleListe feuille = FeuilleListe.aucune,
  String? confirmation,
  bool sansAma = false,
}) {
  var g = _gens(c, abonnements: ab);
  if (sansAma) g = g.where((p) => p.id != 'claire').toList();
  if (lignes != null) g = g.take(lignes).toList();
  final liste = ListePersonnes(
    abonnements: ab,
    total: ab ? 214 : 182,
    personnes: vide ? const [] : g,
    etat: etat,
    recherche: recherche,
    feuille: feuille,
    cible: 'ama.crea',
    confirmation: confirmation,
  );
  if (recherche.isEmpty || vide) return liste;
  return Builder(
    builder: (context) => Stack(children: [
      MediaQuery(data: MediaQuery.of(context).copyWith(viewInsets: const EdgeInsets.only(bottom: 324)), child: liste),
      Positioned(left: 0, right: 0, bottom: 0, child: Image(image: _f08('clavier_azerty', c), width: 390, height: 324)),
    ]),
  );
}

/// Sections 91 (abonnés) et 92 (abonnements) : écrans sans barre du bas.
final Map<(String, String), Widget Function(bool)> listes = {
  ('174-47565', '174-47733'): (c) => _l(c, false),
  ('268-80480', '268-80608'): (c) => _l(c, false, recherche: 'Ama', lignes: 2),
  ('268-80736', '268-80800'): (c) => _l(c, false, recherche: 'Zzz', vide: true),
  ('268-80864', '268-80927'): (c) => _l(c, false, vide: true),
  ('268-80990', '268-81058'): (c) => _l(c, false, etat: EtatListe.chargement),
  ('268-81126', '268-81188'): (c) => _l(c, false, etat: EtatListe.pagination, lignes: 5),
  ('268-81250', '268-81316'): (c) => _l(c, false, etat: EtatListe.erreur),
  ('268-81382', '268-81445'): (c) => _l(c, false, etat: EtatListe.inaccessible),
  ('268-81508', '268-81572'): (c) => _l(c, false, etat: EtatListe.masquee),
  ('268-81636', '268-81793'): (c) => _l(c, false, feuille: FeuilleListe.menu),
  ('268-81950', '268-82019'): (c) => _l(c, false, feuille: FeuilleListe.confirmationRetrait),
  ('268-82088', '268-82150'): (c) => _l(c, false, sansAma: true, confirmation: '@ama.crea a été retiré de vos abonnés.'),
  ('268-82212', '268-82281'): (c) => _l(c, false, feuille: FeuilleListe.echecRetrait),
  ('174-47907', '174-48075'): (c) => _l(c, true),
  ('268-82376', '268-82504'): (c) => _l(c, true, recherche: 'Ama', lignes: 2),
  ('268-82632', '268-82696'): (c) => _l(c, true, recherche: 'Zzz', vide: true),
  ('268-82760', '268-82823'): (c) => _l(c, true, vide: true),
  ('268-82886', '268-82954'): (c) => _l(c, true, etat: EtatListe.chargement),
  ('268-83022', '268-83084'): (c) => _l(c, true, etat: EtatListe.pagination, lignes: 5),
  ('268-83146', '268-83212'): (c) => _l(c, true, etat: EtatListe.erreur),
  ('268-83278', '268-83439'): (c) => _l(c, true, feuille: FeuilleListe.menu),
  ('268-83600', '268-83669'): (c) => _l(c, true, feuille: FeuilleListe.confirmationNePlusSuivre),
  ('268-83738', '268-83800'): (c) => _l(c, true, sansAma: true, confirmation: 'Vous ne suivez plus @ama.crea.'),
  ('268-83862', '268-83931'): (c) => _l(c, true, feuille: FeuilleListe.sourdinePublications),
  ('268-84000', '268-84069'): (c) => _l(c, true, feuille: FeuilleListe.sourdineMoments),
};

Widget _mod(
  bool c, {
  bool modifie = false,
  bool clavier = false,
  VueModif vue = VueModif.formulaire,
  EnvoiModif envoi = EnvoiModif.aucun,
  FeuilleModif feuille = FeuilleModif.aucune,
  String? pseudo,
  EtatPseudo? etat,
  String nomLien = '',
  String adresse = '',
  bool invalide = false,
}) {
  final ecran = ModifierProfil(
    profil: ProfilVue(
      id: 'camille',
      pseudo: 'camille.martin',
      nom: 'Camille Martin',
      initiales: 'CM',
      publications: 24,
      abonnes: 182,
      abonnements: 214,
      bio: 'Balades, images et petits instants du quotidien. Porto, souvent.',
      infos: 'elle / elle · Porto, Portugal',
      liens: const [
        ('Portfolio · camillemartin.fr', 'https://camillemartin.fr'),
        ('Carnets · camillemartin.fr/carnets', 'https://camillemartin.fr/carnets'),
        ('Photographies · camillemartin.fr/photos', 'https://camillemartin.fr/photos'),
      ],
    ),
    modifie: modifie,
    vue: vue,
    envoi: envoi,
    feuille: feuille,
    pseudo: pseudo,
    etatPseudo: etat,
    lienNom: nomLien,
    lienAdresse: adresse,
    lienInvalide: invalide,
  );
  if (!clavier) return ecran;
  return Builder(
    builder: (context) => Stack(children: [
      MediaQuery(data: MediaQuery.of(context).copyWith(viewInsets: const EdgeInsets.only(bottom: 324)), child: ecran),
      Positioned(left: 0, right: 0, bottom: 0, child: Image(image: _f08('clavier_modif', c), width: 390, height: 324)),
    ]),
  );
}

/// Section 93 — Modifier le profil (sans barre du bas).
final Map<(String, String), Widget Function(bool)> modifier = {
  ('174-48249', '174-48327'): (c) => _mod(c),
  ('268-84162', '268-84206'): (c) => _mod(c, modifie: true),
  ('268-84250', '268-84361'): (c) => _mod(c, modifie: true, clavier: true),
  ('268-84472', '268-84517'): (c) => _mod(c, modifie: true, envoi: EnvoiModif.enCours),
  ('268-84562', '268-84611'): (c) => _mod(c, vue: VueModif.succes),
  ('268-84660', '268-84707'): (c) => _mod(c, modifie: true, envoi: EnvoiModif.echec),
  ('268-84754', '268-84799'): (c) => _mod(c, modifie: true, envoi: EnvoiModif.televersement),
  ('268-84844', '268-84899'): (c) => _mod(c, modifie: true, feuille: FeuilleModif.menuPhoto),
  ('268-84954', '268-85005'): (c) => _mod(c, modifie: true, vue: VueModif.permissionCamera),
  ('268-85056', '268-85107'): (c) => _mod(c, modifie: true, vue: VueModif.permissionGalerie),
  ('268-85158', '268-85209'): (c) => _mod(c, modifie: true, vue: VueModif.permissionRefusee),
  ('268-85260', '268-85313'): (c) => _mod(c, modifie: true, vue: VueModif.recadrage),
  ('268-85366', '268-85415'): (c) => _mod(c, modifie: true, vue: VueModif.photo),
  ('268-85464', '268-85516'): (c) => _mod(c, modifie: true, feuille: FeuilleModif.supprimerPhoto),
  ('268-85568', '268-85618'): (c) => _mod(c, modifie: true, vue: VueModif.pseudo, etat: EtatPseudo.disponible),
  ('268-85668', '268-85718'): (c) => _mod(c, modifie: true, vue: VueModif.pseudo, pseudo: 'claire.photo', etat: EtatPseudo.indisponible),
  ('268-85768', '268-85818'): (c) => _mod(c, modifie: true, vue: VueModif.pseudo, etat: EtatPseudo.verification),
  ('268-85868', '268-85918'): (c) => _mod(c, modifie: true, vue: VueModif.pseudo, pseudo: 'camille martin!', etat: EtatPseudo.invalide),
  ('268-85968', '268-86018'): (c) => _mod(c, modifie: true, feuille: FeuilleModif.frequencePseudo),
  ('268-86068', '268-86137'): (c) => _mod(c, modifie: true, vue: VueModif.apercu),
  ('268-86206', '268-86263'): (c) => _mod(c, modifie: true, vue: VueModif.liens),
  ('268-86320', '268-86443'): (c) => _mod(c, modifie: true, vue: VueModif.ajoutLien, nomLien: 'Portfolio', adresse: 'https://camillemartin.fr', clavier: true),
  ('268-86566', '268-86623'): (c) => _mod(c, modifie: true, vue: VueModif.reordonner),
  ('268-86680', '268-86737'): (c) => _mod(c, modifie: true, vue: VueModif.ajoutLien, nomLien: 'Portfolio', adresse: 'portfolio sans adresse', invalide: true),
  ('268-86794', '268-86845'): (c) => _mod(c, modifie: true, feuille: FeuilleModif.abandon),
};

Widget _menu(bool c, EtapeMenu etape, {String fond = 'abonne', bool clavier = false, String precisions = ''}) {
  final ProfilScreen derriere = switch (fond) {
    'moi' => _p(_camille()),
    'prive' => _m(c, prive: true),
    'bloque' => _m(c, relation: Relation.bloque),
    _ => _m(c, relation: Relation.suivi),
  };
  final menu = MenuProfil(pseudo: fond == 'moi' ? 'camille.martin' : 'claire.photo', etape: etape, precisions: precisions);
  return Builder(
    builder: (context) => Stack(children: [
      derriere,
      MediaQuery(
        data: MediaQuery.of(context).copyWith(viewInsets: EdgeInsets.only(bottom: clavier ? 324 : 0)),
        child: menu,
      ),
      if (clavier) Positioned(left: 0, right: 0, bottom: 0, child: Image(image: _f08('clavier_signalement', c), width: 390, height: 324)),
    ]),
  );
}

/// Section 94 — Menu du profil (profil d'arrière-plan sans barre du bas).
final Map<(String, String), Widget Function(bool)> menus = {
  ('174-48411', '174-48814'): (c) => _menu(c, EtapeMenu.compact, fond: 'abonne'),
  ('328-12696', '328-12832'): (c) => _menu(c, EtapeMenu.moi, fond: 'moi'),
  ('328-12968', '328-13104'): (c) => _menu(c, EtapeMenu.prive, fond: 'prive'),
  ('328-13240', '328-13372'): (c) => _menu(c, EtapeMenu.confirmationBlocage, fond: 'abonne'),
  ('328-13504', '328-13639'): (c) => _menu(c, EtapeMenu.bloque, fond: 'bloque'),
  ('328-13774', '328-13906'): (c) => _menu(c, EtapeMenu.confirmationDeblocage, fond: 'abonne'),
  ('328-14038', '328-14168'): (c) => _menu(c, EtapeMenu.lienCopie, fond: 'abonne'),
  ('328-14298', '328-14435'): (c) => _menu(c, EtapeMenu.partage, fond: 'abonne'),
  ('328-14572', '328-14707'): (c) => _menu(c, EtapeMenu.sourdinePublications, fond: 'abonne'),
  ('328-14842', '328-14977'): (c) => _menu(c, EtapeMenu.sourdineMoments, fond: 'abonne'),
  ('328-15112', '328-15240'): (c) => _menu(c, EtapeMenu.enCours, fond: 'abonne'),
  ('328-15368', '328-15498'): (c) => _menu(c, EtapeMenu.confirme, fond: 'abonne'),
  ('328-15628', '328-15760'): (c) => _menu(c, EtapeMenu.echec, fond: 'abonne'),
  ('328-15892', '328-16034'): (c) => _menu(c, EtapeMenu.motifs, fond: 'abonne'),
  ('328-16176', '328-16311'): (c) => _menu(c, EtapeMenu.precisions, fond: 'abonne'),
  ('328-16446', '328-16646'): (c) => _menu(c, EtapeMenu.precisions, fond: 'abonne', clavier: true, precisions: 'Ce compte utilise mon nom et ma photo.'),
  ('328-16846', '328-16974'): (c) => _menu(c, EtapeMenu.envoiSignalement, fond: 'abonne'),
  ('328-17102', '328-17232'): (c) => _menu(c, EtapeMenu.signalementRecu, fond: 'abonne'),
  ('328-17362', '328-17497'): (c) => _menu(c, EtapeMenu.echecSignalement, fond: 'abonne', precisions: 'Ce compte utilise mon nom et ma photo.'),
  ('328-17632', '328-17764'): (c) => _menu(c, EtapeMenu.confirmationNePlusSuivre, fond: 'abonne'),
  ('328-17896', '328-18026'): (c) => _menu(c, EtapeMenu.nePlusSuivreConfirme, fond: 'prive'),
};

/// Section 95 — Accès Paramètres.
final Map<(String, String), Widget Function(bool)> parametres = {
  ('174-49223', '174-49627'): (_) => _p(_camille()),
  ('174-50031', '174-50113'): (_) => const ApercuParametres(),
  ('174-55236', '174-55620'): (_) => _p(_camille(), vue: VueProfil.defile),
  ('174-56004', '174-56039'): (_) => const ApercuParametres(etat: EtatParametres.chargement),
  ('174-56074', '174-56107'): (_) => const ApercuParametres(etat: EtatParametres.erreur),
};
const _sansBarre = {('174-50031', '174-50113'), ('174-56004', '174-56039'), ('174-56074', '174-56107')};

ImageProvider _act(String nom, bool c) => _f08(nom, c);

/// Section 96 — Activité et notifications (données générées depuis les nœuds Figma : /home/claude/gen/activite.py).
final Map<(String, String), Widget Function(bool)> activite = {
  ('174-50201', '174-50381'): (c) => ActiviteScreen(variante: VarianteActivite.liste, filtres: const ["Tout", "Interactions", "Abonnements"], filtre: 'Tout', blocs: [
      BlocActivite.periode('Aujourd’hui'),
      BlocActivite.notif(NotifVue(texte: 'Ama a aimé votre publication.', initiales: 'AM', badge: '✓ Badge Brainet actif', temps: '2 min', nonLu: true, actions: [('Ouvrir publication', false)], vignette: _act('act_0_1', c))),
      BlocActivite.notif(NotifVue(texte: 'Koffi a commenté votre Reel.', initiales: 'KO', temps: '8 min', nonLu: true, actions: [('Voir commentaire', false)], vignette: _act('act_0_2', c))),
      BlocActivite.notif(NotifVue(texte: 'Sena a répondu à votre commentaire.', initiales: 'SE', temps: '12 min', nonLu: true, actions: [('Voir commentaire', false)])),
      BlocActivite.notif(NotifVue(texte: 'Yao a republié votre publication.', initiales: 'YA', temps: '25 min', nonLu: true, actions: [('Ouvrir publication', false)], vignette: _act('act_0_4', c))),
      BlocActivite.notif(NotifVue(texte: 'Abla a aimé une partie de votre Combiné.', initiales: 'AB', temps: '46 min', nonLu: true, actions: [('Ouvrir Combiné', false)], vignette: _act('act_0_5', c))),
    ]),
  ('174-50561', '174-50683'): (c) => ActiviteScreen(variante: VarianteActivite.liste, filtres: const ["Tout", "Interactions", "Abonnements"], filtre: 'Abonnements', blocs: [
      BlocActivite.periode('Aujourd’hui'),
      BlocActivite.notif(NotifVue(texte: 'Dela a commencé à vous suivre.', initiales: 'DE', temps: '1 h', nonLu: true, actions: [('Suivre', false)])),
      BlocActivite.notif(NotifVue(texte: 'Votre demande de suivi a été acceptée.', initiales: 'CL', temps: '2 h', nonLu: true, actions: [('Voir profil', false)])),
      BlocActivite.notif(NotifVue(texte: 'Akouvi souhaite vous suivre.', initiales: 'AK', temps: '3 h', nonLu: true, actions: [('Accepter', true), ('Refuser', false)])),
    ]),
  ('174-50805', '174-50958'): (c) => ActiviteScreen(variante: VarianteActivite.liste, filtres: const ["Abonnements", "Mentions", "Communautés"], filtre: 'Mentions', blocs: [
      BlocActivite.periode('Aujourd’hui'),
      BlocActivite.notif(NotifVue(texte: 'Vous avez été mentionné dans une publication.', initiales: 'AM', temps: '4 h', nonLu: true, actions: [('Ouvrir publication', false)], vignette: _act('act_2_1', c))),
      BlocActivite.notif(NotifVue(texte: 'Vous avez été identifié sur une photo.', initiales: 'KO', temps: '5 h', nonLu: true, actions: [('Ouvrir publication', false)], vignette: _act('act_2_2', c))),
      BlocActivite.notif(NotifVue(texte: 'Une invitation à collaborer vous a été envoyée.', initiales: 'SE', temps: '6 h', nonLu: true, actions: [('Accepter', true), ('Refuser', false)])),
      BlocActivite.notif(NotifVue(texte: 'Votre collaboration a été acceptée.', initiales: 'AB', temps: 'Hier', nonLu: true, actions: [('Ouvrir Combiné', false)], vignette: _act('act_2_4', c))),
    ]),
  ('174-51111', '174-51206'): (c) => ActiviteScreen(variante: VarianteActivite.liste, filtres: const ["Abonnements", "Mentions", "Communautés"], filtre: 'Communautés', blocs: [
      BlocActivite.periode('Aujourd’hui'),
      BlocActivite.notif(NotifVue(texte: 'Vous avez été ajouté au groupe Créateurs de Lomé.', icone: BrainetIcons.personnes, temps: '2 h', nonLu: true, actions: [('Voir groupe', false)])),
      BlocActivite.notif(NotifVue(texte: 'Une invitation à rejoindre un groupe vous a été envoyée.', icone: BrainetIcons.personnes, temps: '4 h', nonLu: true, actions: [('Accepter', true), ('Refuser', false)])),
      BlocActivite.notif(NotifVue(texte: 'Votre demande d’adhésion a été acceptée.', icone: BrainetIcons.personnes, temps: 'Hier', nonLu: true, actions: [('Voir communauté', false)])),
      BlocActivite.notif(NotifVue(texte: 'Une nouvelle publication a été épinglée.', icone: BrainetIcons.epingle, temps: 'Hier', nonLu: true, actions: [('Ouvrir publication', false)], vignette: _act('act_3_4', c))),
      BlocActivite.notif(NotifVue(texte: 'Votre publication a été approuvée.', icone: BrainetIcons.cercleCoche, temps: 'Hier', nonLu: true, actions: [('Ouvrir publication', false)], vignette: _act('act_3_5', c))),
    ]),
  ('174-51301', '174-51358'): (c) => ActiviteScreen(variante: VarianteActivite.liste, filtres: const ["Tout", "Interactions", "Abonnements"], filtre: 'Tout', blocs: [
      BlocActivite.periode('Aujourd’hui'),
      BlocActivite.notif(NotifVue(texte: 'Votre badge Brainet est maintenant actif.', icone: BrainetIcons.badgeCoche, temps: 'Aujourd’hui', nonLu: true, actions: [('Voir badge', false)])),
      BlocActivite.notif(NotifVue(texte: 'Votre filleul a été validé. Votre réduction de 10 % est disponible.', icone: BrainetIcons.cadeau, temps: 'Hier', nonLu: true, actions: [('Voir parrainage', false)])),
    ]),
  ('174-51415', '174-51472'): (c) => ActiviteScreen(variante: VarianteActivite.liste, filtres: const ["Tout", "Interactions", "Abonnements"], filtre: 'Tout', blocs: [
      BlocActivite.periode('Sécurité de votre compte'),
      BlocActivite.notif(NotifVue(texte: 'Nouvelle connexion détectée.', icone: BrainetIcons.bouclier, temps: 'Aujourd’hui · 09:12', nonLu: true, actions: [('Vérifier la connexion', false)])),
      BlocActivite.notif(NotifVue(texte: 'Votre mot de passe a été modifié.', icone: BrainetIcons.cle, temps: 'Hier · 18:40', nonLu: true, actions: [('Voir sécurité', false)])),
    ]),
  ('328-92586', '328-92754'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Tout', blocs: [
      BlocActivite.notif(NotifVue(texte: 'Ama a aimé votre publication.', initiales: 'AM', temps: '2 min', etat: 'Non lue', nonLu: true)),
      BlocActivite.actions([('Ouvrir la publication', false)]),
      BlocActivite.notif(NotifVue(texte: 'Dela a commencé à vous suivre.', initiales: 'AM', temps: '1 h', etat: 'Non lue', nonLu: true)),
      BlocActivite.actions([('Suivre', false)]),
      BlocActivite.notif(NotifVue(texte: 'Akouvi souhaite vous suivre.', initiales: 'AM', temps: '3 h', etat: 'Décision requise', nonLu: true)),
      BlocActivite.actions([('Accepter', false), ('Refuser', false)]),
    ]),
  ('328-92913', '328-93070'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Interactions', blocs: [
      BlocActivite.notif(NotifVue(texte: 'Ama a aimé votre publication.', initiales: 'AM', temps: '2 min', etat: 'Non lue', nonLu: true)),
      BlocActivite.actions([('Ouvrir la publication', false)]),
      BlocActivite.notif(NotifVue(texte: 'Koffi a commenté votre Reel.', initiales: 'AM', temps: '8 min', etat: 'Non lue', nonLu: true)),
      BlocActivite.actions([('Voir le commentaire', false)]),
      BlocActivite.notif(NotifVue(texte: 'Abla a aimé une partie de votre Combiné.', initiales: 'AM', temps: '46 min', etat: 'Non lue', nonLu: true)),
      BlocActivite.actions([('Ouvrir la partie', false)]),
    ]),
  ('328-93227', '328-93357'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Tout', blocs: [
      BlocActivite.texte('Toutes vos notifications ont été marquées comme lues.', titre: false),
      BlocActivite.notif(NotifVue(texte: 'Ama a aimé votre publication.', initiales: 'AM', temps: '2 min', etat: 'Lue')),
      BlocActivite.notif(NotifVue(texte: 'Dela a commencé à vous suivre.', initiales: 'AM', temps: '1 h', etat: 'Lue')),
    ]),
  ('328-93487', '328-93591'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Tout', blocs: [
      const BlocActivite.squelette(),
      const BlocActivite.squelette(),
      const BlocActivite.squelette(),
      const BlocActivite.squelette(),
      BlocActivite.texte('Chargement de votre activité…', titre: false),
    ]),
  ('328-93695', '328-93831'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Tout', blocs: [
      BlocActivite.texte('Chargement des activités précédentes…', titre: false),
      BlocActivite.notif(NotifVue(texte: 'Yao a republié votre publication.', initiales: 'AM', temps: 'Hier', etat: 'Lue')),
      BlocActivite.actions([('Ouvrir la publication', false)]),
      BlocActivite.notif(NotifVue(texte: 'Votre collaboration a été acceptée.', initiales: 'AM', temps: 'Hier', etat: 'Lue')),
      BlocActivite.actions([('Ouvrir le Combiné', false)]),
    ]),
  ('328-93967', '328-94062'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Tout', blocs: [
      BlocActivite.texte('Impossible de charger l’activité', titre: true),
      BlocActivite.texte('Vérifiez votre connexion et réessayez.', titre: false),
      BlocActivite.actions([('Réessayer', true)]),
    ]),
  ('328-94157', '328-94251'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Tout', blocs: [
      BlocActivite.vide('Aucune nouvelle activité', 'Les interactions avec votre compte apparaîtront ici.'),
    ]),
  ('328-94345', '328-94480'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Interactions', blocs: [
      BlocActivite.notif(NotifVue(texte: 'Ama et 12 autres personnes ont aimé votre publication.', initiales: 'AM', temps: 'Il y a 5 min', etat: 'Non lue', nonLu: true)),
      BlocActivite.actions([('Ouvrir la publication', false)]),
      BlocActivite.notif(NotifVue(texte: 'Koffi a commenté votre Reel.', initiales: 'AM', temps: 'Il y a 8 min', etat: 'Non lue', nonLu: true)),
      BlocActivite.actions([('Voir le commentaire', false)]),
    ]),
  ('328-94615', '328-94710'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Tout', blocs: [
      BlocActivite.texte('Ce contenu n’est plus disponible.', titre: true),
      BlocActivite.texte('La notification reste dans votre activité.', titre: false),
      BlocActivite.actions([('Retour à l’activité', true)]),
    ]),
  ('328-94805', '328-94937'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Abonnements', blocs: [
      BlocActivite.notif(NotifVue(texte: 'Akouvi souhaite vous suivre.', initiales: 'AM', temps: '3 h', etat: 'Demande acceptée')),
      BlocActivite.notif(NotifVue(texte: 'Dela a commencé à vous suivre.', initiales: 'AM', temps: '1 h', etat: 'Lue')),
      BlocActivite.actions([('Suivre', false)]),
    ]),
  ('328-95069', '328-95179'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Abonnements', blocs: [
      BlocActivite.notif(NotifVue(texte: 'Akouvi souhaite vous suivre.', initiales: 'AM', temps: '3 h', etat: 'Demande refusée')),
    ]),
  ('328-95289', '328-95402'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Mentions', blocs: [
      BlocActivite.notif(NotifVue(texte: 'Une invitation à collaborer vous a été envoyée.', initiales: 'AM', temps: '6 h', etat: 'Collaboration acceptée')),
      BlocActivite.actions([('Ouvrir la publication', false)]),
    ]),
  ('328-95515', '328-95625'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Mentions', blocs: [
      BlocActivite.notif(NotifVue(texte: 'Une invitation à collaborer vous a été envoyée.', initiales: 'AM', temps: '6 h', etat: 'Invitation refusée')),
    ]),
  ('328-95735', '328-95846'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Tout', blocs: [
      BlocActivite.texte('Mise à jour en cours. Vos notifications ne sont pas encore marquées comme lues.', titre: false),
      BlocActivite.notif(NotifVue(texte: 'Ama a aimé votre publication.', initiales: 'AM', temps: '2 min', etat: 'Non lue', nonLu: true)),
    ]),
  ('328-95957', '328-96074'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Abonnements', blocs: [
      BlocActivite.texte('L’action n’a pas abouti', titre: true),
      BlocActivite.texte('La demande n’a pas été acceptée. L’état précédent est conservé.', titre: false),
      BlocActivite.notif(NotifVue(texte: 'Akouvi souhaite vous suivre.', initiales: 'AM', temps: '3 h', etat: 'Décision requise', nonLu: true)),
      BlocActivite.actions([('Réessayer', false), ('Refuser', false)]),
    ]),
  ('328-96191', '328-96329'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Mentions', blocs: [
      BlocActivite.texte('Vous avez été mentionné dans une publication.', titre: false),
      BlocActivite.notif(NotifVue(texte: 'Vous avez été identifié sur une photo.', initiales: 'AM', temps: '5 h', etat: 'Lue')),
      BlocActivite.actions([('Ouvrir la publication', false)]),
      BlocActivite.notif(NotifVue(texte: 'Une invitation à collaborer vous a été envoyée.', initiales: 'AM', temps: '6 h', etat: 'Décision requise', nonLu: true)),
      BlocActivite.actions([('Accepter', false), ('Refuser', false)]),
    ]),
  ('328-96467', '328-96580'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Abonnements', blocs: [
      BlocActivite.notif(NotifVue(texte: 'Dela a commencé à vous suivre.', initiales: 'AM', temps: '1 h', etat: 'Vous suivez Dela')),
      BlocActivite.actions([('Voir le profil', false)]),
    ]),
  ('328-96693', '328-96803'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Abonnements', blocs: [
      BlocActivite.notif(NotifVue(texte: 'Akouvi souhaite vous suivre.', initiales: 'AM', temps: '3 h', etat: 'Acceptation en cours — non confirmée')),
    ]),
  ('328-96913', '328-97023'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Mentions', blocs: [
      BlocActivite.notif(NotifVue(texte: 'Une invitation à collaborer vous a été envoyée.', initiales: 'AM', temps: '6 h', etat: 'Acceptation en cours — non confirmée')),
    ]),
  ('328-97133', '328-97246'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Communautés', blocs: [
      BlocActivite.notif(NotifVue(texte: 'Une invitation à rejoindre un groupe vous a été envoyée.', initiales: 'AM', temps: '4 h', etat: 'Invitation acceptée')),
      BlocActivite.actions([('Voir le groupe', false)]),
    ]),
  ('328-97359', '328-97469'): (c) => ActiviteScreen(variante: VarianteActivite.cartes, filtres: const ["Tout", "Interactions", "Abonnements", "Mentions", "Communautés"], filtre: 'Communautés', blocs: [
      BlocActivite.notif(NotifVue(texte: 'Une invitation à rejoindre un groupe vous a été envoyée.', initiales: 'AM', temps: '4 h', etat: 'Invitation refusée')),
    ]),
};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final e in {...monProfil, ...membre, ...contenus, ...listes, ...modifier, ...menus, ...parametres, ...activite}.entries) {
    for (final (id, clair) in [(e.key.$1, false), (e.key.$2, true)]) {
      testWidgets('Figma 08A · $id', (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final session = Session(
          BrainetApi(client: MockClient((r) async => http.Response(jsonEncode([]), 200))),
          tokenStore: JetonsTest(),
        )..loading = false;
        await tester.pumpWidget(RepaintBoundary(
          key: const ValueKey('ecran'),
          child: cadreFil(session, e.value(clair), clair: clair, actif: Destination.profil, navigation: !listes.containsKey(e.key) && !modifier.containsKey(e.key) && !menus.containsKey(e.key) && !_sansBarre.contains(e.key) && !activite.containsKey(e.key)),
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
        await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/08A/$id.png'));
      });
    }
  }
}
