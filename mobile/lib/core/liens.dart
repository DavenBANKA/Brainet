// Liens Yann reçus de l'extérieur (WhatsApp, SMS, navigateur) : ouverts dans l'app.
// /publication/:id · /u/:pseudo · /profil/:pseudo · /live/:id · /lives/:id
import 'dart:async';

import 'package:app_links/app_links.dart';
import 'package:flutter/foundation.dart';

class LiensEntrants {
  LiensEntrants._();
  static final _al = AppLinks();
  static StreamSubscription<Uri>? _abo;
  static Uri? _enAttente;
  static void Function(Uri)? _ouvrir;

  static Future<void> installer() async {
    if (kIsWeb) return;
    try {
      final premier = await _al.getInitialLink();
      if (premier != null) _recu(premier);
      _abo ??= _al.uriLinkStream.listen(_recu, onError: (_) {});
    } catch (_) {}
  }

  static void _recu(Uri u) {
    final f = _ouvrir;
    f == null ? _enAttente = u : f(u);
  }

  /// Branche l'ouverture une fois la session prête ; un lien reçu avant est ouvert maintenant.
  static void brancher(void Function(Uri)? ouvrir) {
    _ouvrir = ouvrir;
    final u = _enAttente;
    if (ouvrir != null && u != null) {
      _enAttente = null;
      ouvrir(u);
    }
  }
}
