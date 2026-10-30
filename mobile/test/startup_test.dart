import 'dart:async';
import 'dart:convert';
import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/main.dart';
import 'package:brainet_app/ui/startup_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'widget_test.dart' show MemoryTokens;

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final status in [200, 503]) {
    testWidgets('native splash is released after session result $status', (
      tester,
    ) async {
      final response = Completer<http.Response>();
      final session = Session(
        BrainetApi(
          client: MockClient((request) async {
            if (request.url.path == '/api/auth/me') return response.future;
            return http.Response('[]', 200);
          }),
        ),
        tokenStore: MemoryTokens()..value = 'existing-session',
      );
      var releases = 0;
      await tester.pumpWidget(
        BrainetApp(
          session: session,
          onInitialized: () {
            expect(session.loading, isFalse);
            releases++;
          },
        ),
      );
      await tester.pumpAndSettle();
      expect(releases, 0);
      expect(find.byType(StartupScreen), findsOneWidget);
      response.complete(
        http.Response(
          jsonEncode(
            status == 200
                ? {
                    'user': {
                      'id': 'u1',
                      'firstName': 'Camille',
                      'lastName': 'Martin',
                      'settings': {'onboarding_completed': true},
                    },
                    'role': 'student',
                  }
                : {'error': 'Serveur indisponible'},
          ),
          status,
        ),
      );
      await tester.pumpAndSettle();
      expect(releases, 1);
      expect(find.byType(StartupScreen), findsNothing);
      if (status == 503) {
        expect(find.text('Connexion indisponible'), findsOneWidget);
        expect(find.text('Réessayer'), findsOneWidget);
      } else {
        expect(session.user?['id'], 'u1');
      }
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      session.dispose();
    });
  }

  testWidgets('launch screen contains only the centered original logo', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(
      const MaterialApp(
        home: RepaintBoundary(key: ValueKey('startup'), child: StartupScreen()),
      ),
    );
    await tester.runAsync(
      () => precacheImage(
        const AssetImage('assets/Logo abstrait blanc sur fond transparent.png'),
        tester.element(find.byType(StartupScreen)),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byType(CircularProgressIndicator), findsNothing);
    expect(tester.getSize(find.byType(Image)), const Size(116, 116));
    expect(tester.getCenter(find.byType(Image)), const Offset(195, 422));
    await expectLater(
      find.byKey(const ValueKey('startup')),
      matchesGoldenFile('goldens/startup.png'),
    );
  });
}
