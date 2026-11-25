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
final Map<(String, String), Widget Function()> monProfil = {
  ('174-44049', '174-44453'): () => _p(_camille()),
  ('268-56226', '268-56349'): () => _p(_camille(bio: '')),
  ('268-56472', '268-56600'): () => _p(_camille(), tuiles: const []),
  ('268-56728', '268-56852'): () => _p(_camille(moment: true)),
  ('268-56976', '268-57101'): () => _p(_camille(badge: true)),
  ('268-57226', '268-57349'): () => _p(_camille()),
  ('268-57472', '268-57596'): () => _p(_camille(liens: 3)),
  ('268-57720', '268-57850'): () => _p(_camille(), etat: EtatProfil.chargement),
  ('268-57980', '268-58108'): () => _p(_camille(), etat: EtatProfil.erreur),
  ('268-58236', '268-58364'): () => _p(_camille(restreint: true)),
  ('268-58492', '268-58615'): () => _p(_camille(bio: _long)),
  ('268-58738', '268-58864'): () => _p(_camille(), vue: VueProfil.enteteReduit),
  ('268-58990', '268-59118'): () => _p(_camille(), vue: VueProfil.avatarAgrandi),
  ('268-59246', '268-59378'): () => _p(_camille(liens: 3), vue: VueProfil.liens),
};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final e in monProfil.entries) {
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
          child: cadreFil(session, e.value(), clair: clair, actif: Destination.profil),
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
