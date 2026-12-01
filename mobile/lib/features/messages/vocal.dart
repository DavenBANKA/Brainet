// Section 42 — Messages vocaux : enregistrement, aperçu, envoi, lecteur.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:just_audio/just_audio.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'messages_screen.dart';

/// Forme d'onde : 28 barres de 3 (gouttière 3), hauteur 36 ; [lues] barres pleines.
class FormeOnde extends StatelessWidget {
  const FormeOnde({super.key, this.lues = 11, this.largeur = 174});
  final int lues;
  final double largeur;
  static double hauteurBarre(int i) => i == 0 ? 8 : (i.isOdd ? 21 - (i - 1) / 2 : 34 - (i - 2) / 2);
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return ExcludeSemantics(child: CustomPaint(size: Size(largeur, 36), painter: _Onde(lues, c.texte, c.texteSecondaire)));
  }
}

class _Onde extends CustomPainter {
  _Onde(this.lues, this.plein, this.vide);
  final int lues;
  final Color plein, vide;
  @override
  void paint(Canvas canvas, Size size) {
    for (var i = 0; i < 28; i++) {
      final h = FormeOnde.hauteurBarre(i);
      final x = i * 6.0;
      if (x + 3 > size.width) break;
      canvas.drawRRect(
        RRect.fromRectAndRadius(Rect.fromLTWH(x, (36 - h) / 2, 3, h), const Radius.circular(2)),
        Paint()..color = i < lues ? plein : vide,
      );
    }
  }

  @override
  bool shouldRepaint(_Onde o) => o.lues != lues || o.plein != plein || o.vide != vide;
}

/// Lecteur vocal (bulle 278 × 89) : lecture, onde, vitesse, durée et état d'écoute.
class LecteurVocal extends StatelessWidget {
  const LecteurVocal({
    super.key,
    this.position = '0:08',
    this.duree = '0:24',
    this.ecoute = 'Non écouté',
    this.vitesse = '1×',
    this.largeur = 278,
    this.onLire,
    this.lues = 11,
    this.enLecture = false,
    this.onVitesse,
  });
  final String position, duree, ecoute, vitesse;
  final double largeur;
  final VoidCallback? onLire, onVitesse;

  /// Barres de l'onde déjà lues (sur 28).
  final int lues;

  /// En lecture : la commande devient « Pause ».
  final bool enLecture;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final st = BrainetText.regular11.copyWith(color: c.texteSecondaire);
    return Container(
      width: largeur,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: c.surfaceTertiaire, borderRadius: BorderRadius.circular(16)),
      foregroundDecoration: BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: c.bordure)),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        SizedBox(
          height: 44,
          child: Row(children: [
            BoutonIcone(enLecture ? BrainetIcons.pause : BrainetIcons.lecture, libelle: enLecture ? 'Mettre en pause' : 'Lire le message vocal', onTap: onLire),
            const SizedBox(width: 8),
            FormeOnde(largeur: largeur - 104, lues: lues),
            const Spacer(),
            Semantics(
              button: onVitesse != null,
              label: onVitesse == null ? null : 'Vitesse de lecture $vitesse',
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: onVitesse,
                child: Text(vitesse, style: BrainetText.apercu12.copyWith(height: 14.5 / 12, color: c.texte)),
              ),
            ),
          ]),
        ),
        const SizedBox(height: 8),
        Row(children: [Text('$position / $duree', style: st), const Spacer(), Text(ecoute, style: st)]),
      ]),
    );
  }
}

/// Vocal réel : lecture, pause, progression sur l'onde, vitesse (1×, 1,5×, 2×) et état d'écoute.
class VocalEnDirect extends StatefulWidget {
  const VocalEnDirect(this.url, {super.key, this.largeur = 262, this.moi = false});
  final String url;
  final double largeur;
  final bool moi;

  /// Vocaux écoutés pendant la session (l'API ne garde pas cet état).
  static final ecoutes = <String>{};

  @override
  State<VocalEnDirect> createState() => _VocalEnDirectState();
}

class _VocalEnDirectState extends State<VocalEnDirect> {
  AudioPlayer? _lecteur;
  final _abonnements = <StreamSubscription<dynamic>>[];
  Duration _position = Duration.zero, _duree = Duration.zero;
  bool _enLecture = false, _echec = false;
  double _vitesse = 1;

  AudioPlayer _ouvrir() {
    final l = _lecteur;
    if (l != null) return l;
    final n = AudioPlayer();
    _abonnements
      ..add(n.positionStream.listen((p) {
        if (mounted) setState(() => _position = p);
      }))
      ..add(n.durationStream.listen((d) {
        if (mounted && d != null) setState(() => _duree = d);
      }))
      ..add(n.playerStateStream.listen((s) {
        if (!mounted) return;
        final fini = s.processingState == ProcessingState.completed;
        setState(() => _enLecture = s.playing && !fini);
        if (fini) {
          n.pause();
          n.seek(Duration.zero);
        }
      }));
    return _lecteur = n;
  }

  Future<void> _basculer() async {
    final l = _ouvrir();
    try {
      if (l.audioSource == null) await l.setUrl(widget.url);
      if (l.playing) {
        await l.pause();
      } else {
        if (!widget.moi) setState(() => VocalEnDirect.ecoutes.add(widget.url));
        unawaited(l.play());
      }
    } catch (_) {
      if (mounted) setState(() => _echec = true);
    }
  }

  void _changerVitesse() {
    setState(() => _vitesse = _vitesse == 1 ? 1.5 : (_vitesse == 1.5 ? 2 : 1));
    _lecteur?.setSpeed(_vitesse);
  }

  @override
  void dispose() {
    for (final a in _abonnements) {
      a.cancel();
    }
    _lecteur?.dispose();
    super.dispose();
  }

  static String _temps(Duration d) => '${d.inMinutes}:${(d.inSeconds % 60).toString().padLeft(2, '0')}';

  @override
  Widget build(BuildContext context) {
    final total = _duree.inMilliseconds;
    final lues = total == 0 ? 0 : (28 * _position.inMilliseconds / total).round().clamp(0, 28);
    final ecoute = _echec
        ? 'Audio indisponible'
        : widget.moi
            ? 'Envoyé'
            : (VocalEnDirect.ecoutes.contains(widget.url) ? 'Écouté' : 'Non écouté');
    return LecteurVocal(
      largeur: widget.largeur,
      position: _temps(_position),
      duree: total == 0 ? '--:--' : _temps(_duree),
      ecoute: ecoute,
      vitesse: _vitesse == 1.5 ? '1,5×' : '${_vitesse.toInt()}×',
      lues: lues,
      enLecture: _enLecture,
      onLire: _echec ? null : _basculer,
      onVitesse: _changerVitesse,
    );
  }
}

/// Bouton contour rouge (« Supprimer »).
class BoutonDanger extends StatelessWidget {
  const BoutonDanger(this.libelle, {super.key, this.onTap});
  final String libelle;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          height: 48,
          decoration: BoxDecoration(color: c.fond, borderRadius: BorderRadius.circular(12)),
          foregroundDecoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: BrainetColors.dangerPlein)),
          alignment: Alignment.center,
          child: Text(libelle, style: BrainetText.semi15.copyWith(color: rougeMessages(context))),
        ),
      ),
    );
  }
}

/// Panneau d'enregistrement (surface tertiaire, rayon 16, marge 16, espacement 16).
class PanneauVocal extends StatelessWidget {
  const PanneauVocal({super.key, required this.titre, this.commande, this.duree = '0:24', this.enfants = const []});
  final String titre;

  /// Icône de la commande principale ; null : pas de ligne d'onde.
  final BrainetIconData? commande;
  final String duree;
  final List<Widget> enfants;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: c.surfaceTertiaire, borderRadius: BorderRadius.circular(16)),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Semantics(header: true, child: Text(titre, style: BrainetText.regular13h189.copyWith(fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)], color: c.texte))),
        if (commande != null) ...[
          const SizedBox(height: 16),
          SizedBox(
            height: 44,
            child: Row(children: [
              BoutonIcone(commande!, libelle: titre),
              const SizedBox(width: 12),
              const FormeOnde(),
              const SizedBox(width: 12),
              Expanded(child: Text(duree, style: BrainetText.titre16.copyWith(height: 23.2 / 16, color: c.texte))),
            ]),
          ),
        ],
        for (final e in enfants) ...[const SizedBox(height: 16), e],
      ]),
    );
  }
}
