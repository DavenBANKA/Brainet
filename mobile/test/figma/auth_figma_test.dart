// Captures 390 × 844 de chaque écran / état du Figma « 02 — Authentification »,
// comparées aux références exportées du Figma (test/figma/ref/02/<id>.png)
// par tool/figma_diff.py. Les captures sont écrites dans test/figma/goldens/02.
import 'dart:convert';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/auth.dart';
import 'package:brainet_app/features/auth/auth_ui.dart';
import 'package:brainet_app/ui/icons.dart';
import 'package:brainet_app/ui/theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'barre_systeme.dart';

class _Jetons implements TokenStore {
  String? v;
  @override
  Future<String?> read() async => v;
  @override
  Future<void> write(String token) async {
    v = token;
  }
  @override
  Future<void> clear() async {
    v = null;
  }
}

/// Cadre iPhone du Figma : marges système 44 / 34, barre système et indicateur d'accueil.
Widget cadre(Session session, Widget ecran) => SessionScope(
      session: session,
      child: MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: brainetTheme(Brightness.dark),
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(
            padding: const EdgeInsets.only(top: 44, bottom: 34),
            viewPadding: const EdgeInsets.only(top: 44, bottom: 34),
          ),
          child: Stack(
            children: [
              child!,
              const Positioned(left: 0, top: 0, child: IgnorePointer(child: BrainetPicto(barreSystemeFigma))),
              Positioned.fill(child: IgnorePointer(child: CustomPaint(painter: _IndicateurAccueil()))),
            ],
          ),
        ),
        home: ecran,
      ),
    );

class _IndicateurAccueil extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) => canvas.drawRRect(
        RRect.fromRectAndRadius(const Rect.fromLTWH(128, 824.5, 134, 5), const Radius.circular(2.5)),
        Paint()..color = const Color(0xFFFFFFFF),
      );
  @override
  bool shouldRepaint(_IndicateurAccueil oldDelegate) => false;
}

const _email = 'camille.martin@exemple.fr';

final Map<String, Widget Function()> etats = {
  '6-677': () => const LancementScreen(),
  '6-682': () => const BienvenueScreen(),
  '6-706': () => const ConnexionScreen(),
  '6-755': () => const InscriptionScreen(),
  '6-811': () => const ProfilEtapeScreen(email: _email, motDePasse: 'Brainet2026!'),
  '12-6513': () => const ConditionsScreen(),
  '12-6559': () => const ConditionsScreen(accepte: true),
  '12-6606': () => const PseudoScreen(),
  '12-6634': () => const PseudoScreen(pseudo: 'camille.martin', etat: EtatPseudo.verification),
  '12-6665': () => const PseudoScreen(pseudo: 'camille.martin', etat: EtatPseudo.disponible),
  '12-6696': () => const PseudoScreen(pseudo: 'camille.martin', etat: EtatPseudo.pris),
  '12-6737': () => const PseudoScreen(pseudo: 'camille martin', etat: EtatPseudo.invalide),
  '12-6769': () => const BienvenueFinaleScreen(prenom: 'Camille', nom: 'Martin', pseudo: 'camille.martin'),
  '12-6795': () => const ParrainageScreen(),
  '12-6827': () => const ParrainageScreen(code: 'INV-EXEMPLE', depuisLien: true),
  '12-6864': () => const ParrainageScreen(code: 'INV-EXEMPLE', etat: EtatParrainage.validation),
  '12-6899': () => const ParrainageScreen(code: 'INV-EXEMPLE', etat: EtatParrainage.succes),
  '12-6926': () => const ParrainageScreen(code: 'INV-EXEMPLE', etat: EtatParrainage.inconnu),
  '12-6963': () => const ParrainageScreen(code: 'CM-EXEMPLE', etat: EtatParrainage.personnel),
  '12-7000': () => const ParrainageScreen(code: 'INV-EXEMPLE', etat: EtatParrainage.dejaAssocie),
  '12-7037': () => const VerificationEmailScreen(email: _email),
  '12-7064': () => const VerificationEmailScreen(email: _email, etat: EtatVerification.envoye),
  '12-7091': () => const VerificationEmailScreen(email: _email, etat: EtatVerification.envoi),
  '12-7120': () => const VerificationEmailScreen(email: _email, etat: EtatVerification.echec),
  '12-7150': () => const ResultatEmailScreen(etat: EtatResultatEmail.verification),
  '12-7171': () => const ResultatEmailScreen(etat: EtatResultatEmail.verifiee),
  '12-7195': () => const ResultatEmailScreen(etat: EtatResultatEmail.invalide),
  '12-7221': () => const ResultatEmailScreen(etat: EtatResultatEmail.dejaConfirmee),
  '12-7245': () => const ResultatEmailScreen(etat: EtatResultatEmail.inconnu),
  '12-7271': () => const RecuperationScreen(etat: EtatRecuperation.demande),
  '12-7299': () => const RecuperationScreen(email: 'camille.martin@', etat: EtatRecuperation.invalide),
  '12-7331': () => const RecuperationScreen(email: _email, etat: EtatRecuperation.envoi),
  '12-7361': () => const RecuperationScreen(email: _email, etat: EtatRecuperation.envoyee),
  '12-7390': () => const NouveauMotDePasseScreen(etat: EtatNouveauMotDePasse.saisie),
  '12-7432': () => const NouveauMotDePasseScreen(
        etat: EtatNouveauMotDePasse.saisie,
        motDePasse: 'brain',
        confirmation: 'Brainet2026!',
        erreurCriteres: true,
      ),
  '12-7481': () => const NouveauMotDePasseScreen(etat: EtatNouveauMotDePasse.saisie, motDePasse: 'Brainet2026!', confirmation: 'Brainet2026?'),
  '12-7530': () => const NouveauMotDePasseScreen(etat: EtatNouveauMotDePasse.enregistrement, motDePasse: 'Brainet2026!', confirmation: 'Brainet2026!'),
  '12-7573': () => const NouveauMotDePasseScreen(etat: EtatNouveauMotDePasse.termine),
  '12-7597': () => const NouveauMotDePasseScreen(etat: EtatNouveauMotDePasse.indisponible),
};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    InvitationEnAttente.profil = {'firstName': 'Camille', 'lastName': 'Martin'};
  });

  for (final e in etats.entries) {
    testWidgets('Figma 02 · ${e.key}', (tester) async {
      tester.view.physicalSize = const Size(390, 844);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final session = Session(
        BrainetApi(client: MockClient((r) async => http.Response(jsonEncode({}), 200))),
        tokenStore: _Jetons(),
      )..loading = false;
      await tester.pumpWidget(RepaintBoundary(key: const ValueKey('ecran'), child: cadre(session, e.value())));
      await tester.runAsync(() async {
        final context = tester.element(find.byType(Scaffold).first);
        await precacheImage(const AssetImage(brainetSymbole), context);
      });
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      expect(tester.takeException(), isNull);
      await expectLater(find.byKey(const ValueKey('ecran')), matchesGoldenFile('goldens/02/${e.key}.png'));
    });
  }
}
