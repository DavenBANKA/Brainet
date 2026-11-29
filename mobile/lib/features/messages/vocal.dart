// Section 42 — Messages vocaux : enregistrement, aperçu, envoi, lecteur.
import 'dart:async';

import 'package:just_audio/just_audio.dart';
import 'package:flutter/material.dart';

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
  const LecteurVocal({super.key, this.position = '0:08', this.duree = '0:24', this.ecoute = 'Non écouté', this.vitesse = '1×', this.largeur = 278, this.onLire, this.enLecture = false, this.onVitesse, this.progression});
  final String position, duree, ecoute, vitesse;
  final double largeur;
  final VoidCallback? onLire, onVitesse;
  final bool enLecture;
  /// Avancement 0-1 (onde remplie jusque-là) ; null : onde du Figma.
  final double? progression;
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
            FormeOnde(largeur: largeur - 104, lues: progression == null ? 11 : (progression! * ((largeur - 104) / 6).floor()).round()),
            const Spacer(),
            GestureDetector(
              onTap: onVitesse,
              child: Semantics(button: onVitesse != null, label: 'Vitesse $vitesse', child: Text(vitesse, style: BrainetText.apercu12.copyWith(height: 14.5 / 12, color: c.texte))),
            ),
          ]),
        ),
        const SizedBox(height: 8),
        Row(children: [Text('$position / $duree', style: st), const Spacer(), Text(ecoute, style: st)]),
      ]),
    );
  }
}

/// Lecteur vocal branché : lecture du fichier audio (just_audio), position,
/// durée, vitesse 1× / 1,5× / 2× et état « Écouté ».
class LecteurVocalEnDirect extends StatefulWidget {
  const LecteurVocalEnDirect(this.url, {super.key, this.largeur = 262, this.moi = false});
  final String url;
  final double largeur;
  final bool moi;
  @override
  State<LecteurVocalEnDirect> createState() => _LecteurVocalEnDirectState();
}

class _LecteurVocalEnDirectState extends State<LecteurVocalEnDirect> {
  AudioPlayer? _lecteur;
  Duration _position = Duration.zero, _duree = Duration.zero;
  bool _lecture = false, _ecoute = false, _erreur = false;
  double _vitesse = 1;
  final _abonnements = <StreamSubscription<Object?>>[];

  Future<AudioPlayer> _pret() async {
    final l = _lecteur;
    if (l != null) return l;
    final n = _lecteur = AudioPlayer();
    _abonnements
      ..add(n.positionStream.listen((p) => mounted ? setState(() => _position = p) : null))
      ..add(n.durationStream.listen((d) => mounted ? setState(() => _duree = d ?? Duration.zero) : null))
      ..add(n.playerStateStream.listen((s) {
        if (!mounted) return;
        setState(() => _lecture = s.playing && s.processingState != ProcessingState.completed);
        if (s.processingState == ProcessingState.completed) {
          n.pause();
          n.seek(Duration.zero);
        }
      }));
    await n.setUrl(widget.url);
    return n;
  }

  Future<void> _basculer() async {
    try {
      final l = await _pret();
      if (l.playing) {
        await l.pause();
      } else {
        setState(() => _ecoute = true);
        await l.play();
      }
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  void _changerVitesse() {
    final v = _vitesse == 1 ? 1.5 : (_vitesse == 1.5 ? 2.0 : 1.0);
    setState(() => _vitesse = v);
    _lecteur?.setSpeed(v);
  }

  String _t(Duration d) => '${d.inMinutes}:${(d.inSeconds % 60).toString().padLeft(2, '0')}';

  @override
  void dispose() {
    for (final a in _abonnements) {
      a.cancel();
    }
    _lecteur?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final total = _duree.inMilliseconds;
    return LecteurVocal(
      largeur: widget.largeur,
      position: _t(_position),
      duree: total == 0 ? '–:––' : _t(_duree),
      vitesse: _vitesse == 1 ? '1×' : (_vitesse == 1.5 ? '1,5×' : '2×'),
      ecoute: _erreur ? 'Lecture impossible' : (widget.moi ? 'Envoyé' : (_ecoute ? 'Écouté' : 'Non écouté')),
      enLecture: _lecture,
      progression: total == 0 ? 0 : (_position.inMilliseconds / total).clamp(0, 1).toDouble(),
      onLire: _basculer,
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
