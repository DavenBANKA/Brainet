// Captures 390 × 844 de la page Figma « 07A — Création », sombre et clair
// (appairage par nom « — Sombre » / « — Clair »). Pas de barre de navigation.
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/creation/creation_screen.dart';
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

/// (id sombre, id clair) → écran selon le thème.
final Map<(String, String), Widget Function(bool clair)> ecrans = {
  // 60 — Créer.
  ('151-84992', '151-85035'): (c) => _vue(c, VueCreation.principal),
  ('151-85079', '151-85126'): (c) => _vue(c, VueCreation.raccourcis),
  ('151-85866', '151-85916'): (c) => _vue(c, VueCreation.combine),
  ('151-85967', '151-86006'): (c) => _vue(c, VueCreation.brouillons),
  ('151-86489', '151-86528'): (c) => _vue(c, VueCreation.reprise),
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
