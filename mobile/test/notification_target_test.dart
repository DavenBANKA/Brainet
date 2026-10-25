import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/invitations.dart';
import 'package:brainet_app/features/notification_target.dart';
import 'widget_test.dart' show MemoryTokens;

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  testWidgets('notification opens follow requests and collaborations', (
    tester,
  ) async {
    final session = Session(
      BrainetApi(client: MockClient((_) async => http.Response('[]', 200))),
      tokenStore: MemoryTokens(),
    )..user = {'id': 'alice'};
    await tester.pumpWidget(
      SessionScope(
        session: session,
        child: MaterialApp(
          home: Builder(
            builder: (context) => Scaffold(
              body: TextButton(
                onPressed: () =>
                    openNotificationTarget(context, {'type': 'follow_request'}),
                child: const Text('Open'),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Open'));
    await tester.pumpAndSettle();
    expect(find.byType(InvitationsScreen), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
    session.dispose();
  });

  testWidgets(
    'a stale notification cannot open a conversation absent from the member list',
    (tester) async {
      final paths = <String>[];
      final session = Session(
        BrainetApi(
          client: MockClient((req) async {
            paths.add(req.url.path);
            return http.Response('[]', 200);
          }),
        ),
        tokenStore: MemoryTokens(),
      )..user = {'id': 'alice'};
      Object? error;
      await tester.pumpWidget(
        SessionScope(
          session: session,
          child: MaterialApp(
            home: Builder(
              builder: (context) => Scaffold(
                body: TextButton(
                  onPressed: () async {
                    try {
                      await openNotificationTarget(context, {
                        'resource_type': 'conversation',
                        'resource_id': 'private',
                      });
                    } catch (e) {
                      error = e;
                    }
                  },
                  child: const Text('Open'),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Open'));
      await tester.pumpAndSettle();
      expect(paths, ['/api/messages/conversations/alice']);
      expect(error, isA<ApiException>());
      expect(find.text('Open'), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
      session.dispose();
    },
  );
}
