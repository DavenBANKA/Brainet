import 'dart:convert';
import 'dart:typed_data';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:brainet_app/core/api.dart';
import 'package:brainet_app/core/session.dart';
import 'package:brainet_app/features/crop.dart';
import 'package:brainet_app/features/security.dart';
import 'package:brainet_app/features/invitations.dart';
import 'package:brainet_app/ui/theme.dart';
import 'widget_test.dart' show MemoryTokens;

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  Widget screen(Widget child, MockClient client) => SessionScope(
    session: Session(BrainetApi(client: client), tokenStore: MemoryTokens())
      ..user = {'id': 'me', 'hasPassword': true},
    child: MaterialApp(theme: brainetTheme(Brightness.dark), home: child),
  );

  testWidgets('revoking other sessions preserves the current device', (
    tester,
  ) async {
    final calls = <String>[];
    var revoked = false;
    await tester.pumpWidget(
      screen(
        const SecurityScreen(),
        MockClient((req) async {
          calls.add('${req.method} ${req.url.path}');
          if (req.method == 'POST') {
            revoked = true;
            return http.Response('{}', 200);
          }
          return http.Response(
            jsonEncode([
              {'id': 'one', 'device': 'Appareil actuel', 'current': true},
              if (!revoked)
                {'id': 'two', 'device': 'Autre appareil', 'current': false},
            ]),
            200,
          );
        }),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Déconnecter les autres appareils'));
    await tester.pumpAndSettle();
    expect(calls.where((c) => c.startsWith('POST')), isEmpty);
    await tester.tap(find.text('Confirmer'));
    await tester.pumpAndSettle();
    expect(calls, contains('POST /api/member/sessions/revoke-others'));
    expect(find.text('Cet appareil'), findsOneWidget);
    expect(find.text('Autre appareil'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'accepting a follow invitation sends a decision and refreshes the list',
    (tester) async {
      Map<String, dynamic>? decision;
      await tester.pumpWidget(
        screen(
          const InvitationsScreen(),
          MockClient((req) async {
            if (req.method == 'POST') {
              expect(req.url.path, '/api/member/follow-requests/request-1');
              decision = jsonDecode(req.body);
              return http.Response('{}', 200);
            }
            return http.Response(
              jsonEncode(
                req.url.path.endsWith('follow-requests') && decision == null
                    ? [
                        {
                          'id': 'request-1',
                          'follower_id': 'claire',
                          'profile': {'name': 'Claire Martin'},
                        },
                      ]
                    : [],
              ),
              200,
            );
          }),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Accepter'));
      await tester.pumpAndSettle();
      expect(decision, {'accept': true});
      expect(find.text('Aucune demande en attente'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  for (final edit in [false, true]) {
    testWidgets(
      'crop ${edit ? 'exports a rotated portrait' : 'preserves original bytes'}',
      (tester) async {
        late Uint8List source;
        tester.view.physicalSize = const Size(390, 844);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        await tester.runAsync(() async {
          final recorder = ui.PictureRecorder();
          final canvas = Canvas(recorder);
          canvas.drawRect(
            const Rect.fromLTWH(0, 0, 80, 40),
            Paint()..color = Colors.red,
          );
          canvas.drawRect(
            const Rect.fromLTWH(40, 0, 40, 40),
            Paint()..color = Colors.blue,
          );
          final picture = recorder.endRecording();
          final image = await picture.toImage(80, 40);
          source = (await image.toByteData(
            format: ui.ImageByteFormat.png,
          ))!.buffer.asUint8List();
          image.dispose();
          picture.dispose();
        });
        CropResult? result;
        await tester.pumpWidget(
          MaterialApp(
            theme: brainetTheme(Brightness.dark),
            home: Builder(
              builder: (context) => Scaffold(
                body: TextButton(
                  onPressed: () async {
                    result = await Navigator.of(context).push<CropResult>(
                      MaterialPageRoute(
                        builder: (_) => CropScreen(bytes: source),
                      ),
                    );
                  },
                  child: const Text('Ouvrir'),
                ),
              ),
            ),
          ),
        );
        await tester.tap(find.text('Ouvrir'));
        await tester.runAsync(() async {
          await tester.pump();
          await Future<void>.delayed(const Duration(milliseconds: 100));
        });
        await tester.pumpAndSettle();
        if (edit) {
          await tester.tap(find.text('Rotation 90°'));
          await tester.pump();
          await tester.tap(find.text('Portrait 4:5'));
          await tester.pump();
        }
        await tester.runAsync(() async {
          await tester.tap(find.text('Suivant'));
          await Future<void>.delayed(const Duration(milliseconds: 100));
        });
        await tester.pumpAndSettle();
        expect(result, isNotNull);
        expect(result!.edited, edit);
        if (!edit) {
          expect(result!.bytes, source);
        } else {
          await tester.runAsync(() async {
            final codec = await ui.instantiateImageCodec(result!.bytes);
            final frame = await codec.getNextFrame();
            expect(frame.image.width / frame.image.height, closeTo(.8, .03));
            final pixels = (await frame.image.toByteData())!.buffer
                .asUint8List();
            expect(
              pixels.where((v) => v != 0).length,
              greaterThan(pixels.length ~/ 3),
            );
            frame.image.dispose();
            codec.dispose();
          });
        }
        expect(tester.takeException(), isNull);
      },
    );
  }

  test(
    'offline sign-out clears credentials and permits a later sign-out',
    () async {
      final store = MemoryTokens()..value = 'old';
      final api = BrainetApi(
        client: MockClient((_) async => throw http.ClientException('offline')),
      )..token = 'old';
      final session = Session(api, tokenStore: store)..user = {'id': 'me'};
      await session.signOut();
      expect(store.value, isNull);
      expect(session.user, isNull);
      expect(api.token, isNull);
      await session.accept('new', {'id': 'me'}, 'student');
      await session.signOut();
      expect(store.value, isNull);
    },
  );
}
