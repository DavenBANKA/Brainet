// « Créer » façon Instagram : le bouton + ouvre directement cette page.
// Galerie intégrée (aperçu en grand, albums, sélection multiple, appareil photo)
// et sélecteur de format en bas : Publication · Moment · Reel · Combiné · Mémo.
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:photo_manager/photo_manager.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import '../profil/personnes.dart' show PersonneVue;
import 'cadrage.dart';
import 'galerie.dart' show GalerieScreen, MediaGalerie;
import 'legende.dart';
import 'memo.dart';
import 'moment.dart';
import 'parcours_combine.dart';
import 'publier.dart';
import 'reel_creation.dart';

enum FormatCreer { publication, moment, reel, combine, memo }

extension on FormatCreer {
  String get libelle => switch (this) {
        FormatCreer.publication => 'PUBLICATION',
        FormatCreer.moment => 'MOMENT',
        FormatCreer.reel => 'REEL',
        FormatCreer.combine => 'COMBINÉ',
        FormatCreer.memo => 'MÉMO',
      };
}

/// Page « Créer » : ouvre la galerie au format demandé ('publication', 'reel', 'moment', 'combine', 'memo').
class CreerScreen extends StatefulWidget {
  const CreerScreen({super.key, this.format = 'publication'});
  final String format;

  static Future<void> ouvrir(BuildContext context, {String format = 'publication'}) =>
      Navigator.of(context).push(MaterialPageRoute(fullscreenDialog: true, builder: (_) => CreerScreen(format: format)));

  @override
  State<CreerScreen> createState() => _CreerScreenState();
}

class _CreerScreenState extends State<CreerScreen> {
  late FormatCreer format = switch (widget.format) {
    'reel' => FormatCreer.reel,
    'moment' => FormatCreer.moment,
    'combine' => FormatCreer.combine,
    'memo' || 'text' => FormatCreer.memo,
    _ => FormatCreer.publication,
  };

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final corps = switch (format) {
      FormatCreer.publication => GalerieIntegree(key: const ValueKey('p'), format: FormatCreer.publication),
      FormatCreer.moment => GalerieIntegree(key: const ValueKey('m'), format: FormatCreer.moment),
      FormatCreer.reel => GalerieIntegree(key: const ValueKey('r'), format: FormatCreer.reel),
      FormatCreer.combine => const ParcoursCombine(),
      FormatCreer.memo => const SafeArea(bottom: false, child: MemoScreen()),
    };
    return Scaffold(
      backgroundColor: c.fond,
      body: Column(children: [
        Expanded(child: corps),
        _SelecteurFormat(actif: format, onChoisir: (f) => setState(() => format = f)),
      ]),
    );
  }
}

/// Bande du bas : formats en capitales, l'actif en blanc au centre (Instagram).
class _SelecteurFormat extends StatelessWidget {
  const _SelecteurFormat({required this.actif, required this.onChoisir});
  final FormatCreer actif;
  final ValueChanged<FormatCreer> onChoisir;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Container(
      color: c.fond,
      padding: EdgeInsets.only(bottom: MediaQuery.paddingOf(context).bottom),
      height: 52 + MediaQuery.paddingOf(context).bottom,
      child: Center(
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          child: Container(
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(22)),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              for (final f in FormatCreer.values)
                Semantics(
                  button: true,
                  selected: f == actif,
                  label: f.libelle,
                  excludeSemantics: true,
                  child: GestureDetector(
                    onTap: () => onChoisir(f),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 180),
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      decoration: BoxDecoration(color: f == actif ? c.texte : Colors.transparent, borderRadius: BorderRadius.circular(18)),
                      child: Text(f.libelle,
                          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, letterSpacing: .4, color: f == actif ? c.fond : c.texteSecondaire)),
                    ),
                  ),
                ),
            ]),
          ),
        ),
      ),
    );
  }
}

/// Galerie de l'appareil intégrée (Publication, Moment, Reel).
class GalerieIntegree extends StatefulWidget {
  const GalerieIntegree({super.key, required this.format});
  final FormatCreer format;
  @override
  State<GalerieIntegree> createState() => _GalerieIntegreeState();
}

class _GalerieIntegreeState extends State<GalerieIntegree> {
  static const _parPage = 80, _maximum = 10;
  List<AssetPathEntity> _albums = const [];
  AssetPathEntity? _album;
  final _assets = <AssetEntity>[];
  final _locaux = <MediaGalerie>[]; // photos prises avec l'appareil
  final _vignettes = <String, Future<Uint8List?>>{};
  int _page = 0;
  bool _fin = false, _charge = false, _multiple = false, _limitee = false;
  String? _refus;
  final _selection = <Object>[]; // AssetEntity ou MediaGalerie
  Object? _apercu;

  bool get _video => widget.format == FormatCreer.reel;
  bool get _multi => widget.format == FormatCreer.publication && _multiple;

  @override
  void initState() {
    super.initState();
    _ouvrir();
  }

  Future<void> _ouvrir() async {
    try {
      final ps = await PhotoManager.requestPermissionExtend();
      if (!mounted) return;
      if (!ps.hasAccess) {
        setState(() => _refus = 'Autorisez Yann à accéder à vos photos et vidéos pour les partager.');
        return;
      }
      _limitee = ps == PermissionState.limited;
      final albums = await PhotoManager.getAssetPathList(
        type: _video ? RequestType.video : RequestType.common,
        filterOption: FilterOptionGroup(orders: [const OrderOption(type: OrderOptionType.createDate, asc: false)]),
      );
      if (!mounted) return;
      setState(() {
        _albums = albums;
        _album = albums.isEmpty ? null : albums.first;
      });
      await _suite();
    } catch (_) {
      if (mounted) setState(() => _refus = 'Impossible d’ouvrir votre galerie.');
    }
  }

  Future<void> _suite() async {
    final a = _album;
    if (a == null || _fin || _charge) return;
    _charge = true;
    final l = await a.getAssetListPaged(page: _page, size: _parPage);
    _charge = false;
    if (!mounted) return;
    setState(() {
      _page++;
      _fin = l.length < _parPage;
      _assets.addAll(l);
      if (_apercu == null && _selection.isEmpty && _assets.isNotEmpty) {
        _selection.add(_assets.first);
        _apercu = _assets.first;
      }
    });
  }

  void _changerAlbum(AssetPathEntity a) {
    setState(() {
      _album = a;
      _assets.clear();
      _page = 0;
      _fin = false;
      _selection.clear();
      _apercu = null;
    });
    _suite();
  }

  Future<Uint8List?> _vignette(AssetEntity a, {int t = 250}) => _vignettes.putIfAbsent('${a.id}-$t', () => a.thumbnailDataWithSize(ThumbnailSize.square(t)));

  void _toucher(Object m) => setState(() {
        if (!_multi) {
          _selection
            ..clear()
            ..add(m);
          _apercu = m;
          return;
        }
        if (_selection.contains(m)) {
          if (_apercu == m) {
            _selection.remove(m);
            _apercu = _selection.isEmpty ? null : _selection.last;
          } else {
            _apercu = m;
          }
        } else if (_selection.length < _maximum) {
          _selection.add(m);
          _apercu = m;
        } else {
          ScaffoldMessenger.maybeOf(context)?.showSnackBar(const SnackBar(content: Text('10 médias maximum par publication.')));
        }
      });

  Future<void> _camera() async {
    final p = ImagePicker();
    try {
      final f = _video ? await p.pickVideo(source: ImageSource.camera, maxDuration: const Duration(seconds: 90)) : await p.pickImage(source: ImageSource.camera, imageQuality: 92);
      if (f == null || !mounted) return;
      final m = MediaGalerie(image: _video ? const AssetImage(symboleYann) : MemoryImage(await f.readAsBytes()), duree: _video ? '' : null, fichier: f);
      setState(() {
        _locaux.insert(0, m);
        if (!_multi) _selection.clear();
        _selection.add(m);
        _apercu = m;
      });
    } catch (_) {}
  }

  static String _duree(Duration d) => '${d.inMinutes}:${(d.inSeconds % 60).toString().padLeft(2, '0')}';

  Future<List<MediaGalerie>> _choisis() async => [
        for (final m in _selection)
          if (m is MediaGalerie)
            m
          else if (m is AssetEntity)
            MediaGalerie(
              image: MemoryImage((await _vignette(m, t: 1080)) ?? Uint8List(0)),
              duree: m.type == AssetType.video ? _duree(m.videoDuration) : null,
              asset: m,
            ),
      ];

  Future<void> _suivant() async {
    if (_selection.isEmpty) return;
    final choisis = await _choisis();
    if (!mounted) return;
    final nav = Navigator.of(context);
    final s = SessionScope.of(context);
    Route<void> page(Widget w) => MaterialPageRoute(builder: (_) => Scaffold(body: w));
    switch (widget.format) {
      case FormatCreer.publication:
        final video = choisis.length == 1 && choisis.first.duree != null;
        final retouche = video ? RetoucheVideo() : null;
        nav.push(page(CadrageScreen(
          retouche: retouche,
          duree: video ? choisis.first.asset?.videoDuration : null,
          image: choisis.first.image,
          type: video ? TypeCadrage.video : (choisis.length > 1 ? TypeCadrage.carrousel : TypeCadrage.photo),
          miniatures: [for (final m in choisis) m.image],
          position: 1,
          onSuivant: () => nav.push(page(LegendeScreen(
            media: choisis.first.image,
            ordre: '1/${choisis.length}',
            onPublier: (l, lieu, List<PersonneVue> collab) async {
              await publierCreation(s, format: 'post', fichiers: await GalerieScreen.fichiersDe(choisis), legende: l, lieu: lieu, collaborateurs: collab, retouche: retouche);
              nav.popUntil((r) => r.isFirst);
            },
          ))),
        )));
      case FormatCreer.reel:
        final m = choisis.first;
        final d = m.asset?.videoDuration ?? const Duration(seconds: 15);
        final retouche = RetoucheVideo();
        nav.push(page(ReelApercuScreen(
          image: m.image,
          retouche: retouche,
          duree: m.asset?.videoDuration,
          etat: d.inSeconds < 3 ? EtatReelCreation.tropCourte : (d.inSeconds > 90 ? EtatReelCreation.tropLongue : EtatReelCreation.normal),
          onSuivant: () => nav.push(page(ReelLegendeScreen(
            miniature: retouche.couverture == null ? m.image : MemoryImage(retouche.couverture!),
            onPublier: (legende, lieu, collab) async => publierCreation(s, format: 'reel', fichiers: await GalerieScreen.fichiersDe([m]), legende: legende, lieu: lieu, collaborateurs: collab, retouche: retouche),
          ))),
        )));
      case FormatCreer.moment:
        final m = choisis.first;
        nav.push(page(MomentScreen(format: m.duree != null ? FormatMoment.video : FormatMoment.photo, fond: m.image, media: m)));
      case FormatCreer.combine || FormatCreer.memo:
        break;
    }
  }

  Widget _image(Object m, {int t = 250, BoxFit fit = BoxFit.cover}) {
    if (m is MediaGalerie) return Image(image: m.image, fit: fit, gaplessPlayback: true);
    final a = m as AssetEntity;
    return FutureBuilder<Uint8List?>(
      future: _vignette(a, t: t),
      builder: (_, s) => s.data == null ? ColoredBox(color: YannColors.of(context).surface) : Image.memory(s.data!, fit: fit, gaplessPlayback: true),
    );
  }

  Future<void> _choisirAlbum() async {
    final c = YannColors.of(context);
    final a = await showModalBottomSheet<AssetPathEntity>(
      context: context,
      backgroundColor: c.surface,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(16))),
      builder: (ctx) => SafeArea(
        child: ListView(shrinkWrap: true, children: [
          const SizedBox(height: 8),
          Center(child: Container(width: 36, height: 4, decoration: BoxDecoration(color: c.bordure, borderRadius: BorderRadius.circular(2)))),
          for (final al in _albums)
            ListTile(
              title: Text(al.isAll ? 'Récents' : al.name, style: YannText.regular15.copyWith(color: c.texte)),
              trailing: al == _album ? Icon(Icons.check, color: c.texte) : null,
              onTap: () => Navigator.pop(ctx, al),
            ),
        ]),
      ),
    );
    if (a != null && a != _album) _changerAlbum(a);
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final titre = switch (widget.format) {
      FormatCreer.reel => 'Nouveau Reel',
      FormatCreer.moment => 'Nouveau Moment',
      _ => 'Nouvelle publication',
    };
    final enTete = SizedBox(
      height: 52,
      child: Row(children: [
        Touche(libelle: 'Fermer', onTap: () => Navigator.maybePop(context), child: YannIcon(YannIcons.fermer, taille: 24, couleur: c.texte)),
        Expanded(child: Text(titre, textAlign: TextAlign.center, style: YannText.semi15.copyWith(color: c.texte, fontSize: 17))),
        SizedBox(
          width: 84,
          child: TextButton(
            onPressed: _selection.isEmpty ? null : _suivant,
            child: Text('Suivant', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600, color: _selection.isEmpty ? c.texteSecondaire : const Color(0xFF3897F0))),
          ),
        ),
      ]),
    );
    if (_refus != null) {
      return SafeArea(
        bottom: false,
        child: Column(children: [
          enTete,
          Expanded(
            child: Padding(
              padding: const EdgeInsets.all(32),
              child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                YannIcon(YannIcons.images, taille: 56, couleur: c.texte),
                const SizedBox(height: 16),
                Text(_refus!, textAlign: TextAlign.center, style: YannText.regular15.copyWith(color: c.texte)),
                const SizedBox(height: 20),
                FilledButton(onPressed: () => PhotoManager.openSetting(), child: const Text('Ouvrir les réglages')),
                TextButton(onPressed: _camera, child: Text('Utiliser l’appareil photo', style: TextStyle(color: c.texte))),
              ]),
            ),
          ),
        ]),
      );
    }
    final tous = <Object>[..._locaux, ..._assets];
    final apercu = _apercu;
    final largeur = MediaQuery.sizeOf(context).width;
    return SafeArea(
      bottom: false,
      child: Column(children: [
        enTete,
        Expanded(
          child: NotificationListener<ScrollNotification>(
            onNotification: (n) {
              if (n.metrics.extentAfter < 600) _suite();
              return false;
            },
            child: CustomScrollView(slivers: [
              // Aperçu en grand (carré ; 4:5 pour un Reel ou un Moment).
              SliverToBoxAdapter(
                child: SizedBox(
                  width: largeur,
                  height: _video || widget.format == FormatCreer.moment ? largeur * 1.1 : largeur,
                  child: ColoredBox(
                    color: Colors.black,
                    child: apercu == null
                        ? const SizedBox.shrink()
                        : Stack(fit: StackFit.expand, children: [
                            _image(apercu, t: 1080, fit: _video || widget.format == FormatCreer.moment ? BoxFit.contain : BoxFit.cover),
                            if (apercu is AssetEntity && apercu.type == AssetType.video)
                              const Center(child: Icon(Icons.play_circle_fill, size: 64, color: Colors.white70)),
                          ]),
                  ),
                ),
              ),
              SliverPersistentHeader(
                pinned: true,
                delegate: _BarreOutils(
                  hauteur: 52,
                  enfant: Container(
                    color: c.fond,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    child: Row(children: [
                      GestureDetector(
                        onTap: _albums.length > 1 ? _choisirAlbum : null,
                        child: Row(children: [
                          Text(_album == null || _album!.isAll ? 'Récents' : _album!.name, style: YannText.semi15.copyWith(color: c.texte, fontSize: 16)),
                          const SizedBox(width: 4),
                          YannIcon(YannIcons.chevronBas, taille: 18, couleur: c.texte),
                        ]),
                      ),
                      const Spacer(),
                      if (widget.format == FormatCreer.publication)
                        _Rond(
                          libelle: _multiple ? 'Sélection multiple activée' : 'Sélectionner plusieurs',
                          actif: _multiple,
                          icone: YannIcons.calques,
                          onTap: () => setState(() {
                            _multiple = !_multiple;
                            if (!_multiple && _selection.length > 1) {
                              final garde = _apercu ?? _selection.last;
                              _selection
                                ..clear()
                                ..add(garde);
                            }
                          }),
                        ),
                      const SizedBox(width: 10),
                      _Rond(libelle: 'Appareil photo', icone: YannIcons.appareilPhoto, onTap: _camera),
                    ]),
                  ),
                ),
              ),
              if (_limitee)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
                    child: GestureDetector(
                      onTap: () => PhotoManager.presentLimited(),
                      child: Text('Accès limité à vos photos · Gérer', style: YannText.meta12.copyWith(color: c.texteSecondaire)),
                    ),
                  ),
                ),
              SliverGrid(
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 4, mainAxisSpacing: 1.5, crossAxisSpacing: 1.5),
                delegate: SliverChildBuilderDelegate(
                  childCount: tous.length,
                  (_, i) {
                    final m = tous[i];
                    final rang = _selection.indexOf(m);
                    final video = (m is AssetEntity && m.type == AssetType.video) || (m is MediaGalerie && m.duree != null);
                    return GestureDetector(
                      onTap: () => _toucher(m),
                      child: Stack(fit: StackFit.expand, children: [
                        _image(m),
                        if (m == apercu) ColoredBox(color: Colors.white.withValues(alpha: .35)),
                        if (video && m is AssetEntity)
                          Positioned(
                            right: 6,
                            bottom: 4,
                            child: Text(_duree(m.videoDuration), style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600, shadows: [Shadow(blurRadius: 3)])),
                          ),
                        if (_multi)
                          Positioned(
                            right: 6,
                            top: 6,
                            child: Container(
                              width: 22,
                              height: 22,
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: rang >= 0 ? const Color(0xFF3897F0) : Colors.black26,
                                border: Border.all(color: Colors.white, width: 1.5),
                              ),
                              child: rang >= 0 ? Text('${rang + 1}', style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700)) : null,
                            ),
                          ),
                      ]),
                    );
                  },
                ),
              ),
              if (tous.isEmpty)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.all(40),
                    child: Center(
                      child: _charge || _album != null && !_fin
                          ? CircularProgressIndicator(color: c.texte)
                          : Text(_video ? 'Aucune vidéo sur cet appareil.' : 'Aucune photo ni vidéo sur cet appareil.', style: YannText.regular15.copyWith(color: c.texteSecondaire)),
                    ),
                  ),
                ),
            ]),
          ),
        ),
      ]),
    );
  }
}

class _Rond extends StatelessWidget {
  const _Rond({required this.libelle, required this.icone, this.onTap, this.actif = false});
  final String libelle;
  final YannIconData icone;
  final VoidCallback? onTap;
  final bool actif;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      button: true,
      label: libelle,
      excludeSemantics: true,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          width: 34,
          height: 34,
          alignment: Alignment.center,
          decoration: BoxDecoration(shape: BoxShape.circle, color: actif ? const Color(0xFF3897F0) : c.surface),
          child: YannIcon(icone, taille: 18, couleur: actif ? Colors.white : c.texte),
        ),
      ),
    );
  }
}

class _BarreOutils extends SliverPersistentHeaderDelegate {
  _BarreOutils({required this.hauteur, required this.enfant});
  final double hauteur;
  final Widget enfant;
  @override
  double get minExtent => hauteur;
  @override
  double get maxExtent => hauteur;
  @override
  Widget build(BuildContext context, double shrinkOffset, bool overlapsContent) => enfant;
  @override
  bool shouldRebuild(_BarreOutils old) => true;
}
