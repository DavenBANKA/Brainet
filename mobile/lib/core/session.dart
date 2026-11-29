import 'dart:convert';
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'api.dart';
import 'firebase.dart';
import 'temps_reel.dart';
import 'push.dart';

abstract class TokenStore {
  Future<String?> read();
  Future<void> write(String token);
  Future<void> clear();
}

class SecureTokenStore implements TokenStore {
  final FlutterSecureStorage storage;
  const SecureTokenStore([this.storage = const FlutterSecureStorage()]);
  @override
  Future<String?> read() async {
    try {
      return await storage.read(key: 'brainet.token');
    } catch (_) {
      // Stockage illisible (ex. restauré par la sauvegarde Android d'une autre
      // installation) : on repart d'une session vierge au lieu de bloquer l'app.
      try {
        await storage.deleteAll();
      } catch (_) {}
      return null;
    }
  }
  @override
  Future<void> write(String token) =>
      storage.write(key: 'brainet.token', value: token);
  @override
  Future<void> clear() => storage.delete(key: 'brainet.token');
}

class Session extends ChangeNotifier {
  Future<void> _draftWrites = Future.value();
  bool _signingOut = false;
  final YannApi api;
  final TokenStore tokenStore;
  final DeviceNotifications notifications;
  Map<String, dynamic>? user;
  /// Flux temps réel (messages, notifications, fil, espaces).
  late final TempsReel tempsReel = TempsReel(api);
  String role = 'student';
  bool loading = true;
  String? startupError;
  ThemeMode themeMode = ThemeMode.dark;
  Session(
    this.api, {
    TokenStore? tokenStore,
    DeviceNotifications? notifications,
  }) : tokenStore = tokenStore ?? const SecureTokenStore(),
       notifications = notifications ?? DeviceNotifications(api) {
    api.onUnauthorized = () {
      signOut();
    };
  }
  String get id => '${user?['id'] ?? ''}';
  String get name => user == null ? '' : displayName(user!);
  String get username =>
      '${user?['settings']?['username'] ?? user?['username'] ?? name.toLowerCase().replaceAll(' ', '.')}';
  Map<String, dynamic> get identity => {'userId': id, 'userType': role};
  bool get needsOnboarding =>
      user != null &&
      role == 'student' &&
      user?['settings']?['onboarding_completed'] != true;

  Future<void> initialize() async {
    startupError = null;
    loading = true;
    notifyListeners();
    try {
      final prefs = await SharedPreferences.getInstance();
      themeMode = ThemeMode.values.firstWhere(
        (e) => e.name == prefs.getString('theme'),
        orElse: () => ThemeMode.dark,
      );
      api.token = await tokenStore.read();
      if (api.token != null &&
          prefs.getString('brainet.provider') == 'google') {
        if (!await configureFirebase() ||
            FirebaseAuth.instance.currentUser == null) {
          await signOut();
        } else {
          api.refreshToken = () =>
              FirebaseAuth.instance.currentUser!.getIdToken();
        }
      }
      if (api.token != null) await refreshUser();
    } on ApiException catch (e) {
      if (e.status == 401 || e.status == 403) {
        await signOut();
      } else {
        startupError = e.message;
      }
    } catch (e, pile) {
      // Diagnostic temporaire (1.0.3) : cause technique affichée sous le message.
      final ligne = pile.toString().split('\n').firstWhere((l) => l.contains('package:'), orElse: () => '');
      startupError = 'Impossible de restaurer votre session. Réessayez.\n\nCause : ${e.runtimeType} — ${'$e'.length > 300 ? '${'$e'.substring(0, 300)}…' : e}${ligne.isEmpty ? '' : '\n$ligne'}';
    }
    loading = false;
    notifyListeners();
  }

  Future<void> refreshUser() async {
    final result = await api.get('/api/auth/me');
    user = Map<String, dynamic>.from(result['user']);
    role = result['role'] ?? 'student';
    final actives = user?['settings']?['notifications']?['enabled'] != false;
    unawaited(
      notifications
          .restore(id, enabled: actives)
          .then((_) => notifications.proposer(id, enabled: actives)),
    );
    notifyListeners();
  }

  Future<void> authenticate(String email, String password) async {
    final result = await api.post('/api/auth/unified-login', {
      'email': email.trim(),
      'password': password,
    });
    await accept(
      result['token'],
      Map<String, dynamic>.from(result['user']),
      result['userType'] ?? 'student',
    );
    await refreshUser();
  }

  Future<void> register(Map<String, dynamic> data) async {
    final result = await api.post('/api/auth/register', data);
    await accept(
      result['token'],
      Map<String, dynamic>.from(result['student']),
      'student',
    );
  }

  Future<void> accept(
    String token,
    Map<String, dynamic> profile,
    String type, {
    bool google = false,
  }) async {
    await notifications.detach();
    await tokenStore.write(token);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('brainet.provider', google ? 'google' : 'password');
    api.refreshToken = google
        ? () => FirebaseAuth.instance.currentUser!.getIdToken()
        : null;
    api.token = token;
    user = profile;
    role = type;
    notifyListeners();
  }

  Future<void> signOut() async {
    tempsReel.arreter();
    if (_signingOut) return;
    _signingOut = true;
    try {
      await notifications.detach();
      if (api.token != null) {
        try {
          await api
              .post('/api/auth/logout', {})
              .timeout(const Duration(seconds: 3));
        } catch (_) {
          /* Local sign-out must still work offline. */
        }
      }
      api.refreshToken = null;
      api.token = null;
      user = null;
      await tokenStore.clear();
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('brainet.provider');
      if (Firebase.apps.isNotEmpty) await FirebaseAuth.instance.signOut();
    } finally {
      _signingOut = false;
      notifyListeners();
    }
  }

  Future<void> setTheme(ThemeMode value) async {
    themeMode = value;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('theme', value.name);
    notifyListeners();
  }

  @override
  void dispose() {
    notifications.dispose();
    api.client.close();
    super.dispose();
  }

  Future<void> saveSettings(Map<String, dynamic> changes) async {
    await api.put('/api/students/$id/settings', {'settings': changes});
    await refreshUser();
  }

  Future<void> saveDraft(String key, Map<String, dynamic> value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('draft.$id.$key', jsonEncode(value));
  }

  /// Serialize read/modify/write so fast typing cannot overwrite another draft.
  Future<void> updateCreation(String draftId, Map<String, dynamic>? value) {
    final ownerId = id;
    final snapshot = value == null ? null : jsonDecode(jsonEncode(value));
    final operation = _draftWrites.then((_) async {
      final prefs = await SharedPreferences.getInstance();
      final key = 'draft.$ownerId.creations';
      final raw = prefs.getString(key);
      final all = raw == null
          ? <String, dynamic>{}
          : Map<String, dynamic>.from(jsonDecode(raw));
      if (snapshot == null) {
        all.remove(draftId);
      } else {
        all[draftId] = snapshot;
      }
      await prefs.setString(key, jsonEncode(all));
    });
    _draftWrites = operation.catchError((Object _) {});
    return operation;
  }

  Future<Map<String, dynamic>?> readDraft(String key) async {
    await _draftWrites;
    final prefs = await SharedPreferences.getInstance();
    final value = prefs.getString('draft.$id.$key');
    return value == null ? null : Map<String, dynamic>.from(jsonDecode(value));
  }

  Future<void> clearDraft(String key) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('draft.$id.$key');
  }
}

class SessionScope extends InheritedNotifier<Session> {
  const SessionScope({
    super.key,
    required Session session,
    required super.child,
  }) : super(notifier: session);
  static Session of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<SessionScope>()!.notifier!;
}
