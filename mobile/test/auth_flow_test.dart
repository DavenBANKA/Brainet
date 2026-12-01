// Parcours complet d'inscription (Figma 02) contre une API simulée :
// Bienvenue → Inscription → Profil (création du compte) → Conditions → Pseudo
// → Bienvenue finale → Parrainage (passé) → Vérification e-mail → fil.
import 'dart:convert';

import 'package:yann_app/core/api.dart';
import 'package:yann_app/core/session.dart';
import 'package:yann_app/features/auth/auth_common.dart' show InvitationEnAttente;
import 'package:yann_app/features/auth/auth_ui.dart';
import 'package:yann_app/main.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'widget_test.dart' show MemoryTokens;

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    InvitationEnAttente.profil = {};
  });

  testWidgets('inscription complète jusqu’au fil', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final appels = <String>[];
    final corps = <String, dynamic>{};
    var termine = false;
    final etudiant = {'id': 'u1', 'firstName': 'Camille', 'lastName': 'Martin', 'email': 'camille@exemple.fr'};
    final api = YannApi(
      client: MockClient((r) async {
        final cle = '${r.method} ${r.url.path}';
        appels.add(cle);
        if (r.body.isNotEmpty) corps[cle] = jsonDecode(r.body);
        Object reponse = [];
        switch (cle) {
          case 'POST /api/auth/register':
            reponse = {'token': 'jeton', 'student': etudiant};
          case 'GET /api/students/check-username/camille.martin':
            reponse = {'available': true};
          case 'PUT /api/students/u1/onboarding':
            termine = true;
            reponse = {'id': 'u1'};
          case 'POST /api/auth/email/verify/send':
            reponse = {'sent': true};
          case 'GET /api/auth/me':
            reponse = {
              'user': {
                ...etudiant,
                'settings': {'onboarding_completed': termine, if (termine) 'username': 'camille.martin'},
              },
              'role': 'student',
            };
          case 'PATCH /api/me/personal':
            reponse = {};
        }
        return http.Response(jsonEncode(reponse), 200, headers: {'content-type': 'application/json; charset=utf-8'});
      }),
    );
    await tester.pumpWidget(YannApp(session: Session(api, tokenStore: MemoryTokens())));
    await tester.pumpAndSettle();

    // 02 Bienvenue → 04 Inscription
    await tester.tap(find.text('Créer un compte'));
    await tester.pumpAndSettle();
    final champs = find.byType(TextField);
    await tester.enterText(champs.at(0), 'camille@exemple.fr');
    await tester.enterText(champs.at(1), 'Yann2026!');
    await tester.enterText(champs.at(2), 'Yann2026!');
    // Sans consentement : refus local.
    await tester.ensureVisible(find.widgetWithText(BoutonYann, 'Créer mon compte'));
    await tester.tap(find.widgetWithText(BoutonYann, 'Créer mon compte'));
    await tester.pumpAndSettle();
    expect(find.text('Acceptez les Conditions d’utilisation pour continuer.'), findsOneWidget);
    await tester.tap(find.byType(CaseYann));
    await tester.tap(find.widgetWithText(BoutonYann, 'Créer mon compte'));
    await tester.pumpAndSettle();

    // 05 Profil
    expect(find.text('Faisons connaissance'), findsOneWidget);
    await tester.enterText(find.byType(TextField).at(0), 'Camille');
    await tester.enterText(find.byType(TextField).at(1), 'Martin');
    await tester.tap(find.text('JJ / MM / AAAA'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('OK'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(BoutonYann, 'Continuer'));
    await tester.pumpAndSettle();
    expect(corps['POST /api/auth/register'], containsPair('email', 'camille@exemple.fr'));
    expect(appels, contains('PATCH /api/me/personal'));

    // 06 Conditions
    expect(find.text('Quelques règles avant de commencer'), findsOneWidget);
    await tester.tap(find.byType(CaseYann));
    await tester.pump();
    await tester.tap(find.widgetWithText(BoutonYann, 'Accepter et continuer'));
    await tester.pumpAndSettle();

    // 07 Pseudo
    await tester.enterText(find.byType(TextField), 'camille.martin');
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pumpAndSettle();
    expect(find.text('Ce pseudo est disponible.'), findsOneWidget);
    await tester.tap(find.widgetWithText(BoutonYann, 'Continuer'));
    await tester.pumpAndSettle();
    expect(corps['PUT /api/students/u1/onboarding'], containsPair('username', 'camille.martin'));
    expect(corps['PUT /api/students/u1/onboarding'], containsPair('firstName', 'Camille'));

    // 08 Bienvenue finale → 09 Parrainage (passé) → 10 Vérification
    expect(find.text('Bienvenue sur Yann, Camille'), findsOneWidget);
    await tester.tap(find.widgetWithText(BoutonYann, 'Continuer'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Passer pour le moment'));
    await tester.pumpAndSettle();
    expect(find.text('camille@exemple.fr'), findsOneWidget);
    await tester.tap(find.widgetWithText(BoutonYann, 'Envoyer le lien de vérification'));
    // Pas de pumpAndSettle : le compte à rebours de 60 s irait jusqu'au bout.
    await tester.pump(const Duration(milliseconds: 50));
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('Consultez votre boîte mail'), findsOneWidget);
    expect(find.text('Renvoyer le lien · 60 secondes'), findsOneWidget);
    await tester.tap(find.widgetWithText(BoutonYann, 'Ouvrir ma messagerie'));
    await tester.pumpAndSettle();

    // Fil
    expect(find.text('Consultez votre boîte mail'), findsNothing);
    expect(appels.where((a) => a == 'GET /api/auth/me'), isNotEmpty);
    expect(tester.takeException(), isNull);
  });

  testWidgets('compte Google neuf : session gardée, profil prérempli, conditions puis pseudo', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final appels = <String>[];
    final corps = <String, dynamic>{};
    final jetons = MemoryTokens()..value = 'ancien';
    final api = YannApi(
      client: MockClient((r) async {
        final cle = '${r.method} ${r.url.path}';
        appels.add(cle);
        if (r.body.isNotEmpty) corps[cle] = jsonDecode(r.body);
        Object reponse = {};
        switch (cle) {
          case 'POST /api/auth/renew':
            reponse = {'token': 'nouveau'};
          case 'GET /api/auth/me':
            reponse = {
              'user': {'id': 'g1', 'firstName': 'Ama', 'lastName': 'Koffi', 'email': 'ama@gmail.com', 'username': null, 'onboarding_completed': false, 'settings': {}},
              'role': 'student',
            };
        }
        return http.Response(jsonEncode(reponse), 200, headers: {'content-type': 'application/json; charset=utf-8'});
      }),
    );
    await tester.pumpWidget(YannApp(session: Session(api, tokenStore: jetons)));
    await tester.pumpAndSettle();
    // Session restaurée sans reconnexion, puis prolongée.
    expect(appels, contains('POST /api/auth/renew'));
    expect(jetons.value, 'nouveau');
    // Étape profil (nom et prénom de Google déjà remplis), sans nouvelle inscription.
    expect(find.text('Faisons connaissance'), findsOneWidget);
    expect(find.text('Ama'), findsOneWidget);
    await tester.tap(find.text('JJ / MM / AAAA'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('OK'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(BoutonYann, 'Continuer'));
    await tester.pumpAndSettle();
    expect(appels, isNot(contains('POST /api/auth/register')));
    expect(find.text('Quelques règles avant de commencer'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('mot de passe oublié : adresse invalide puis demande envoyée', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final appels = <String>[];
    final api = YannApi(
      client: MockClient((r) async {
        appels.add('${r.method} ${r.url.path}');
        return http.Response(jsonEncode({'sent': true}), 200, headers: {'content-type': 'application/json'});
      }),
    );
    await tester.pumpWidget(YannApp(session: Session(api, tokenStore: MemoryTokens())));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Se connecter'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Mot de passe oublié ?'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'camille.martin@');
    await tester.testTextInput.receiveAction(TextInputAction.send);
    await tester.pumpAndSettle();
    expect(find.text('Saisissez une adresse e-mail valide, par exemple nom@exemple.fr.'), findsOneWidget);
    expect(appels, isNot(contains('POST /api/auth/password/forgot')));
    await tester.enterText(find.byType(TextField), 'camille.martin@exemple.fr');
    await tester.pump();
    await tester.tap(find.widgetWithText(BoutonYann, 'Envoyer le lien'));
    await tester.pumpAndSettle();
    expect(appels, contains('POST /api/auth/password/forgot'));
    expect(find.text('Consultez votre boîte mail'), findsOneWidget);
    // Compte à rebours en cours : on quitte l'écran pour arrêter le minuteur.
    await tester.tap(find.text('Retour à la connexion'));
    await tester.pumpAndSettle();
    expect(find.text('Heureux de vous retrouver'), findsOneWidget);
  });
}
