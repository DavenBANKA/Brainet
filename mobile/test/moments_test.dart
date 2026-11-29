import 'dart:convert';

import 'package:yann_app/core/api.dart';
import 'package:yann_app/core/session.dart';
import 'package:yann_app/features/fil/moments_visionneuse.dart';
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

  testWidgets('Moment : réponse privée et réaction rapide à l’auteur', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final envois = <Map<String, dynamic>>[];
    final session = Session(YannApi(client: MockClient((r) async {
      if (r.url.path == '/api/messages/conversations/init') return _r({'conversationId': 'c7'});
      if (r.url.path == '/api/messages/messages') envois.add(jsonDecode(r.body) as Map<String, dynamic>);
      return _r({'ok': true});
    })), tokenStore: MemoryTokens())
      ..user = {'id': 'me', 'first_name': 'Camille'};
    final histoires = histoiresDepuisApi([
      {'id': 'm1', 'author_id': 'ines', 'content': 'Coucher de soleil à Lomé', 'created_at': DateTime.now().toIso8601String(), 'author': {'id': 'ines', 'first_name': 'Inès', 'last_name': 'Morel'}},
    ], session, (u) => u);
    await tester.pumpWidget(SessionScope(
      session: session,
      child: MaterialApp(theme: yannTheme(Brightness.dark), home: VisionneuseMoments(histoires: histoires)),
    ));
    await tester.pump();
    expect(find.text('Inès Morel'), findsOneWidget);
    await tester.tap(find.byType(TextField));
    await tester.pump();
    await tester.tap(find.text('🔥'));
    await tester.pump(const Duration(milliseconds: 50));
    await tester.pump();
    expect(envois.single['replyToMomentId'], 'm1');
    expect(envois.single['content'], '🔥');
    await tester.enterText(find.byType(TextField), 'Magnifique !');
    await tester.pump();
    await tester.tap(find.bySemanticsLabel('Envoyer la réponse'));
    await tester.pump(const Duration(milliseconds: 50));
    await tester.pump();
    expect(envois.last['content'], 'Magnifique !');
    expect(find.text('Réponse envoyée à Inès Morel'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });
}
