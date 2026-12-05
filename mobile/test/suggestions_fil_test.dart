import 'dart:convert';

import 'package:yann_app/core/api.dart';
import 'package:yann_app/core/session.dart';
import 'package:yann_app/features/fil/fil_screen.dart';
import 'package:yann_app/ui/theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'widget_test.dart' show MemoryTokens;

http.Response _r(Object corps) => http.Response.bytes(utf8.encode(jsonEncode(corps)), 200, headers: {'content-type': 'application/json; charset=utf-8'});

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });

  testWidgets('Fil : encarts de comptes et de communautés, suivre, défilement infini', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final appels = <String>[];
    final pages = <String>[];
    Map<String, dynamic> post(int i) => {
          'id': 'p$i',
          'author_id': 'a$i',
          'content': 'Publication $i',
          'media_type': 'text',
          'created_at': '2026-11-28T10:00:00Z',
          'author': {'id': 'a$i', 'first_name': 'Auteur', 'last_name': '$i', 'username': 'auteur$i'},
        };
    await tester.pumpWidget(SessionScope(
      session: Session(YannApi(client: MockClient((r) async {
        appels.add('${r.method} ${r.url.path}');
        switch (r.url.path) {
          case '/api/social/feed':
            if (r.url.queryParameters['mediaType'] == 'moment') return _r([]);
            final offset = int.parse(r.url.queryParameters['offset'] ?? '0');
            pages.add('$offset');
            return _r(offset >= 40 ? [] : [for (var i = offset; i < offset + 20; i++) post(i)]);
          case '/api/social/search/suggestions':
            return _r([
              {'id': 'leo', 'name': 'Léo Dubois', 'username': 'leo', 'reason': 'Suivi par Inès et 2 autres', 'is_verified': true},
              {'id': 'ana', 'name': 'Ana Mensah', 'username': 'ana', 'reason': 'Vous suit'},
            ]);
          case '/api/social/search/suggestions/communities':
            return _r([
              {'id': 'g1', 'name': 'Photographes de Lomé', 'member_count': 1248, 'category': 'Photographie', 'reason': '3 personnes que vous suivez en sont membres'},
            ]);
        }
        return _r({'ok': true});
      })), tokenStore: MemoryTokens())
        ..user = {'id': 'me', 'first_name': 'Camille'},
      child: MaterialApp(theme: yannTheme(Brightness.dark), home: const Scaffold(body: FilScreen())),
    ));
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.text('Suggestions pour vous'), 400, scrollable: find.byType(Scrollable).first);
    expect(find.text('Suivi par Inès et 2 autres'), findsOneWidget);
    // Les cartes Mémo sont plus hautes : on amène le bouton à l'écran avant de le toucher.
    await tester.scrollUntilVisible(find.text('Suivre').first, 200, scrollable: find.byType(Scrollable).first);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Suivre').first);
    await tester.pump();
    expect(appels, contains('POST /api/social/follow'));
    expect(find.text('Abonné'), findsOneWidget);
    await tester.scrollUntilVisible(find.text('Communautés pour vous'), 400, scrollable: find.byType(Scrollable).first);
    expect(find.text('3 personnes que vous suivez en sont membres'), findsOneWidget);
    await tester.ensureVisible(find.text('Rejoindre'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Rejoindre'));
    await tester.pump();
    expect(appels, contains('POST /api/groups/g1/join'));
    await tester.scrollUntilVisible(find.text('Publication 25'), 600, scrollable: find.byType(Scrollable).first);
    expect(pages, containsAll(['0', '20']));
    SessionScope.of(tester.element(find.byType(FilScreen))).tempsReel
      ..emettre('post:counts', {'id': 'p25', 'likes_count': 42})
      ..emettre('post:new', {'id': 'p99', 'author_id': 'a1'});
    await tester.pump();
    expect(find.text('Nouvelle publication'), findsOneWidget);
    expect(find.text('42'), findsWidgets);
  });
}
