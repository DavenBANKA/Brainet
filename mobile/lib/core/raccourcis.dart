// Raccourcis de l'icône (appui long sur Yann dans le lanceur Android, comme Instagram) :
// Messages, Nouvelle publication, Activité, Moment.
import 'package:flutter/foundation.dart';
import 'package:quick_actions/quick_actions.dart';

class Raccourcis {
  Raccourcis._();
  static const _qa = QuickActions();
  static String? _enAttente;
  static void Function(String type)? _ouvrir;

  static Future<void> installer() async {
    if (kIsWeb || (defaultTargetPlatform != TargetPlatform.android && defaultTargetPlatform != TargetPlatform.iOS)) return;
    final ios = defaultTargetPlatform == TargetPlatform.iOS;
    try {
      await _qa.initialize((type) {
        final f = _ouvrir;
        f == null ? _enAttente = type : f(type);
      });
      await _qa.setShortcutItems([
        ShortcutItem(type: 'messages', localizedTitle: 'Messages', icon: ios ? null : 'raccourci_messages'),
        ShortcutItem(type: 'publication', localizedTitle: 'Nouvelle publication', icon: ios ? null : 'raccourci_publier'),
        ShortcutItem(type: 'activite', localizedTitle: 'Voir l’activité', icon: ios ? null : 'raccourci_activite'),
        ShortcutItem(type: 'moment', localizedTitle: 'Moment', icon: ios ? null : 'raccourci_moment'),
      ]);
    } catch (_) {}
  }

  /// Branche l'ouverture (session prête) ; un raccourci reçu avant est exécuté maintenant.
  static void brancher(void Function(String type)? ouvrir) {
    _ouvrir = ouvrir;
    final t = _enAttente;
    if (ouvrir != null && t != null) {
      _enAttente = null;
      ouvrir(t);
    }
  }
}
