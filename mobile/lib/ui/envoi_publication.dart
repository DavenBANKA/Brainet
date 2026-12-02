// Suivi d'une publication en cours (Publication, Moment, Reel, Combiné, Mémo) :
// bandeau en haut de l'application avec le pourcentage, puis « Publié » ou l'erreur.
import 'dart:async';
import 'dart:typed_data';

import 'package:flutter/material.dart';

import 'tokens.dart';

class EtatEnvoi {
  const EtatEnvoi({required this.libelle, this.progression = 0, this.miniature, this.fini = false, this.erreur});
  final String libelle;
  final double progression;
  final Uint8List? miniature;
  final bool fini;
  final String? erreur;
}

class EnvoiPublication extends ValueNotifier<EtatEnvoi?> {
  EnvoiPublication._() : super(null);
  static final instance = EnvoiPublication._();
  Timer? _fermeture;

  void debut(String libelle, {Uint8List? miniature}) {
    _fermeture?.cancel();
    value = EtatEnvoi(libelle: libelle, miniature: miniature);
  }

  void avance(double p) {
    final v = value;
    if (v == null || v.fini) return;
    value = EtatEnvoi(libelle: v.libelle, miniature: v.miniature, progression: p.clamp(0, 1).toDouble());
  }

  void termine() {
    final v = value;
    value = EtatEnvoi(libelle: 'Publié', miniature: v?.miniature, progression: 1, fini: true);
    _fermer(const Duration(seconds: 3));
  }

  void echec(Object e) {
    final v = value;
    value = EtatEnvoi(libelle: v?.libelle ?? 'Publication', miniature: v?.miniature, progression: v?.progression ?? 0, fini: true, erreur: 'Échec de la publication. Réessayez.');
    _fermer(const Duration(seconds: 5));
  }

  void _fermer(Duration d) {
    _fermeture?.cancel();
    _fermeture = Timer(d, () => value = null);
  }

  /// Exécute [travail] en affichant sa progression ; l'erreur est relancée.
  Future<T> suivre<T>(String libelle, Future<T> Function(void Function(double) avance) travail, {Uint8List? miniature}) async {
    debut(libelle, miniature: miniature);
    try {
      final r = await travail(avance);
      termine();
      return r;
    } catch (e) {
      echec(e);
      rethrow;
    }
  }
}

/// Bandeau superposé à toute l'application.
class BandeauEnvoi extends StatelessWidget {
  const BandeauEnvoi({super.key, required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) {
    return Stack(children: [
      child,
      ValueListenableBuilder<EtatEnvoi?>(
        valueListenable: EnvoiPublication.instance,
        builder: (context, e, _) => AnimatedSwitcher(
          duration: const Duration(milliseconds: 220),
          child: e == null
              ? const SizedBox.shrink()
              : Align(
                  key: const ValueKey('envoi'),
                  alignment: Alignment.topCenter,
                  child: SafeArea(child: _Carte(e)),
                ),
        ),
      ),
    ]);
  }
}

class _Carte extends StatelessWidget {
  const _Carte(this.e);
  final EtatEnvoi e;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final erreur = e.erreur != null;
    final pct = (e.progression * 100).round();
    return Material(
      color: Colors.transparent,
      child: Container(
        margin: const EdgeInsets.fromLTRB(12, 8, 12, 0),
        padding: const EdgeInsets.fromLTRB(10, 10, 14, 10),
        decoration: BoxDecoration(
          color: c.fond,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: c.bordure),
          boxShadow: const [BoxShadow(color: Color(0x33000000), blurRadius: 18, offset: Offset(0, 6))],
        ),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Row(children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(6),
              child: SizedBox.square(
                dimension: 38,
                child: e.miniature != null
                    ? Image.memory(e.miniature!, fit: BoxFit.cover, gaplessPlayback: true, errorBuilder: (_, _, _) => ColoredBox(color: c.bordure))
                    : ColoredBox(color: c.bordure, child: Icon(Icons.image_outlined, size: 18, color: c.texte)),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                erreur ? e.erreur! : (e.fini ? 'Publié' : '${e.libelle} en cours… $pct %'),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(color: erreur ? const Color(0xFFED4956) : c.texte, fontSize: 14, fontWeight: FontWeight.w600),
              ),
            ),
            if (e.fini && !erreur) const Icon(Icons.check_circle, color: Color(0xFF2EB872), size: 20),
            if (erreur) const Icon(Icons.error_outline, color: Color(0xFFED4956), size: 20),
          ]),
          if (!e.fini) ...[
            const SizedBox(height: 8),
            ClipRRect(
              borderRadius: BorderRadius.circular(2),
              child: LinearProgressIndicator(
                value: e.progression <= 0 ? null : e.progression,
                minHeight: 3,
                backgroundColor: c.bordure,
                valueColor: const AlwaysStoppedAnimation(Color(0xFF0095F6)),
              ),
            ),
          ],
        ]),
      ),
    );
  }
}
