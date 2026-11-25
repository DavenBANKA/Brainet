import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/ui/theme.dart';
import 'package:brainet_app/features/auth.dart';
import 'package:brainet_app/features/compose.dart';
import 'package:brainet_app/features/profile.dart';
import 'package:brainet_app/features/settings.dart';
import 'package:brainet_app/features/invitations.dart';
import 'package:brainet_app/features/hashtags.dart';
import 'package:brainet_app/features/security.dart';
import 'widget_test.dart' show MemoryTokens;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    final loader = FontLoader('Inter')
      ..addFont(rootBundle.load('assets/fonts/Inter.ttf'));
    await loader.load();
    final icons = FontLoader('MaterialIcons')
      ..addFont(rootBundle.load('fonts/MaterialIcons-Regular.otf'));
    await icons.load();
  });
  setUp(() => SharedPreferences.setMockInitialValues({}));
  final member = {
    'id': 'camille',
    'firstName': 'Camille',
    'lastName': 'Martin',
    'name': 'Camille Martin',
    'bio': 'Balades, images et petits instants du quotidien.',
    'settings': {'onboarding_completed': true, 'username': 'camille.martin'},
    'stats': {'postsCount': 24, 'followersCount': 1280, 'followingCount': 368},
  };
  for (final width in [320.0, 390.0, 600.0]) {
    testWidgets('screens fit width $width without layout overflow', (
      tester,
    ) async {
      tester.view.physicalSize = Size(width, 844);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final session =
          Session(
              BrainetApi(
                client: MockClient((req) async {
                  final data = req.url.path.startsWith('/api/social/profile/')
                      ? member
                      : req.url.path == '/api/auth/me'
                      ? {'user': member, 'role': 'student'}
                      : req.url.path.endsWith('/search/hashtags')
                      ? [
                          {'tag': 'photographie', 'count': 1},
                          {'tag': 'voyage', 'count': 1},
                        ]
                      : [];
                  return http.Response(
                    jsonEncode(data),
                    200,
                    headers: {
                      'content-type': 'application/json; charset=utf-8',
                    },
                  );
                }),
              ),
              tokenStore: MemoryTokens(),
            )
            ..user = member
            ..loading = false;
      final screens = <String, Widget>{
        'welcome': const BienvenueScreen(),
        'login': const ConnexionScreen(),
        'register': const InscriptionScreen(),
        'onboarding': const ConditionsScreen(),
        'username': const PseudoScreen(),
        'recovery': const RecuperationScreen(),
        'create': const CreateScreen(),
        'composer': const ComposerScreen(),
        'profile': const ProfileScreen(),
        'settings': const SettingsScreen(),
        'invitations': const InvitationsScreen(),
        'hashtags': const HashtagScreen(selected: {'photographie'}),
        'support': const ContactScreen(),
        'support-history': const SupportHistoryScreen(),
        'security': const SecurityScreen(),
      };
      for (final entry in screens.entries) {
        await tester.pumpWidget(const SizedBox());
        await tester.pumpWidget(
          SessionScope(
            session: session,
            child: MaterialApp(
              theme: brainetTheme(Brightness.dark),
              home: RepaintBoundary(
                key: const ValueKey('screen'),
                child: entry.value,
              ),
            ),
          ),
        );
        // Image decoding runs outside the fake test clock. Wait for local raster
        // assets before comparing, otherwise a slow machine can omit the logo.
        await tester.runAsync(() async {
          final context = tester.element(find.byKey(const ValueKey('screen')));
          for (final image in tester.widgetList<Image>(find.byType(Image))) {
            if (image.image is AssetImage) {
              await precacheImage(image.image, context);
            }
          }
        });
        await tester.pumpAndSettle();
        expect(
          tester.takeException(),
          isNull,
          reason: '${entry.key} at $width',
        );
        if (width == 390) {
          await expectLater(
            find.byKey(const ValueKey('screen')),
            matchesGoldenFile('goldens/${entry.key}.png'),
          );
        }
      }
    });
  }
  test(
    'draft edits are serialized and publishing removes only the current draft',
    () async {
      final session = Session(BrainetApi(), tokenStore: MemoryTokens())
        ..user = member;
      await Future.wait([
        session.updateCreation('one', {'content': 'a'}),
        session.updateCreation('two', {'content': 'b'}),
        session.updateCreation('one', {'content': 'final'}),
      ]);
      expect(
        (await session.readDraft('creations'))?['one']['content'],
        'final',
      );
      await session.updateCreation('one', null);
      expect((await session.readDraft('creations'))?.keys, ['two']);
    },
  );
}
