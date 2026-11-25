import 'dart:async';

import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/home.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'auth_figma_test.dart' show cadre;

enum _FeedState { loading, empty, error }

const _frames = {
  '91-1301': _FeedState.loading,
  '91-1383': _FeedState.empty,
  '91-1459': _FeedState.error,
};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    final font = FontLoader('Inter')
      ..addFont(rootBundle.load('assets/fonts/Inter.ttf'));
    await font.load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final frame in _frames.entries) {
    testWidgets('Figma 03A · ${frame.key}', (tester) async {
      tester.view.physicalSize = const Size(390, 844);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final request = Completer<http.Response>();
      final session = Session(BrainetApi(client: MockClient((_) async {
        return switch (frame.value) {
          _FeedState.loading => request.future,
          _FeedState.empty => http.Response('[]', 200),
          _FeedState.error => http.Response('{"error":"Indisponible"}', 503),
        };
      })));
      const boundary = ValueKey('ecran');
      await tester.pumpWidget(
        RepaintBoundary(key: boundary, child: cadre(session, const HomeScreen())),
      );
      await tester.runAsync(() async {
        await precacheImage(
          const AssetImage('assets/Logo abstrait blanc sur fond transparent.png'),
          tester.element(find.byType(Scaffold).first),
        );
      });
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      switch (frame.value) {
        case _FeedState.loading:
          expect(find.byWidgetPredicate((widget) =>
            widget is Semantics && widget.properties.label == 'Chargement du fil'),
            findsOneWidget,
          );
        case _FeedState.empty:
          expect(find.text('Votre fil prend vie ici'), findsOneWidget);
        case _FeedState.error:
          expect(find.text('Réessayer'), findsOneWidget);
      }
      expect(tester.takeException(), isNull);
      await expectLater(
        find.byKey(boundary),
        matchesGoldenFile('goldens/03A/${frame.key}.png'),
      );
      if (!request.isCompleted) request.complete(http.Response('[]', 200));
      await tester.pumpAndSettle();
      await tester.pumpWidget(const SizedBox.shrink());
      session.dispose();
    });
  }
}
