import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'api.dart';
import 'firebase.dart';

class PushMessage {
  final Map<String, dynamic> data;
  final String title;
  final String body;
  const PushMessage(this.data, this.title, [this.body = '']);
}

abstract class PushDevice {
  String get platform;
  Future<bool> initialize();
  Future<bool> permission({required bool request});
  Future<String?> token();
  Future<void> stop();
  Stream<String> get tokens;
  Stream<PushMessage> get opened;
  Stream<PushMessage> get received;
  Future<PushMessage?> initialMessage();
}

class FirebasePushDevice implements PushDevice {
  @override
  String get platform => !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS
      ? 'ios'
      : 'android';
  bool get supported =>
      !kIsWeb &&
      [
        TargetPlatform.android,
        TargetPlatform.iOS,
      ].contains(defaultTargetPlatform);
  @override
  Future<bool> initialize() async {
    if (!supported || !await configureFirebase()) return false;
    // iPhone : les notifications s'affichent aussi quand l'app est ouverte (bannière, son, pastille).
    if (defaultTargetPlatform == TargetPlatform.iOS) {
      await FirebaseMessaging.instance.setForegroundNotificationPresentationOptions(alert: true, badge: true, sound: true);
    }
    return true;
  }
  @override
  Future<bool> permission({required bool request}) async {
    final settings = request
        ? await FirebaseMessaging.instance.requestPermission(
            alert: true,
            badge: true,
            sound: true,
          )
        : await FirebaseMessaging.instance.getNotificationSettings();
    return [
      AuthorizationStatus.authorized,
      AuthorizationStatus.provisional,
    ].contains(settings.authorizationStatus);
  }

  @override
  Future<String?> token() async {
    if (platform == 'ios' &&
        await FirebaseMessaging.instance.getAPNSToken() == null) {
      throw const ApiException(
        'Les notifications Apple ne sont pas encore prêtes. Réessayez dans un instant.',
      );
    }
    await FirebaseMessaging.instance.setAutoInitEnabled(true);
    // The existing server uses Firebase Admin 12 registration tokens. FID-based
    // register() requires a separate server transport migration.
    // ignore: deprecated_member_use
    return FirebaseMessaging.instance.getToken();
  }

  @override
  Future<void> stop() async {
    await FirebaseMessaging.instance.setAutoInitEnabled(false);
    // ignore: deprecated_member_use
    await FirebaseMessaging.instance.deleteToken();
  }

  PushMessage convert(RemoteMessage message) => PushMessage(
    message.data,
    message.notification?.title ?? '${message.data['title'] ?? 'Nouvelle activité'}',
    message.notification?.body ?? '${message.data['body'] ?? ''}',
  );
  @override
  // ignore: deprecated_member_use
  Stream<String> get tokens => FirebaseMessaging.instance.onTokenRefresh;
  @override
  Stream<PushMessage> get opened =>
      FirebaseMessaging.onMessageOpenedApp.map(convert);
  @override
  Stream<PushMessage> get received => FirebaseMessaging.onMessage.map(convert);
  @override
  Future<PushMessage?> initialMessage() async {
    final message = await FirebaseMessaging.instance.getInitialMessage();
    return message == null ? null : convert(message);
  }
}

/// Device permission is requested only by an explicit action in Settings.
/// Operations are serialized so switching accounts cannot reassign a token late.
class DeviceNotifications extends ChangeNotifier {
  final YannApi api;
  final PushDevice device;
  DeviceNotifications(this.api, {PushDevice? device})
    : device = device ?? FirebasePushDevice();
  Future<void> _pending = Future.value();
  final List<StreamSubscription<dynamic>> _subscriptions = [];
  String? _owner, _token;
  bool active = false, _initialized = false, _disposed = false;
  String? error;
  void Function(PushMessage)? onOpen, onMessage;

  Future<void> _queue(Future<void> Function() action) {
    final work = _pending.then((_) async {
      if (!_disposed) await action();
    });
    _pending = work.catchError((Object _) {});
    return work;
  }

  void changed() {
    if (!_disposed) notifyListeners();
  }

  bool accepts(PushMessage message) =>
      active && _owner != null && '${message.data['recipient_id']}' == _owner;

  Future<void> restore(String owner, {required bool enabled}) async {
    try {
      await _queue(() async {
        if (_owner != null && (_owner != owner || !enabled)) await _stop();
        final prefs = await SharedPreferences.getInstance();
        if (enabled && prefs.getBool('push.enabled.$owner') == true) {
          try {
            await _connect(owner, request: false);
          } catch (_) {
            await _stop();
            rethrow;
          }
        }
      });
    } catch (_) {
      error =
          'La connexion aux notifications sera réessayée à la prochaine ouverture.';
      changed();
    }
  }

  /// Premier lancement après la connexion : demande l'autorisation une seule
  /// fois (Android 13+ affiche la fenêtre système), comme Facebook ou WhatsApp.
  /// Un refus est respecté : on ne redemande plus, réactivation dans Paramètres.
  Future<void> proposer(String owner, {required bool enabled}) async {
    if (!enabled) return;
    final prefs = await SharedPreferences.getInstance();
    if (prefs.containsKey('push.enabled.$owner') || prefs.getBool('push.propose.$owner') == true) return;
    await prefs.setBool('push.propose.$owner', true);
    try {
      await enable(owner);
    } catch (_) {
      // Refus ou indisponible : l'utilisateur pourra activer depuis les Paramètres.
    }
  }

  Future<void> enable(String owner) => _queue(() async {
    try {
      await _connect(owner, request: true);
    } catch (_) {
      await _stop();
      rethrow;
    }
  });
  Future<void> _connect(String owner, {required bool request}) async {
    if (_owner != null && _owner != owner) await _stop();
    if (!await device.initialize()) {
      if (!request) return;
      throw const ApiException(
        'Les notifications du téléphone ne sont pas disponibles dans cette configuration. Les notifications restent consultables dans l’application.',
      );
    }
    _initialized = true;
    if (!await device.permission(request: request)) {
      await _stop();
      if (request) {
        throw const ApiException(
          'Autorisez les notifications de Yann dans les réglages du téléphone.',
        );
      }
      return;
    }
    final token = await device.token().timeout(const Duration(seconds: 10));
    if (token == null) {
      throw const ApiException(
        'Impossible d’activer les notifications. Réessayez.',
      );
    }
    await api
        .post('/api/push/register', {
          'token': token,
          'platform': device.platform,
        })
        .timeout(const Duration(seconds: 5));
    _owner = owner;
    _token = token;
    active = true;
    error = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('push.enabled.$owner', true);
    if (_subscriptions.isEmpty) {
      _subscriptions.add(
        device.tokens.listen((value) {
          final recipient = _owner;
          unawaited(
            _queue(() async {
              if (!active || recipient != _owner || value == _token) return;
              final oldToken = _token;
              await api
                  .post('/api/push/register', {
                    'token': value,
                    'platform': device.platform,
                  })
                  .timeout(const Duration(seconds: 5));
              _token = value;
              if (oldToken != null) {
                await api
                    .request(
                      'DELETE',
                      '/api/push/register',
                      body: {'token': oldToken},
                    )
                    .timeout(const Duration(seconds: 3));
              }
            }).catchError((Object _) {
              error = 'Notifications à reconnecter dans les réglages.';
              changed();
            }),
          );
        }),
      );
      _subscriptions.add(
        device.opened.listen((message) {
          if (accepts(message)) onOpen?.call(message);
        }),
      );
      _subscriptions.add(
        device.received.listen((message) {
          if (accepts(message)) onMessage?.call(message);
        }),
      );
      final initial = await device.initialMessage();
      if (initial != null && accepts(initial)) onOpen?.call(initial);
    }
    changed();
  }

  Future<void> disable(String owner) => _queue(() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('push.enabled.$owner', false);
    await _stop();
  });
  Future<void> detach() => _queue(_stop);
  Future<void> _stop() async {
    final token = _token;
    _token = null;
    _owner = null;
    active = false;
    error = null;
    for (final subscription in _subscriptions) {
      await subscription.cancel();
    }
    _subscriptions.clear();
    if (token != null && api.token != null) {
      try {
        await api
            .request('DELETE', '/api/push/register', body: {'token': token})
            .timeout(const Duration(seconds: 3));
      } catch (_) {
        /* Session revocation on the server also prevents future delivery. */
      }
    }
    if (_initialized) {
      try {
        await device.stop().timeout(const Duration(seconds: 3));
      } catch (_) {}
    }
    changed();
  }

  @override
  void dispose() {
    _disposed = true;
    for (final subscription in _subscriptions) {
      unawaited(subscription.cancel());
    }
    _subscriptions.clear();
    super.dispose();
  }
}
