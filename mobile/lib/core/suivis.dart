// Abonnements du membre connecté, partagés par tous les écrans (fil, Reels, profil,
// recherche, suggestions, lives) : s'abonner quelque part se voit partout, et l'on
// ne se propose jamais de se suivre soi-même.
import 'package:flutter/foundation.dart';

import 'session.dart';

class Suivis extends ChangeNotifier {
  Suivis._();
  static final instance = Suivis._();

  final _ids = <String>{};
  String? _pour;

  /// Mes propres clés (uuid et uid).
  static Set<String> moi(Session s) => {s.id, '${s.user?['uid'] ?? ''}', '${s.user?['id'] ?? ''}'}..removeWhere((k) => k.isEmpty || k == 'null');

  static bool estMoi(Session s, String? id) => id != null && id.isNotEmpty && moi(s).contains(id);

  bool suit(String? id) => id != null && id.isNotEmpty && _ids.contains(id);

  /// Charge la liste une fois par session (puis à la demande).
  Future<void> charger(Session s, {bool forcer = false}) async {
    if (s.user == null) return;
    if (!forcer && _pour == s.id) return;
    _pour = s.id;
    try {
      final r = await s.api.get('/api/social/following/${s.id}/student');
      final l = r is List ? r : (r is Map && r['following'] is List ? r['following'] as List : const []);
      _ids.clear();
      for (final row in l.whereType<Map>()) {
        _ids.add('${row['following_id'] ?? ''}');
        final p = row['profile'];
        if (p is Map) {
          _ids.addAll(['${p['id'] ?? ''}', '${p['uid'] ?? ''}']);
        }
      }
      _ids.removeWhere((k) => k.isEmpty || k == 'null');
      notifyListeners();
    } catch (_) {}
  }

  /// Après un appui « Suivre / Abonné » : état connu partout.
  void maj(Iterable<String?> ids, bool suivi) {
    for (final id in ids) {
      if (id == null || id.isEmpty) continue;
      suivi ? _ids.add(id) : _ids.remove(id);
    }
    notifyListeners();
  }

  /// Bascule l'abonnement (POST /api/social/follow) et renvoie le nouvel état.
  Future<bool> basculer(Session s, String id, {Iterable<String?> autres = const []}) async {
    final r = await s.api.post('/api/social/follow', {'followerId': s.id, 'followerType': s.identity['userType'] ?? 'student', 'followingId': id, 'followingType': 'student'});
    final suivi = r is Map && r.containsKey('followed') ? r['followed'] == true : !suit(id);
    maj([id, ...autres], suivi);
    return suivi;
  }
}
