// 03B — parcours Explorer de bout en bout (API simulée) : recherche, catégories,
// suivi d'une personne, historique des recherches récentes.
import 'dart:convert';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/explorer/explorer_screen.dart';
import 'package:brainet_app/ui/theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'widget_test.dart' show MemoryTokens;

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  testWidgets('Explorer : rechercher, suivre une personne, retrouver la recherche', (tester) async {
    final appels = <String>[];
    final client = MockClient((r) async {
      appels.add('${r.method} ${r.url.path}${r.url.query.isEmpty ? '' : '?${r.url.query}'}');
      if (r.url.path == '/api/social/explore') {
        return http.Response(
          jsonEncode({
            'posts': [
              {'id': 'p1', 'content': 'À Porto, prendre le temps de se perdre.', 'author': {'username': 'claire.photo'}},
            ],
            'students': [
              {'id': 's1', 'first_name': 'Claire', 'last_name': 'Martin', 'username': 'claire.photo', 'bio': 'Photographe'},
            ],
            'groups': [
              {'id': 'g1', 'name': 'Photographes de Porto', 'description': 'Un regard sur la ville.', 'members_count': 1248},
            ],
          }),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }
      if (r.method == 'POST') return http.Response('{}', 200);
      return http.Response(jsonEncode([]), 200);
    });
    await tester.pumpWidget(SessionScope(
      session: Session(BrainetApi(client: client), tokenStore: MemoryTokens())..user = {'id': 'me'},
      child: MaterialApp(theme: brainetTheme(Brightness.dark), home: const Scaffold(body: ExplorerScreen())),
    ));
    await tester.pumpAndSettle();
    expect(find.text('Explorer'), findsOneWidget);
    expect(appels.any((a) => a.startsWith('GET /api/social/feed')), isTrue);

    // Champ actif sans historique : invitation.
    await tester.tap(find.byType(TextField));
    await tester.pumpAndSettle();
    expect(find.text('Trouvez des personnes, des publications et des communautés.'), findsOneWidget);
    expect(find.text('Annuler'), findsOneWidget);

    // Recherche : publications, puis personnes et communautés.
    await tester.enterText(find.byType(TextField), 'Porto');
    await tester.pump(const Duration(milliseconds: 400));
    await tester.testTextInput.receiveAction(TextInputAction.search);
    await tester.pumpAndSettle();
    expect(appels.any((a) => a.startsWith('GET /api/social/explore') && a.contains('q=Porto')), isTrue);
    expect(find.text('Publications'), findsOneWidget);
    expect(find.text('Vous avez vu tous les résultats.'), findsOneWidget);

    await tester.tap(find.text('Personnes'));
    await tester.pumpAndSettle();
    expect(find.text('Claire Martin'), findsOneWidget);
    await tester.tap(find.text('Suivre'));
    await tester.pumpAndSettle();
    expect(appels, contains('POST /api/social/follow'));
    expect(find.text('Abonné'), findsOneWidget);

    await tester.tap(find.text('Communautés'));
    await tester.pumpAndSettle();
    expect(find.text('Photographes de Porto'), findsOneWidget);
    expect(find.text('1248 membres'), findsOneWidget);

    // Annuler puis revenir au champ : la recherche est dans l'historique.
    await tester.tap(find.text('Annuler'));
    await tester.pumpAndSettle();
    expect(find.text('Annuler'), findsNothing);
    await tester.tap(find.byType(TextField));
    await tester.pumpAndSettle();
    expect(find.text('Recherches récentes'), findsOneWidget);
    expect(find.text('Porto'), findsOneWidget);
    await tester.tap(find.text('Effacer tout'));
    await tester.pumpAndSettle();
    expect(find.text('Recherches récentes'), findsNothing);
    expect(tester.takeException(), isNull);
  });
}
