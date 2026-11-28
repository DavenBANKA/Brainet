// Captures 390 × 844 de la page Figma « 03B — Explorer », sombre et clair.
// Les tuiles « Photo » des grilles ne sont pas mesurées (masques : défaut du
// Figma, voir figma-exports/03B-explorer/ref/LISEZMOI-masques.md). Les médias
// des autres tuiles et le clavier sont découpés dans les références
// (tool/figma/extraire_tuiles_explorer.py).
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/explorer/explorer_screen.dart';
import 'package:brainet_app/features/profil/profil_screen.dart' show FormatTuile, TuileVue;
import 'package:brainet_app/ui/social_kit.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fil_figma_test.dart' show cadreFil, JetonsTest;

ImageProvider _f(String nom, bool clair) => MemoryImage(File('test/figma/fixtures/03B/${nom}_${clair ? 'clair' : 'sombre'}.png').readAsBytesSync());

TuileVue _p(bool c, {bool haute = false}) => TuileVue(id: 'p', image: _f('7344f8d013_128', c), haute: haute);
TuileVue _v(bool c, String img) => TuileVue(id: 'v', image: _f('${img}_128', c), format: FormatTuile.video);
TuileVue _car(bool c, String img) => TuileVue(id: 'c', image: _f('${img}_128', c), format: FormatTuile.carrousel);
TuileVue _comb(bool c) => TuileVue(id: 'm', image: _f('099142057a_128', c), format: FormatTuile.combine);
const _texte = TuileVue(id: 't', format: FormatTuile.memo, extrait: 'À Porto, prendre le temps de se perdre.', auteur: 'claire.photo');

/// Ordre de remplissage : chaque tuile va dans la colonne la plus courte.
List<TuileVue> _decouverte(bool c) => [
      _p(c), _v(c, '7344f8d013'), _p(c, haute: true),
      _comb(c), _texte,
      _p(c), _v(c, 'fb14f85360'), _car(c, '2ada0586c2'),
      _car(c, '51fa713186'), _p(c), _p(c),
      _p(c), _v(c, '7344f8d013'), _p(c),
    ];

List<TuileVue> _publications(bool c) => [
      _p(c), _v(c, '7344f8d013'), _p(c),
      _comb(c), _texte, _car(c, '2ada0586c2'),
      _p(c), _v(c, 'fb14f85360'), _p(c),
      _car(c, '51fa713186'), _p(c), _p(c),
    ];

const _historique = ['Porto', 'Céramique', '@claire.photo'];

Widget _clavier(bool c) => Image(image: _f('clavier', c), width: 390, height: 322);

ExplorerScreen _porto(bool c, {EtatRecherche etat = EtatRecherche.charge, int tuiles = 12}) => ExplorerScreen(
      requete: 'Porto',
      decouverte: const [],
      historique: const [],
      publications: _publications(c).take(tuiles).toList(),
      etat: etat,
      curseur: false,
    );

/// Écran : (avec clavier, constructeur selon le thème).
typedef Ecran = (bool clavier, Widget Function(bool clair));

/// Section 26 — Explorer, recherche active. Section 27 — Publications.
final Map<(String, String), Ecran> ecrans = {
  ('109-39382', '113-9800'): (false, (c) => ExplorerScreen(decouverte: _decouverte(c), historique: const [])),
  ('109-41035', '113-9934'): (true, (c) => ExplorerScreen(actif: true, decouverte: const [], historique: const [], curseur: false, clavier: _clavier(c))),
  ('109-42022', '113-10065'): (true, (c) => ExplorerScreen(actif: true, decouverte: const [], historique: _historique, curseur: false, clavier: _clavier(c))),
  ('109-42997', '113-10218'): (true, (c) => ExplorerScreen(actif: true, requete: 'Porto', decouverte: const [], historique: _historique, etat: EtatRecherche.saisie, curseur: false, clavier: _clavier(c))),
  ('109-39840', '113-10359'): (false, (c) => _porto(c)),
  ('109-41189', '113-10494'): (false, (c) => _porto(c, etat: EtatRecherche.chargement, tuiles: 0)),
  ('109-42193', '113-10569'): (false, (c) => _porto(c, etat: EtatRecherche.suite, tuiles: 9)),
  ('109-43160', '113-10689'): (false, (c) => _porto(c, etat: EtatRecherche.erreur, tuiles: 0)),
  ('109-43543', '113-10753'): (false, (c) => _porto(c, etat: EtatRecherche.fin, tuiles: 9)),
};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final e in ecrans.entries) {
    for (final clair in [false, true]) {
      final id = clair ? e.key.$2 : e.key.$1;
      testWidgets('Figma 03B · $id', (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final (clavier, ecran) = e.value;
        final session = Session(
          BrainetApi(client: MockClient((r) async => http.Response(jsonEncode([]), 200))),
          tokenStore: JetonsTest(),
        )..loading = false;
        await tester.pumpWidget(RepaintBoundary(
          key: const ValueKey('ecran'),
          child: cadreFil(session, ecran(clair), clair: clair, actif: Destination.explorer, navigation: !clavier),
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
        await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/03B/$id.png'));
      });
    }
  }
}
