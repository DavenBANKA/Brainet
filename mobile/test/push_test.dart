import 'dart:async';
import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:yann_app/core/api.dart';
import 'package:yann_app/core/push.dart';

class FakeDevice implements PushDevice {
  bool available = true, allowed = true;
  int requests = 0, stops = 0;
  String value = 'device-token';
  PushMessage? initial;
  final tokenEvents = StreamController<String>.broadcast(sync: true);
  final openEvents = StreamController<PushMessage>.broadcast(sync: true);
  final messageEvents = StreamController<PushMessage>.broadcast(sync: true);
  @override
  String get platform => 'android';
  @override
  Future<bool> initialize() async => available;
  @override
  Future<bool> permission({required bool request}) async {
    if (request) requests++;
    return allowed;
  }

  @override
  Future<String?> token() async => value;
  @override
  Future<void> stop() async {
    stops++;
  }

  @override
  Stream<String> get tokens => tokenEvents.stream;
  @override
  Stream<PushMessage> get opened => openEvents.stream;
  @override
  Stream<PushMessage> get received => messageEvents.stream;
  @override
  Future<PushMessage?> initialMessage() async => initial;
  Future<void> close() async {
    await tokenEvents.close();
    await openEvents.close();
    await messageEvents.close();
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => SharedPreferences.setMockInitialValues({}));

  test(
    'permission requires an explicit action and denial registers nothing',
    () async {
      final device = FakeDevice()..allowed = false;
      final api = YannApi(
        client: MockClient(
          (_) async => throw StateError('No registration expected'),
        ),
      );
      final notifications = DeviceNotifications(api, device: device);
      addTearDown(() async {
        notifications.dispose();
        api.client.close();
        await device.close();
      });
      await notifications.restore('alice', enabled: true);
      expect(device.requests, 0);
      await expectLater(
        notifications.enable('alice'),
        throwsA(isA<ApiException>()),
      );
      expect(device.requests, 1);
      expect(notifications.active, false);
    },
  );

  test(
    'initial, foreground and opened messages belong only to the active member',
    () async {
      final device = FakeDevice()
        ..initial = const PushMessage({'recipient_id': 'alice'}, 'Initial');
      final calls = <String>[];
      final api = YannApi(
        client: MockClient((req) async {
          calls.add(req.method);
          return http.Response('{}', 200);
        }),
      )..token = 'session';
      final notifications = DeviceNotifications(api, device: device);
      addTearDown(() async {
        notifications.dispose();
        api.client.close();
        await device.close();
      });
      final opened = <String>[], received = <String>[];
      notifications.onOpen = (message) => opened.add(message.title);
      notifications.onMessage = (message) => received.add(message.title);
      await notifications.enable('alice');
      device.openEvents.add(
        const PushMessage({'recipient_id': 'bob'}, 'Other account'),
      );
      device.messageEvents.add(
        const PushMessage({'recipient_id': 'alice'}, 'New activity'),
      );
      device.openEvents.add(
        const PushMessage({'recipient_id': 'alice'}, 'My post'),
      );
      expect(opened, ['Initial', 'My post']);
      expect(received, ['New activity']);
      await notifications.detach();
      expect(calls, ['POST', 'DELETE']);
      expect(
        notifications.accepts(
          const PushMessage({'recipient_id': 'alice'}, 'Late'),
        ),
        false,
      );
      expect(device.stops, 1);
      // Sign-out keeps the opt-in but never asks for permission again on restore.
      await notifications.restore('alice', enabled: true);
      expect(device.requests, 1);
      expect(notifications.active, true);
    },
  );

  test(
    'token rotation removes old registration and disabling persists opt-out',
    () async {
      final device = FakeDevice();
      final requests = <String>[];
      final rotated = Completer<void>();
      final api = YannApi(
        client: MockClient((req) async {
          final token = jsonDecode(req.body)['token'];
          requests.add('${req.method}:$token');
          if (req.method == 'DELETE' && token == 'device-token') {
            rotated.complete();
          }
          return http.Response('{}', 200);
        }),
      )..token = 'session';
      final notifications = DeviceNotifications(api, device: device);
      addTearDown(() async {
        notifications.dispose();
        api.client.close();
        await device.close();
      });
      await notifications.enable('alice');
      device.tokenEvents.add('rotated-token');
      await rotated.future;
      await notifications.disable('alice');
      expect(requests, [
        'POST:device-token',
        'POST:rotated-token',
        'DELETE:device-token',
        'DELETE:rotated-token',
      ]);
      await notifications.restore('alice', enabled: true);
      expect(notifications.active, false);
      expect(requests.length, 4);
    },
  );

  test(
    'server rejection cleans up device and global preferences stop delivery',
    () async {
      final device = FakeDevice();
      var reject = true;
      final api = YannApi(
        client: MockClient(
          (_) async => http.Response(
            reject ? '{"error":"Unavailable"}' : '{}',
            reject ? 503 : 200,
          ),
        ),
      )..token = 'session';
      final notifications = DeviceNotifications(api, device: device);
      addTearDown(() async {
        notifications.dispose();
        api.client.close();
        await device.close();
      });
      await expectLater(
        notifications.enable('alice'),
        throwsA(isA<ApiException>()),
      );
      expect(device.stops, 1);
      expect(notifications.active, false);
      reject = false;
      await notifications.enable('alice');
      await notifications.restore('alice', enabled: false);
      expect(notifications.active, false);
      expect(device.stops, 2);
    },
  );

  test(
    'switching members removes old registration before registering the new owner',
    () async {
      final device = FakeDevice();
      final methods = <String>[];
      final api = YannApi(
        client: MockClient((req) async {
          methods.add(req.method);
          return http.Response('{}', 200);
        }),
      )..token = 'session';
      final notifications = DeviceNotifications(api, device: device);
      addTearDown(() async {
        notifications.dispose();
        api.client.close();
        await device.close();
      });
      await notifications.enable('alice');
      await notifications.enable('bob');
      expect(methods, ['POST', 'DELETE', 'POST']);
      expect(
        notifications.accepts(
          const PushMessage({'recipient_id': 'alice'}, 'Old'),
        ),
        false,
      );
      expect(
        notifications.accepts(
          const PushMessage({'recipient_id': 'bob'}, 'Current'),
        ),
        true,
      );
    },
  );

  test('premier lancement : autorisation demandée une seule fois, refus respecté', () async {
    final device = FakeDevice()..allowed = false;
    final api = YannApi(client: MockClient((_) async => throw StateError('No registration expected')));
    final notifications = DeviceNotifications(api, device: device);
    addTearDown(() async {
      notifications.dispose();
      api.client.close();
      await device.close();
    });
    await notifications.proposer('alice', enabled: true);
    expect(device.requests, 1);
    await notifications.proposer('alice', enabled: true);
    expect(device.requests, 1);
    await notifications.proposer('bob', enabled: false);
    expect(device.requests, 1);
  });
}
