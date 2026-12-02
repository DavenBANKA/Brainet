import 'dart:convert';
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'suivis.dart';
import 'traduction.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'api.dart';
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
  /// Parcours d'accueil (conditions, pseudo…) : seulement pour un compte neuf.
  /// Un compte déjà utilisé ailleurs (site web) a un pseudo : on entre directement.
  bool get needsOnboarding {
    if (user == null || role != 'student') return false;
    final reglages = user?['settings'];
    if (user?['onboarding_completed'] == true || (reglages is Map && reglages['onboarding_completed'] == true)) return false;
    final pseudo = '${user?['username'] ?? (reglages is Map ? reglages['username'] : null) ?? ''}'.trim();
    return pseudo.isEmpty;
  }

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
      // Session Yann (90 jours, prolongée à chaque ouverture), y compris pour un compte Google :
      // on ne dépend plus de Firebase au démarrage, on entre directement dans l'app.
      api.token = await tokenStore.read();
      if (api.token != null) {
        await refreshUser();
        unawaited(_prolonger());
      }
    } on ApiException catch (e) {
      if (e.status == 401 || e.status == 403) {
        await signOut();
      } else {
        startupError = e.message;
      }
    } catch (_) {
      startupError = 'Impossible de restaurer votre session. Réessayez.';
    }
    loading = false;
    notifyListeners();
  }

  /// Nouveau jeton pour la même session (POST /api/auth/renew) : on reste connecté tant que l'app est utilisée.
  Future<void> _prolonger() async {
    try {
      final r = await api.post('/api/auth/renew', {});
      final t = r is Map ? r['token'] : null;
      if (t is String && t.isNotEmpty && api.token != null) {
        api.token = t;
        await tokenStore.write(t);
      }
    } catch (_) {
      // Hors ligne ou ancienne API : le jeton actuel reste valable.
    }
  }

  /// Prévient l'interface (après une connexion dont le profil n'a pas pu être relu).
  void prevenir() => notifyListeners();

  Future<void> refreshUser() async {
    final result = await api.get('/api/auth/me');
    user = Map<String, dynamic>.from(result['user']);
    role = result['role'] ?? 'student';
    final langue = user?['settings']?['language'];
    if (langue is String && langue.isNotEmpty) unawaited(Traduction.instance.definir(langue));
    final actives = user?['settings']?['notifications']?['enabled'] != false;
    unawaited(
      notifications
          .restore(id, enabled: actives)
          .then((_) => notifications.proposer(id, enabled: actives)),
    );
    unawaited(Suivis.instance.charger(this, forcer: true));
    notifyListeners();
  }

  Future<void> authenticate(String email, String password) async {
    final result = await api.post('/api/auth/unified-login', {
      'email': email.trim(),
      'password': password,
    });
    // Profil complet (/me) lu AVANT de prévenir l'interface : sinon l'écran
    // d'étapes s'affichait un instant, le temps de savoir que le profil est complet.
    await accept(
      result['token'],
      Map<String, dynamic>.from(result['user']),
      result['userType'] ?? 'student',
      notifier: false,
    );
    try {
      await refreshUser();
    } catch (_) {
      notifyListeners();
    }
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
    bool notifier = true,
  }) async {
    await notifications.detach();
    await tokenStore.write(token);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('brainet.provider', google ? 'google' : 'password');
    api.refreshToken = null;
    api.token = token;
    user = profile;
    role = type;
    if (notifier) notifyListeners();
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
