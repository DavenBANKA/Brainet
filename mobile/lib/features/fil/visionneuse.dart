// 03A — section 16 : visionneuse photo et lecteur vidéo (plein écran, toujours sombre).
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:video_player/video_player.dart';

import '../../ui/icons.dart';
import '../../ui/pictos.dart';
import '../../ui/social_kit.dart';
import '../../ui/theme.dart';
import '../../ui/tokens.dart';

/// Croix de fermeture du Figma : deux diagonales sur toute la boîte de 23.
const picFermerImmersif = BrainetPictogramme(Size(23, 23), [
  BrainetForme('M 0,0 L 23,23 M 23,0 L 0,23', trait: BrainetRole.texte, epaisseur: 1.6),
]);

/// Thème sombre forcé + barre système claire.
class _Immersif extends StatelessWidget {
  const _Immersif({required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) => Theme(
        data: brainetTheme(Brightness.dark),
        child: AnnotatedRegion<SystemUiOverlayStyle>(
          value: SystemUiOverlayStyle.light,
          child: ColoredBox(color: BrainetColors.mediaNoir, child: child),
        ),
      );
}

/// En-tête 56 : fermer (44) · titre centré 13 · options (44), marges 12.
class _EnTeteImmersif extends StatelessWidget {
  const _EnTeteImmersif({required this.titre, required this.libelleFermer, this.onOptions, this.poidsTitre = 400});
  final String titre, libelleFermer;
  final VoidCallback? onOptions;
  final double poidsTitre;
  @override
  Widget build(BuildContext context) {
    final style = (poidsTitre == 400 ? BrainetText.regular13 : BrainetText.semi13).copyWith(color: BrainetColors.mediaBlanc);
    return SizedBox(
      height: 56,
      child: Stack(children: [
        Center(child: Text(titre, style: style)),
        Positioned(
          left: 12,
          top: 6,
          child: Touche(
            libelle: libelleFermer,
            onTap: () => Navigator.maybePop(context),
            child: const SizedBox.square(dimension: 44, child: Center(child: Pictogramme(picFermerImmersif, couleur: BrainetColors.mediaBlanc))),
          ),
        ),
        Positioned(
          right: 12,
          top: 6,
          child: Touche(
            libelle: 'Options',
            onTap: onOptions,
            child: const SizedBox.square(dimension: 44, child: TroisPoints(couleur: BrainetColors.mediaBlanc)),
          ),
        ),
      ]),
    );
  }
}

/// « 16A — Visionneuse photo » : photo 390 × 520, compteur, pseudo, actions, lieu.
class VisionneusePhoto extends StatefulWidget {
  const VisionneusePhoto({
    super.key,
    required this.p,
    this.index = 0,
    this.lieu = '',
    this.zoomee = false,
    this.commandesMasquees = false,
    this.onJaime,
    this.onCommenter,
    this.onPartager,
    this.onEnregistrer,
    this.onOptions,
  });
  final PublicationVue p;
  final int index;
  final String lieu;
  /// Captures : état « Photo zoomée » (×1,74 centré sur le sujet).
  final bool zoomee;
  final bool commandesMasquees;
  final VoidCallback? onJaime, onCommenter, onPartager, onEnregistrer, onOptions;

  static Future<void> ouvrir(BuildContext context, PublicationVue p, {int index = 0, VoidCallback? onJaime, VoidCallback? onCommenter, VoidCallback? onPartager, VoidCallback? onEnregistrer}) =>
      Navigator.of(context).push(PageRouteBuilder(
        opaque: true,
        pageBuilder: (_, __, ___) => VisionneusePhoto(
          p: p,
          index: index,
          lieu: _lieu(p),
          onJaime: onJaime,
          onCommenter: onCommenter,
          onPartager: onPartager,
          onEnregistrer: onEnregistrer,
        ),
        transitionsBuilder: (_, a, __, child) => FadeTransition(opacity: a, child: child),
      ));

  @override
  State<VisionneusePhoto> createState() => _VisionneusePhotoState();
}

String _lieu(PublicationVue p) {
  final s = p.source;
  if (s is Map && s['location'] is String) return s['location'] as String;
  return '';
}

class _VisionneusePhotoState extends State<VisionneusePhoto> {
  late final images = widget.p.medias.isNotEmpty ? widget.p.medias : [if (widget.p.media != null) widget.p.media!];
  late int index = widget.index.clamp(0, images.isEmpty ? 0 : images.length - 1);
  late bool masquees = widget.commandesMasquees;
  late final page = PageController(initialPage: index);
  late final zooms = [
    for (var i = 0; i < images.length; i++)
      TransformationController(widget.zoomee && i == index
          ? (Matrix4.identity()
            ..translateByDouble(-160, -100, 0, 1)
            ..scaleByDouble(680 / 390, 680 / 390, 1, 1))
          : null),
  ];
  bool get zoome => zooms.isNotEmpty && zooms[index].value.getMaxScaleOnAxis() > 1.01;

  @override
  void dispose() {
    page.dispose();
    for (final z in zooms) {
      z.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final haut = MediaQuery.paddingOf(context).top;
    final n = images.length;
    final position = [if (widget.lieu.isNotEmpty) widget.lieu, if (n > 1) '${index + 1} sur $n'].join(' · ');
    return _Immersif(
      child: Builder(builder: (context) {
        final c = BrainetColors.of(context);
        return Stack(children: [
          // Zone photo : 390 × 520 à 124 sous la barre système ; zoomée : 590 à 68.
          Positioned(
            left: 0,
            right: 0,
            top: haut + (zoome ? 68 : 124),
            height: zoome ? 590 : 520,
            child: GestureDetector(
              onTap: () => setState(() => masquees = !masquees),
              child: PageView.builder(
                controller: page,
                physics: zoome ? const NeverScrollableScrollPhysics() : null,
                itemCount: n,
                onPageChanged: (i) => setState(() => index = i),
                itemBuilder: (_, i) => ClipRect(
                  child: InteractiveViewer(
                    transformationController: zooms[i],
                    constrained: false,
                    minScale: 1,
                    maxScale: 4,
                    onInteractionEnd: (_) => setState(() {}),
                    child: Semantics(
                      image: true,
                      label: 'Photo ${i + 1} sur $n',
                      child: Container(
                        width: 390,
                        height: 520,
                        decoration: BoxDecoration(image: DecorationImage(image: images[i], fit: BoxFit.cover)),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
          if (!masquees) ...[
            Positioned(
              left: 0,
              right: 0,
              top: haut,
              child: _EnTeteImmersif(titre: n > 1 ? '${index + 1}/$n' : '', libelleFermer: 'Fermer la visionneuse', onOptions: widget.onOptions),
            ),
            Positioned(
              left: 0,
              right: 0,
              top: haut + 680,
              child: Column(children: [
                Text('@${widget.p.pseudo}', textAlign: TextAlign.center, style: BrainetText.medium13.copyWith(color: c.texte)),
                const SizedBox(height: 10),
                SizedBox(
                  height: 44,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    child: Row(children: [
                      _Bouton(widget.p.aime ? 'Retirer le j’aime' : 'J’aime', Pictogramme(widget.p.aime ? picJaimeActif : picJaime, taille: const Size(23, 23)), widget.onJaime),
                      _Bouton('Commenter', const Pictogramme(picCommenter, taille: Size(23, 23)), widget.onCommenter),
                      _Bouton('Partager', const Pictogramme(picPartager, taille: Size(23, 23)), widget.onPartager),
                      const Spacer(),
                      _Bouton(widget.p.enregistre ? 'Retirer des favoris' : 'Enregistrer', Pictogramme(widget.p.enregistre ? picFavoriActif : picFavori), widget.onEnregistrer),
                    ]),
                  ),
                ),
                const SizedBox(height: 10),
                if (position.isNotEmpty) Text(position, textAlign: TextAlign.center, style: BrainetText.petit12.copyWith(color: c.texteSecondaire)),
              ]),
            ),
          ],
        ]);
      }),
    );
  }
}

class _Bouton extends StatelessWidget {
  const _Bouton(this.libelle, this.icone, this.onTap);
  final String libelle;
  final Widget icone;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) => Touche(libelle: libelle, onTap: onTap, child: SizedBox.square(dimension: 44, child: Center(child: icone)));
}

enum EtatLecteur { lecture, pause, terminee, chargement, indisponible }

/// « 16B — Lecteur vidéo » : vidéo paysage 390 × 219,4, titre, progression, temps, son.
class LecteurVideo extends StatefulWidget {
  const LecteurVideo({
    super.key,
    required this.p,
    this.url,
    this.etat,
    this.position = Duration.zero,
    this.duree = Duration.zero,
    this.sonActif = true,
  });
  final PublicationVue p;
  final String? url;
  /// Captures : état imposé (sans lecteur réel).
  final EtatLecteur? etat;
  final Duration position, duree;
  final bool sonActif;

  static Future<void> ouvrir(BuildContext context, PublicationVue p, String? url) => Navigator.of(context).push(PageRouteBuilder(
        pageBuilder: (_, __, ___) => LecteurVideo(p: p, url: url),
        transitionsBuilder: (_, a, __, child) => FadeTransition(opacity: a, child: child),
      ));

  @override
  State<LecteurVideo> createState() => _LecteurVideoState();
}

class _LecteurVideoState extends State<LecteurVideo> {
  VideoPlayerController? video;
  late EtatLecteur etat = widget.etat ?? (widget.url == null ? EtatLecteur.indisponible : EtatLecteur.chargement);
  late Duration position = widget.position, duree = widget.duree;
  late bool son = widget.sonActif;

  @override
  void initState() {
    super.initState();
    if (widget.etat == null && widget.url != null) unawaited(_demarrer(widget.url!));
  }

  Future<void> _demarrer(String url) async {
    final v = VideoPlayerController.networkUrl(Uri.parse(url));
    video = v;
    try {
      await v.initialize();
      if (!mounted) return;
      v.addListener(_suivre);
      await v.setVolume(son ? 1 : 0);
      await v.play();
    } catch (_) {
      if (mounted) setState(() => etat = EtatLecteur.indisponible);
    }
  }

  void _suivre() {
    final v = video!.value;
    setState(() {
      duree = v.duration;
      position = v.position;
      if (v.hasError) {
        etat = EtatLecteur.indisponible;
      } else if (v.isCompleted || (duree > Duration.zero && position >= duree && !v.isPlaying)) {
        etat = EtatLecteur.terminee;
      } else if (v.isBuffering && !v.isPlaying) {
        etat = EtatLecteur.chargement;
      } else {
        etat = v.isPlaying ? EtatLecteur.lecture : EtatLecteur.pause;
      }
    });
  }

  @override
  void dispose() {
    video?.removeListener(_suivre);
    video?.dispose();
    super.dispose();
  }

  void _basculer() {
    final v = video;
    if (v == null) return;
    v.value.isPlaying ? v.pause() : v.play();
  }

  Future<void> _revoir() async {
    final v = video;
    if (v == null) return setState(() => etat = EtatLecteur.lecture);
    await v.seekTo(Duration.zero);
    await v.play();
  }

  void _son() {
    setState(() => son = !son);
    video?.setVolume(son ? 1 : 0);
  }

  String get _titre {
    if (widget.p.titre.isNotEmpty) return widget.p.titre;
    final t = widget.p.texte.trim();
    final fin = t.indexOf(RegExp(r'[.!?…]'));
    return fin > 0 ? t.substring(0, fin) : t;
  }

  static String _temps(Duration d) => '${d.inMinutes}:${(d.inSeconds % 60).toString().padLeft(2, '0')}';

  @override
  Widget build(BuildContext context) {
    final haut = MediaQuery.paddingOf(context).top;
    Widget rond(Widget enfant) => Container(
          width: 44,
          height: 44,
          decoration: const BoxDecoration(color: BrainetColors.mediaNoir, shape: BoxShape.circle),
          alignment: Alignment.center,
          child: enfant,
        );
    final avecImage = etat == EtatLecteur.lecture || etat == EtatLecteur.pause || etat == EtatLecteur.terminee;
    final v = video;
    return _Immersif(
      child: Builder(builder: (context) {
        final c = BrainetColors.of(context);
        return Stack(children: [
          Positioned(left: 0, right: 0, top: haut, child: _EnTeteImmersif(titre: '@${widget.p.pseudo}', libelleFermer: 'Fermer le lecteur')),
          Positioned(
            left: 0,
            right: 0,
            top: haut + 246,
            height: 219.4,
            child: GestureDetector(
              onTap: _basculer,
              child: Container(
                decoration: BoxDecoration(
                  color: BrainetColors.mediaSecondaire,
                  image: avecImage && widget.p.media != null && (v == null || !v.value.isInitialized)
                      ? DecorationImage(image: widget.p.media!, fit: BoxFit.cover)
                      : null,
                ),
                child: Stack(children: [
                  if (avecImage && v != null && v.value.isInitialized) Positioned.fill(child: FittedBox(fit: BoxFit.cover, clipBehavior: Clip.hardEdge, child: SizedBox.fromSize(size: v.value.size, child: VideoPlayer(v)))),
                  Positioned(
                    left: 0,
                    right: 0,
                    top: etat == EtatLecteur.indisponible ? 22 : 72,
                    child: switch (etat) {
                      EtatLecteur.lecture || EtatLecteur.pause => Center(
                          child: Touche(
                            libelle: etat == EtatLecteur.lecture ? 'Mettre en pause' : 'Lire',
                            onTap: _basculer,
                            child: rond(etat == EtatLecteur.lecture
                                ? const Pictogramme(picPause, couleur: BrainetColors.mediaBlanc)
                                : BrainetIcon(BrainetIcons.lecture, taille: 23, couleur: BrainetColors.mediaBlanc)),
                          ),
                        ),
                      EtatLecteur.terminee => Center(child: SizedBox(width: 144, child: BoutonPlein('Revoir', onTap: _revoir))),
                      EtatLecteur.chargement => Semantics(
                          liveRegion: true,
                          child: Column(children: [
                            const SizedBox.square(dimension: 44, child: Center(child: Pictogramme(picChargementVideo, couleur: BrainetColors.mediaBlanc))),
                            const SizedBox(height: 8),
                            Text('Chargement de la vidéo…', textAlign: TextAlign.center, style: BrainetText.regular13.copyWith(color: BrainetColors.mediaBlanc)),
                          ]),
                        ),
                      EtatLecteur.indisponible => Padding(
                          padding: const EdgeInsets.all(24),
                          child: Column(children: [
                            Pictogramme(picVideoIndisponible, couleur: BrainetColors.mediaBlanc, taille: const Size(36, 36)),
                            const SizedBox(height: 16),
                            Text('Média indisponible', textAlign: TextAlign.center, style: BrainetText.titre20.copyWith(color: BrainetColors.mediaBlanc)),
                            const SizedBox(height: 16),
                            Text('Cette vidéo ne peut plus être lue.', textAlign: TextAlign.center, style: BrainetText.menu14.copyWith(color: c.texteSecondaire)),
                          ]),
                        ),
                    },
                  ),
                ]),
              ),
            ),
          ),
          if (etat != EtatLecteur.indisponible)
            Positioned(
              left: 16,
              right: 16,
              top: haut + 650,
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Text(_titre, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.semi15.copyWith(color: c.texte)),
                const SizedBox(height: 14),
                _Progression(
                  part: duree.inMilliseconds == 0 ? 0 : position.inMilliseconds / duree.inMilliseconds,
                  onChercher: v == null ? null : (f) => v.seekTo(duree * f),
                ),
                const SizedBox(height: 14),
                SizedBox(
                  height: 44,
                  child: Row(children: [
                    Text('${_temps(position)} / ${_temps(duree)}', style: BrainetText.petit12.copyWith(color: c.texte)),
                    const Spacer(),
                    Touche(
                      libelle: son ? 'Couper le son' : 'Activer le son',
                      onTap: _son,
                      child: SizedBox.square(
                        dimension: 44,
                        child: Center(
                          child: son
                              ? BrainetIcon(BrainetIcons.volume, taille: 23, couleur: c.texte)
                              : Pictogramme(picSonCoupe, couleur: c.texte),
                        ),
                      ),
                    ),
                  ]),
                ),
              ]),
            ),
        ]);
      }),
    );
  }
}

/// Barre de 16 : piste 2 (secondaire), part écoulée (texte), repère de 12.
class _Progression extends StatelessWidget {
  const _Progression({required this.part, this.onChercher});
  final double part;
  final ValueChanged<double>? onChercher;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return LayoutBuilder(builder: (context, box) {
      final l = box.maxWidth;
      final p = borne(part, 0, 1);
      void chercher(Offset o) => onChercher?.call(borne(o.dx / l, 0, 1));
      return Semantics(
        slider: true,
        label: 'Progression',
        value: '${(p * 100).round()} %',
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTapDown: (d) => chercher(d.localPosition),
          onHorizontalDragUpdate: (d) => chercher(d.localPosition),
          child: SizedBox(
            height: 16,
            child: Stack(children: [
              Positioned(left: 0, right: 0, top: 7, height: 2, child: ColoredBox(color: c.texteSecondaire)),
              Positioned(left: 0, width: l * p, top: 7, height: 2, child: ColoredBox(color: c.texte)),
              Positioned(
                left: borne(l * p - 6, 0, l - 12),
                top: 2,
                child: Container(width: 12, height: 12, decoration: BoxDecoration(color: c.texte, shape: BoxShape.circle)),
              ),
            ]),
          ),
        ),
      );
    });
  }
}
