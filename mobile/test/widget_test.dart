import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:brainet_app/main.dart';
import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/auth/auth_ui.dart';

class MemoryTokens implements TokenStore {
  String? value;
  @override
  Future<String?> read() async => value;
  @override
  Future<void> write(String token) async {
    value = token;
  }

  @override
  Future<void> clear() async {
    value = null;
  }
}

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  testWidgets('welcome and login validate before requesting API', (
    tester,
  ) async {
    var requests = 0;
    final api = BrainetApi(
      client: MockClient((r) async {
        requests++;
        return http.Response('{}', 500);
      }),
    );
    await tester.pumpWidget(
      BrainetApp(session: Session(api, tokenStore: MemoryTokens())),
    );
    await tester.pumpAndSettle();
    expect(find.text('Votre monde.\nVos connexions.'), findsOneWidget);
    await tester.tap(find.text('Se connecter'));
    await tester.pumpAndSettle();
    await tester.ensureVisible(
      find.widgetWithText(BoutonBrainet, 'Se connecter'),
    );
    await tester.tap(find.widgetWithText(BoutonBrainet, 'Se connecter'));
    await tester.pumpAndSettle();
    expect(find.text('Saisissez votre adresse e-mail et votre mot de passe.'), findsOneWidget);
    expect(requests, 0);
    expect(tester.takeException(), isNull);
  });
  testWidgets('login restores account and opens connected feed', (
    tester,
  ) async {
    final calls = <String>[];
    final token = MemoryTokens();
    final user = {
      'id': 'u1',
      'firstName': 'Camille',
      'lastName': 'Martin',
      'settings': {'onboarding_completed': true, 'username': 'camille'},
    };
    final api = BrainetApi(
      client: MockClient((r) async {
        calls.add('${r.method} ${r.url.path}');
        if (r.url.path.endsWith('unified-login')) {
          return http.Response(
            jsonEncode({
              'token': 'test-token',
              'user': user,
              'userType': 'student',
            }),
            200,
          );
        }
        if (r.url.path.endsWith('/me')) {
          return http.Response(
            jsonEncode({'user': user, 'role': 'student'}),
            200,
          );
        }
        return http.Response('[]', 200);
      }),
    );
    await tester.pumpWidget(
      BrainetApp(session: Session(api, tokenStore: token)),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Se connecter'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextField).at(0),
      'demo@brainet.local',
    );
    await tester.enterText(
      find.byType(TextField).at(1),
      'BrainetDemo2026!',
    );
    await tester.ensureVisible(
      find.widgetWithText(BoutonBrainet, 'Se connecter'),
    );
    await tester.tap(find.widgetWithText(BoutonBrainet, 'Se connecter'));
    await tester.pumpAndSettle();
    expect(find.text('Votre fil prend vie ici'), findsOneWidget);
    expect(find.text('Votre Moment'), findsOneWidget);
    expect(find.text('Accueil'), findsOneWidget);
    expect(token.value, 'test-token');
    expect(calls, contains('GET /api/social/feed'));
    expect(tester.takeException(), isNull);
  });
  testWidgets('failed login preserves entered credentials and displays error', (
    tester,
  ) async {
    final api = BrainetApi(
      client: MockClient(
        (r) async => http.Response(
          jsonEncode({'error': 'Identifiants incorrects'}),
          401,
        ),
      ),
    );
    await tester.pumpWidget(
      BrainetApp(session: Session(api, tokenStore: MemoryTokens())),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Se connecter'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField).at(0), 'bad@example.com');
    await tester.enterText(find.byType(TextField).at(1), 'incorrect');
    await tester.ensureVisible(
      find.widgetWithText(BoutonBrainet, 'Se connecter'),
    );
    await tester.tap(find.widgetWithText(BoutonBrainet, 'Se connecter'));
    await tester.pumpAndSettle();
    expect(find.text('Identifiants incorrects'), findsOneWidget);
    expect(find.text('bad@example.com'), findsOneWidget);
  });
}
