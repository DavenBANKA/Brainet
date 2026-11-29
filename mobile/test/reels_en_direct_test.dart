import 'dart:convert';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/reels/reels_en_direct.dart';
import 'package:brainet_app/ui/theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'widget_test.dart' show MemoryTokens;

http.Response _r(Object corps, [int code = 200]) =>
    http.Response.bytes(utf8.encode(jsonEncode(corps)), code, headers: {'content-type': 'application/json; charset=utf-8'});

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  setUpAll(() async {
    await (FontLoader('Inter')..addFont(rootBundle.load('assets/fonts/Inter.ttf'))).load();
  });

  testWidgets('Reels : flux, J’aime, suivre l’auteur, onglet Abonnements', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final appels = <String>[];
    final requetes = <Map<String, String>>[];
    await tester.pumpWidget(SessionScope(
      session: Session(BrainetApi(client: MockClient((r) async {
        appels.add('${r.method} ${r.url.path}');
        if (r.url.path == '/api/social/feed') {
          requetes.add(r.url.queryParameters);
          return _r([
            {
              'id': 'r1',
              'author_id': 'leo',
              'content': 'Le Douro au petit matin.',
              'media_type': 'reel',
              'likes_count': 3,
              'created_at': '2026-11-20T10:00:00Z',
              'author': {'id': 'leo', 'first_name': 'Léo', 'last_name': 'Dubois', 'username': 'leo.vagabond'},
            },
          ]);
        }
        if (r.url.path.endsWith('/like')) return _r({'liked': true, 'likes_count': 4});
        return _r({'ok': true});
      })), tokenStore: MemoryTokens())
        ..user = {'id': 'me', 'first_name': 'Camille'},
      child: MaterialApp(theme: brainetTheme(Brightness.dark), home: const Scaffold(body: ReelsEnDirect())),
    ));
    await tester.pumpAndSettle();
    expect(find.text('Le Douro au petit matin.'), findsOneWidget);
    expect(requetes.first['mediaType'], 'reel');
    await tester.tap(find.bySemanticsLabel(RegExp('^J’aime')));
    await tester.pumpAndSettle();
    expect(appels, contains('POST /api/social/posts/r1/like'));
    expect(find.bySemanticsLabel('J’aime, 4'), findsOneWidget);
    await tester.tap(find.text('Suivre'));
    await tester.pumpAndSettle();
    expect(appels, contains('POST /api/social/follow'));
    expect(find.text('Abonné'), findsOneWidget);
    await tester.tap(find.text('Abonnements'));
    await tester.pumpAndSettle();
    expect(requetes.last['scope'], 'following');
  });
}
