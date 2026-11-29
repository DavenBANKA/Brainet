// Captures 390 × 844 de la page Figma « 08B — Paramètres », sombre et clair.
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/parametres/compte.dart';
import 'package:brainet_app/features/parametres/parametres_screen.dart';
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
        await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/08B/$id.png'));
      });
    }
  }
}
