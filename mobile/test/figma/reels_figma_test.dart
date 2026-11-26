// Captures 390 × 844 de la page Figma « 04 — Reels ». Le lecteur est toujours
// sombre ; seuls les toasts et dialogues suivent le thème clair.
import 'dart:convert';
import 'dart:io';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/reels/reels_screen.dart';
import 'package:brainet_app/ui/social_kit.dart';
import 'package:brainet_app/ui/theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fil_figma_test.dart' show cadreFil, JetonsTest;

ImageProvider _f(String nom) => MemoryImage(File('test/figma/fixtures/04/$nom.png').readAsBytesSync());

const _legende = 'Le Douro au petit matin. Une pause avant que la ville s’éveille.';
const _complete = 'Le Douro au petit matin. Une pause avant que la ville s’éveille. Les pas ralentissent sur le quai, la lumière change et Porto s’ouvre doucement.';

ReelVue _leo({SuiviReel suivi = SuiviReel.abonne, bool prive = false, bool aime = false, bool republie = false, bool enregistre = false}) => ReelVue(
      nom: 'Léo Dubois',
      pseudo: '@leo.vagabond',
      legende: _legende,
      legendeComplete: _complete,
      avatar: _f('leo40'),
      couverture: _f('couverture'),
      suivi: suivi,
      prive: prive,
      jaime: aime ? 981 : 980,
      republications: republie ? 13 : 12,
      aime: aime,
      republie: republie,
      enregistre: enregistre,
    );

/// Écran : (lecteur, son, toast, dialogue plein écran).
typedef Ecran = ({Widget lecteur, bool son, Widget? toast, Widget? dialogue});

Ecran _e(Widget lecteur, {bool son = false, Widget? toast, Widget? dialogue}) => (lecteur: lecteur, son: son, toast: toast, dialogue: dialogue);

/// Section 32 — Lecteur Reels.
final Map<(String, String), Ecran Function()> lecteur = {
  ('119-184189', '126-22821'): () => _e(LecteurReel(r: _leo())),
  ('119-184504', '126-22933'): () => _e(LecteurReel(
        r: ReelVue(nom: 'Claire Martin', pseudo: '@claire.photo', legende: _legende, avatar: _f('claire40'), couverture: _f('couverture'), suivi: SuiviReel.suivre),
      )),
  ('119-184821', '126-23047'): () => _e(LecteurReel(r: _leo(prive: true))),
  ('119-185137', '126-23161'): () => _e(LecteurReel(
        r: ReelVue(nom: 'Atelier Porto', pseudo: '@atelier.porto', legende: _legende, initiales: 'AP', couverture: _f('couverture'), officiel: true),
      )),
  ('119-185453', '126-23277'): () => _e(LecteurReel(r: _leo()), son: true),
  ('119-185768', '126-23389'): () => _e(LecteurReel(r: _leo(), pause: true)),
  ('119-186085', '126-23504'): () => _e(LecteurReel(r: _leo(), developpe: true)),
  ('119-186400', '126-23616'): () => _e(LecteurReel(r: _leo(aime: true))),
  ('119-186715', '126-23728'): () => _e(LecteurReel(r: _leo(republie: true)), toast: const ConfirmationReel('Reel republié', action: 'Annuler')),
  ('119-187034', '126-23844'): () => _e(LecteurReel(r: _leo(enregistre: true)), toast: const ConfirmationReel('Reel enregistré')),
  ('119-187351', '126-23958'): () => _e(LecteurReel(
        r: ReelVue(nom: 'Camille Martin', pseudo: '@camille.martin', legende: _legende, initiales: 'CM', couverture: _f('couverture'), suivi: SuiviReel.aucun),
        mien: true,
      )),
  ('119-187665', '126-24069'): () => _e(LecteurReel(r: _leo(), pause: true),
      dialogue: const DialogueReel(titre: 'Republier', texte: 'Partagez ce Reel avec vos abonnés.', principal: 'Republier')),
};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final e in {...lecteur}.entries) {
    for (final (id, clair) in [(e.key.$1, false), (e.key.$2, true)]) {
      testWidgets('Figma 04 · $id', (tester) async {
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.reset);
        final session = Session(
          BrainetApi(client: MockClient((r) async => http.Response(jsonEncode([]), 200))),
          tokenStore: JetonsTest(),
        )..loading = false;
        final ecran = e.value();
        final themeApp = brainetTheme(clair ? Brightness.light : Brightness.dark);
        await tester.pumpWidget(RepaintBoundary(
          key: const ValueKey('ecran'),
          child: cadreFil(
            session,
            ReelsScreen(lecteur: ecran.lecteur, son: ecran.son, toast: ecran.toast, themeSurcouche: themeApp),
            actif: Destination.reels,
            dessus: ecran.dialogue == null ? null : Padding(padding: const EdgeInsets.only(top: 44), child: Theme(data: themeApp, child: ecran.dialogue!)),
          ),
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
        await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/04/$id.png'));
      });
    }
  }
}
