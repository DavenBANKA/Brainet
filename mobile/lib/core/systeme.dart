// Fonctions natives Android : chiffre sur l'icône, service du partage d'écran.
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import 'session.dart';

class Systeme {
  Systeme._();
  static const _canal = MethodChannel('yann/systeme');
  static bool get _android => !kIsWeb && defaultTargetPlatform == TargetPlatform.android;

  /// Chiffre affiché sur l'icône de l'application (0 = aucun).
  static Future<void> pastille(int nombre) async {
    if (!_android) return;
    try {
      await _canal.invokeMethod('pastille', {'nombre': nombre.clamp(0, 999)});
    } catch (_) {}
  }

  /// Recalcule le chiffre : messages non lus + notifications non lues.
  static Future<void> actualiserPastille(Session s) async {
    if (s.user == null) return;
    var n = 0;
    try {
      final m = await s.api.get('/api/messages/unread-count');
      if (m is Map) n += int.tryParse('${m['unread'] ?? 0}') ?? 0;
    } catch (_) {}
    try {
      final l = await s.api.get('/api/students/${s.id}/notifications');
      final liste = l is List ? l : (l is Map && l['notifications'] is List ? l['notifications'] as List : const []);
      n += liste.whereType<Map>().where((x) => x['read'] != true && x['is_read'] != true).length;
    } catch (_) {}
    await pastille(n);
  }

  static Future<void> ecranDebut() async {
    if (!_android) return;
    try {
      await _canal.invokeMethod('ecranDebut');
      // Le service doit être au premier plan avant de demander la capture.
      await Future<void>.delayed(const Duration(milliseconds: 400));
    } catch (_) {}
  }

  static Future<void> ecranFin() async {
    if (!_android) return;
    try {
      await _canal.invokeMethod('ecranFin');
    } catch (_) {}
  }
}
