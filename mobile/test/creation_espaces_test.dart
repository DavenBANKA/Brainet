import 'dart:convert';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/messages/creation_espaces.dart';
import 'package:brainet_app/ui/theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'widget_test.dart' show MemoryTokens;

http.Response _r(String corps, int code) => http.Response.bytes(utf8.encode(corps), code, headers: {'content-type': 'application/json; charset=utf-8'});

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  Widget ecran(Widget child, MockClient client) => SessionScope(
        session: Session(BrainetApi(client: client), tokenStore: MemoryTokens())
          ..user = {'id': 'me', 'first_name': 'Camille', 'last_name': 'Martin', 'username': 'camille.martin'},
        child: MaterialApp(theme: brainetTheme(Brightness.dark), home: child),
      );

  Future<void> taille(WidgetTester tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
  }

  test('identifiant proposé depuis le nom', () {
    expect(identifiantDepuis('La Fabrique des idées !'), 'la.fabrique.des.idees');
    expect(identifiantDepuis('  Œuvres   & Café '), 'oeuvres.cafe');
  });

  testWidgets('communauté : 4 étapes, puis création et réglages envoyés', (tester) async {
    await taille(tester);
    final appels = <String, Object?>{};
    await tester.pumpWidget(ecran(
      const ParcoursCreationCommunaute(),
      MockClient((r) async {
        appels['${r.method} ${r.url.path}'] = r.body.isEmpty ? null : jsonDecode(r.body);
        if (r.method == 'POST' && r.url.path.endsWith('/communities')) return _r(jsonEncode({'id': 'c1', 'name': 'La Fabrique des idées'}), 201);
        return _r(jsonEncode({'ok': true}), 200);
      }),
    ));
    await tester.pumpAndSettle();
    expect(find.text('Étape 1 sur 4 · Identité'), findsOneWidget);

    await tester.enterText(find.byType(TextField).at(0), 'La Fabrique des idées');
    await tester.pump();
    expect(find.text('la.fabrique.des.idees'), findsOneWidget);
    await tester.enterText(find.byType(TextField).at(2), 'Un lieu pour partager nos essais.');
    await tester.tap(find.text('Choisir une catégorie'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Création').last);
    await tester.pumpAndSettle();

    await tester.tap(find.text('Suivant'));
    await tester.pumpAndSettle();
    expect(find.text('Qui peut rejoindre ?'), findsOneWidget);
    await tester.tap(find.text('Publique · Adhésion sur demande'));
    await tester.pump();
    await tester.tap(find.text('Suivant'));
    await tester.pumpAndSettle();
    expect(find.text('Un cadre pour créer ensemble'), findsOneWidget);
    // Descendre la première règle : elle devient la seconde.
    await tester.tap(find.bySemanticsLabel('Descendre la règle 1'));
    await tester.pump();
    await tester.tap(find.text('Suivant'));
    await tester.pumpAndSettle();
    expect(find.text('Étape 4 sur 4 · Revue'), findsOneWidget);

    await tester.tap(find.text('Créer la communauté'));
    await tester.pumpAndSettle();
    expect(find.text('Communauté créée'), findsOneWidget);
    expect(appels['POST /api/students/me/communities'], {'name': 'La Fabrique des idées', 'description': 'Un lieu pour partager nos essais.'});
    final reglages = appels['PATCH /api/groups/c1'] as Map;
    expect(reglages['handle'], 'la.fabrique.des.idees');
    expect(reglages['category'], 'Création');
    expect(reglages['joinPolicy'], 'approval');
    expect((reglages['rules'] as List).first, startsWith('Partager vos propres créations'));
  });

  testWidgets('communauté : identifiant pris → retour à l’identité, sans recréer', (tester) async {
    await taille(tester);
    var creations = 0;
    var patchs = 0;
    await tester.pumpWidget(ecran(
      const ParcoursCreationCommunaute(),
      MockClient((r) async {
        if (r.method == 'POST') {
          creations++;
          return _r(jsonEncode({'id': 'c1'}), 201);
        }
        if (r.method == 'PATCH') {
          patchs++;
          if (patchs == 1) return _r(jsonEncode({'error': 'Cet identifiant est déjà utilisé.'}), 409);
        }
        return _r(jsonEncode({'ok': true}), 200);
      }),
    ));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField).at(0), 'Regards');
    await tester.enterText(find.byType(TextField).at(2), 'Photographier le monde.');
    await tester.tap(find.text('Choisir une catégorie'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Photographie').last);
    await tester.pumpAndSettle();
    for (var i = 0; i < 3; i++) {
      await tester.tap(find.text('Suivant'));
      await tester.pumpAndSettle();
    }
    await tester.tap(find.text('Créer la communauté'));
    await tester.pumpAndSettle();
    expect(find.text('Cet identifiant n’est pas disponible. Choisissez-en un autre.'), findsOneWidget);
    await tester.enterText(find.byType(TextField).at(1), 'regards.du.monde');
    await tester.pump();
    for (var i = 0; i < 3; i++) {
      await tester.tap(find.text('Suivant'));
      await tester.pumpAndSettle();
    }
    await tester.tap(find.text('Créer la communauté'));
    await tester.pumpAndSettle();
    expect(find.text('Communauté créée'), findsOneWidget);
    expect(creations, 1);
    expect(patchs, 2);
  });

  testWidgets('groupe privé : informations, membres choisis, création', (tester) async {
    await taille(tester);
    final ajoutes = <String>[];
    String? corpsCreation;
    await tester.pumpWidget(ecran(
      const ParcoursCreationGroupe(),
      MockClient((r) async {
        if (r.url.path.endsWith('/following')) {
          return _r(jsonEncode([
            {'id': 'afi', 'first_name': 'Afi', 'username': 'afi.cree'},
            {'id': 'koffi', 'first_name': 'Koffi', 'username': 'koffi.photo'},
          ]), 200);
        }
        if (r.url.path.endsWith('/private-groups')) {
          corpsCreation = r.body;
          return _r(jsonEncode({'id': 'g1', 'name': 'Créateurs du week-end'}), 201);
        }
        if (r.url.path == '/api/groups/g1/members') {
          ajoutes.add('${jsonDecode(r.body)['memberId']}');
          return _r(jsonEncode({'added': true}), 201);
        }
        return _r('[]', 200);
      }),
    ));
    await tester.pumpAndSettle();
    // Nom trop court : erreur, on reste à l'étape 1.
    await tester.enterText(find.byType(TextField).at(0), 'C');
    await tester.tap(find.text('Suivant'));
    await tester.pump();
    expect(find.text('Indiquez un nom d’au moins 2 caractères.'), findsOneWidget);
    await tester.enterText(find.byType(TextField).at(0), 'Créateurs du week-end');
    await tester.tap(find.text('Suivant'));
    await tester.pumpAndSettle();
    expect(find.text('Étape 2 sur 2 · Membres'), findsOneWidget);
    expect(find.text('Aucun membre sélectionné'), findsOneWidget);
    await tester.tap(find.text('Afi'));
    await tester.tap(find.text('Koffi'));
    await tester.pump();
    expect(find.text('2 personnes sélectionnées · 3 membres avec vous'), findsOneWidget);
    await tester.tap(find.text('Créer le groupe'));
    await tester.pumpAndSettle();
    expect(find.text('Groupe créé'), findsOneWidget);
    expect(jsonDecode(corpsCreation!)['name'], 'Créateurs du week-end');
    expect(ajoutes, ['afi', 'koffi']);
  });
}
