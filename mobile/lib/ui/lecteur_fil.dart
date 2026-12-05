// Vidéo du fil façon Instagram : lecture automatique et sans son dès qu'elle
// est visible, en boucle, pause quand elle sort de l'écran. Pas de bouton
// pause : un appui coupe ou remet le son (réglage commun à tout le fil), une
// pastille discrète en bas à droite l'indique.
import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';
import 'package:visibility_detector/visibility_detector.dart';

/// Son du fil : coupé par défaut, partagé par toutes les vidéos (Instagram).
final sonDuFil = ValueNotifier<bool>(false);
/// Économiseur de données : les vidéos du fil ne se chargent qu'après un appui.
final economieDonnees = ValueNotifier<bool>(false);

class VideoFil extends StatefulWidget {
  const VideoFil({super.key, required this.url, required this.id, this.couverture, this.onOuvrir});
  final String url, id;
  final ImageProvider? couverture;
  /// Appui long : ouvrir la vidéo en plein écran.
  final VoidCallback? onOuvrir;
  @override
  State<VideoFil> createState() => _VideoFilState();
}

class _VideoFilState extends State<VideoFil> with SingleTickerProviderStateMixin {
  VideoPlayerController? _c;
  bool _pret = false, _visible = false, _erreur = false, _demandee = false;
  bool get _attenteAppui => economieDonnees.value && !_demandee && _c == null;
  late final AnimationController _flash = AnimationController(vsync: this, duration: const Duration(milliseconds: 900));

  @override
  void initState() {
    super.initState();
    sonDuFil.addListener(_appliquerSon);
  }

  Future<void> _preparer() async {
    if (_c != null) return;
    final c = _c = VideoPlayerController.networkUrl(Uri.parse(widget.url), videoPlayerOptions: VideoPlayerOptions(mixWithOthers: true));
    try {
      // Sans réponse en 25 s : état d'erreur (plutôt qu'un chargement sans fin).
      await c.initialize().timeout(const Duration(seconds: 25));
      await c.setLooping(true);
      await c.setVolume(sonDuFil.value ? 1 : 0);
      if (!mounted) return;
      setState(() => _pret = true);
      if (_visible) await c.play();
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  void _appliquerSon() {
    _c?.setVolume(sonDuFil.value ? 1 : 0);
    if (mounted) setState(() {});
  }

  void _visibilite(VisibilityInfo i) {
    final v = i.visibleFraction > 0.6;
    if (v == _visible) return;
    _visible = v;
    if (v) {
      if (_attenteAppui) {
        if (mounted) setState(() {});
        return;
      }
      _preparer();
      if (_pret) _c?.play();
    } else {
      _c?.pause();
    }
  }

  void _basculerSon() {
    sonDuFil.value = !sonDuFil.value;
    _flash.forward(from: 0);
  }

  @override
  void dispose() {
    sonDuFil.removeListener(_appliquerSon);
    _flash.dispose();
    _c?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = _c;
    final ratio = _pret && c != null ? c.value.aspectRatio.clamp(0.8, 1.91) : 16 / 9;
    final son = sonDuFil.value;
    return VisibilityDetector(
      key: ValueKey('video-fil-${widget.id}'),
      onVisibilityChanged: _visibilite,
      child: GestureDetector(
        onTap: () {
          if (_attenteAppui) {
            setState(() => _demandee = true);
            _preparer();
            return;
          }
          _basculerSon();
        },
        onLongPress: widget.onOuvrir,
        child: AspectRatio(
          aspectRatio: ratio.toDouble(),
          child: Stack(fit: StackFit.expand, children: [
            ColoredBox(
              color: Colors.black,
              child: widget.couverture == null ? null : Image(image: widget.couverture!, fit: BoxFit.cover, gaplessPlayback: true),
            ),
            if (_pret && c != null && c.value.size.isEmpty)
              Center(child: AspectRatio(aspectRatio: c.value.aspectRatio > 0 ? c.value.aspectRatio : 16 / 9, child: VideoPlayer(c)))
            else if (_pret && c != null)
              FittedBox(
                fit: BoxFit.cover,
                clipBehavior: Clip.hardEdge,
                child: SizedBox(width: c.value.size.width, height: c.value.size.height, child: VideoPlayer(c)),
              ),
            if (_attenteAppui)
              const Center(
                child: DecoratedBox(
                  decoration: BoxDecoration(color: Color(0x8C000000), shape: BoxShape.circle),
                  child: Padding(padding: EdgeInsets.all(14), child: Icon(Icons.play_arrow_rounded, color: Colors.white, size: 36)),
                ),
              )
            else if (!_pret && !_erreur && _visible)
              const Center(child: SizedBox(width: 26, height: 26, child: CircularProgressIndicator(strokeWidth: 2.2, color: Colors.white70))),
            if (_erreur)
              Center(
                child: GestureDetector(
                  onTap: () {
                    final ancien = _c;
                    _c = null;
                    ancien?.dispose();
                    setState(() => _erreur = false);
                    _preparer();
                  },
                  child: Column(mainAxisSize: MainAxisSize.min, children: const [
                    Icon(Icons.refresh_rounded, color: Colors.white, size: 34),
                    SizedBox(height: 6),
                    Text('Vidéo indisponible · Réessayer', style: TextStyle(color: Colors.white, fontSize: 13, shadows: [Shadow(blurRadius: 4)])),
                  ]),
                ),
              ),
            // Grand pictogramme bref au centre quand on change le son.
            Center(
              child: FadeTransition(
                opacity: TweenSequence([
                  TweenSequenceItem(tween: Tween(begin: 0.0, end: 1.0), weight: 15),
                  TweenSequenceItem(tween: ConstantTween(1.0), weight: 45),
                  TweenSequenceItem(tween: Tween(begin: 1.0, end: 0.0), weight: 40),
                ]).animate(_flash),
                child: Container(
                  width: 64,
                  height: 64,
                  decoration: const BoxDecoration(color: Color(0x8C000000), shape: BoxShape.circle),
                  child: Icon(son ? Icons.volume_up_rounded : Icons.volume_off_rounded, color: Colors.white, size: 32),
                ),
              ),
            ),
            // Pastille du son (Instagram) : petite, sombre, en bas à droite.
            Positioned(
              right: 10,
              bottom: 10,
              child: Semantics(
                button: true,
                label: son ? 'Couper le son' : 'Activer le son',
                child: GestureDetector(
                  onTap: _basculerSon,
                  child: Container(
                    width: 28,
                    height: 28,
                    decoration: const BoxDecoration(color: Color(0x99262626), shape: BoxShape.circle),
                    child: Icon(son ? Icons.volume_up_rounded : Icons.volume_off_rounded, color: Colors.white, size: 15),
                  ),
                ),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}
