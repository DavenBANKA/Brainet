// Temps réel de Yann : flux d'événements du serveur (SSE, GET /api/realtime/stream).
// Une seule connexion par session, reconnexion automatique (1 s → 30 s), arrêt à la
// déconnexion. Les écrans s'abonnent avec `ecouter(['message:new', …], (e) {…})`.
import 'dart:async';
import 'dart:convert';
import 'dart:io' show Platform;

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import 'api.dart';

class EvenementTempsReel {
  const EvenementTempsReel(this.type, this.donnees);
  final String type;
  final Map<String, dynamic> donnees;
}

class TempsReel {
  TempsReel(this.api);
  final BrainetApi api;
  final _flux = StreamController<EvenementTempsReel>.broadcast();
  http.Client? _client;
  StreamSubscription<String>? _lecture;
  Timer? _relance;
  Duration _attente = const Duration(seconds: 1);
  bool _actif = false;

  Stream<EvenementTempsReel> get flux => _flux.stream;

  /// Aucun flux pendant les tests (pas de serveur, pas de minuteries pendantes).
  static bool get _enTest => !kIsWeb && Platform.environment.containsKey('FLUTTER_TEST');

  /// Abonne [f] aux événements dont le type commence par l'un des [prefixes].
  StreamSubscription<EvenementTempsReel> ecouter(List<String> prefixes, void Function(EvenementTempsReel) f) =>
      flux.where((e) => prefixes.any(e.type.startsWith)).listen(f);

  void demarrer() {
    if (_actif || _enTest) return;
    _actif = true;
    _connecter();
  }

  void arreter() {
    _actif = false;
    _relance?.cancel();
    _lecture?.cancel();
    _lecture = null;
    _client?.close();
    _client = null;
  }

  /// Pour les tests : injecte un événement comme s'il venait du serveur.
  @visibleForTesting
  void emettre(String type, Map<String, dynamic> donnees) => _flux.add(EvenementTempsReel(type, donnees));

  Future<void> _connecter() async {
    if (!_actif || _lecture != null) return;
    try {
      if (api.refreshToken != null) api.token = await api.refreshToken!();
      final jeton = api.token;
      if (jeton == null) return _planifier();
      final client = _client = http.Client();
      final req = http.Request('GET', api.uri('/api/realtime/stream'))
        ..headers['Accept'] = 'text/event-stream'
        ..headers['Authorization'] = 'Bearer $jeton';
      final rep = await client.send(req);
      if (rep.statusCode == 401 || rep.statusCode == 403) {
        _actif = false;
        return;
      }
      if (rep.statusCode != 200) return _planifier();
      _attente = const Duration(seconds: 1);
      var type = 'message';
      final donnees = <String>[];
      _lecture = rep.stream.transform(utf8.decoder).transform(const LineSplitter()).listen(
        (ligne) {
          if (ligne.isEmpty) {
            if (donnees.isNotEmpty) {
              try {
                final d = jsonDecode(donnees.join('\n'));
                _flux.add(EvenementTempsReel(type, d is Map ? Map<String, dynamic>.from(d) : const {}));
              } catch (_) {/* charge illisible */}
            }
            type = 'message';
            donnees.clear();
          } else if (ligne.startsWith('event:')) {
            type = ligne.substring(6).trim();
          } else if (ligne.startsWith('data:')) {
            donnees.add(ligne.substring(5).trimLeft());
          }
        },
        onDone: () {
          _lecture = null;
          _planifier();
        },
        onError: (_) {
          _lecture = null;
          _planifier();
        },
        cancelOnError: true,
      );
    } catch (_) {
      _lecture = null;
      _planifier();
    }
  }

  void _planifier() {
    if (!_actif) return;
    _relance?.cancel();
    _relance = Timer(_attente, _connecter);
    final s = _attente.inSeconds * 2;
    _attente = Duration(seconds: s > 30 ? 30 : s);
  }
}
