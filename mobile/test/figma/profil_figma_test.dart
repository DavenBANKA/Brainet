// Captures 390 × 844 de la page Figma « 08A — Profil & activité », sombre et clair.
// Les tuiles de la grille ne sont pas mesurées (masques : défaut du Figma, voir
// figma-exports/08A-profil/ref/LISEZMOI-masques.md).
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/profil/profil_screen.dart';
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

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final e in {...monProfil, ...membre}.entries) {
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
          child: cadreFil(session, e.value(clair), clair: clair, actif: Destination.profil),
        ));
        await tester.runAsync(() async {
          final ctx = tester.element(find.byType(Scaffold).first);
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
