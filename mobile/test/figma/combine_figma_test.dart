// Captures 390 × 844 de la page Figma « 07B — Combiné », sombre et clair.
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/creation/combine.dart';
import 'package:brainet_app/features/creation/partie_post.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fil_figma_test.dart' show cadreFil, JetonsTest;

ImageProvider _f(String nom, bool clair) => MemoryImage(File('test/figma/fixtures/07B/${nom}_${clair ? 'clair' : 'sombre'}.png').readAsBytesSync());

List<PartieVue> _intro(bool c) => [
      PartieVue(type: 'Post', titre: 'La lumière des ruelles', nature: 'Photo', miniature: _f('ruelle_mini', c)),
      const PartieVue(type: 'Mémo', titre: 'Prendre le temps', nature: 'Texte'),
      PartieVue(type: 'Post', titre: 'Une pause à l’atelier', nature: 'Vidéo', miniature: _f('atelier_mini', c)),
    ];

List<PartieVue> _exemple(bool c) => [
      PartieVue(type: 'Post', titre: 'Au fil des ruelles', nature: 'Photo', miniature: _f('ruelle_large', c), texte: 'Claire Martin · @claire.photo'),
      const PartieVue(type: 'Mémo', titre: 'Prendre le temps', nature: 'Texte', texte: 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. Des pavés, des façades…'),
      PartieVue(type: 'Post', titre: 'Une pause à l’atelier', nature: 'Vidéo', miniature: _f('atelier_large', c), texte: 'Une pause à l’atelier · 0:42'),
    ];

const _porto = 'Ce matin, j’ai suivi la lumière dans les ruelles de Porto. @ines.cree #Porto';

List<MediaPartie> _galerie(bool c) => [
      for (var i = 0; i < 9; i++) MediaPartie(_f('galerie_$i', c), ordre: i < 3 ? i + 1 : null, duree: switch (i) { 1 => '00:18', 2 => '00:24', _ => null }),
    ];

final Map<(String, String), Widget Function(bool clair)> ecrans = {
  // 74 — Introduction.
  ('192-37651', '192-45689'): (c) => IntroCombineScreen(parties: _intro(c)),
  ('192-45791', '192-45839'): (c) => IntroCombineScreen(exemple: true, parties: _exemple(c)),
  // 75 — Choix de partie (vues 02 à 05 identiques dans le Figma).
  ('192-37754', '192-37789'): (c) => const ChoixPartieScreen(),
  ('255-48013', '255-48153'): (c) => const ChoixPartieScreen(nombre: 2),
  ('255-48048', '255-48188'): (c) => const ChoixPartieScreen(nombre: 2),
  ('255-48083', '255-48223'): (c) => const ChoixPartieScreen(nombre: 2),
  ('255-48118', '255-48258'): (c) => const ChoixPartieScreen(nombre: 2),
  // 76 — Partie Post.
  ('192-37829', '192-37877'): (c) => PartiePostScreen(premiere: true, image: _f('post_vue01', c), legende: _porto),
  ('283-161308', '289-75295'): (c) => ChoixMediaPartieScreen(apercu: _f('choix_apercu', c), medias: _galerie(c)),
  ('283-161371', '289-75246'): (c) => CadragePartieScreen(image: _f('cadrage', c)),
  ('283-161419', '289-75190'): (c) => PartiePostScreen(nature: 'Vidéo', image: _f('post_video', c), indication: '00:24', legende: 'Une pause à l’atelier avec @ines.cree. #Porto', couverture: 'Image à 00:08'),
  ('283-161471', '289-75108'): (c) => PartiePostScreen(nature: 'Carrousel · 3 médias', image: _f('post_carrousel', c), indication: '1 / 3', legende: _porto, carrousel: [
        MediaCarrousel(_f('carrousel_1', c), 'La ruelle au petit matin.'),
        MediaCarrousel(_f('carrousel_1', c), 'La lumière sur les façades.'),
        MediaCarrousel(_f('carrousel_1', c), 'Une dernière pause à l’atelier.'),
      ]),
  ('283-161548', '289-75062'): (c) => PartiePostScreen(image: _f('post_photo', c)),
  ('283-161592', '289-74947'): (c) => PartiePostScreen(image: _f('post_photo120', c), hauteurMedia: 120, clavier: Image(image: _f('clavier', c), width: 390, height: 270)),
  ('283-161705', '289-74897'): (c) => PartiePostScreen(image: _f('post_photo', c), legende: _porto, etat: EtatPartie.preparation),
  ('283-161752', '289-74847'): (c) => PartiePostScreen(image: _f('post_photo', c), legende: _porto, etat: EtatPartie.erreur),
  ('283-161800', '289-74780'): (c) => ChoixMediaPartieScreen(apercu: _f('choix_apercu', c), medias: _galerie(c), limite: true),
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
      testWidgets('Figma 07B · $id', (tester) async {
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
        await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/07B/$id.png'));
      });
    }
  }
}
