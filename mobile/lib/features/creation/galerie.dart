// 07A — section 61 : « Nouvelle publication », étape 1 · Choisir les médias
// (autorisation, permission limitée ou refusée, galerie vide, chargement,
// sélection simple ou multiple, limite atteinte, média non pris en charge).
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:photo_manager/photo_manager.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import '../profil/personnes.dart' show PersonneVue;
import 'cadrage.dart';
import 'creation_screen.dart';
import 'legende.dart';
import 'memo.dart';
import 'publier.dart';

class MediaGalerie {
  const MediaGalerie({required this.image, this.duree, this.fichier, this.asset});
  /// Média de la galerie de l'appareil (photo_manager).
  final AssetEntity? asset;
  final ImageProvider image;
  /// « 0:18 » pour une vidéo.
  final String? duree;
  final XFile? fichier;
}

enum EtatGalerie { autorisation, refusee, vide, chargement, galerie }

enum AlerteGalerie { aucune, limite, nonPrisEnCharge }

class GalerieScreen extends StatefulWidget {
  const GalerieScreen({
    super.key,
    this.etat = EtatGalerie.autorisation,
    this.medias = const [],
    this.apercu,
    this.vignettes = const [],
    this.selection = const [],
    this.multiple = false,
    this.limitee = false,
    this.alerte = AlerteGalerie.aucune,
    this.maximum = 10,
    this.charger = true,
    this.video = false,
    this.onChoisis,
  });
  /// Lit la galerie de l'appareil si l'accès est déjà accordé (faux pour les captures).
  final bool charger;
  /// Mode Reel : vidéos seulement, sélection unique.
  final bool video;
  /// Fin de choix personnalisée (Reel, Moment) ; sinon : cadrage puis légende.
  final ValueChanged<List<MediaGalerie>>? onChoisis;
  final EtatGalerie etat;
  final List<MediaGalerie> medias;
  /// Aperçu du média courant (390 × 270) ; vignettes de la sélection ordonnée (72 × 64).
  final ImageProvider? apercu;
  final List<ImageProvider> vignettes;
  /// Indices des médias sélectionnés, dans l'ordre.
  final List<int> selection;
  final bool multiple, limitee;
  final AlerteGalerie alerte;
  final int maximum;
  @override
  State<GalerieScreen> createState() => _GalerieScreenState();

  /// Fichiers des médias choisis (originaux de la galerie ou fichiers du sélecteur).
  static Future<List<XFile>> fichiersDe(List<MediaGalerie> choisis) async => [
        for (final m in choisis)
          if (m.fichier != null)
            m.fichier!
          else if (await m.asset?.file case final f?)
            XFile(f.path, mimeType: m.asset!.mimeType),
      ];

}

class _GalerieScreenState extends State<GalerieScreen> {
  late EtatGalerie etat = widget.etat;
  late List<MediaGalerie> medias = widget.medias;
  late List<int> selection = widget.selection;
  late bool multiple = widget.multiple;
  late AlerteGalerie alerte = widget.alerte;
  late bool limitee = widget.limitee;

  @override
  void initState() {
    super.initState();
    if (widget.charger && widget.medias.isEmpty && widget.etat == EtatGalerie.autorisation) _lire(demander: false);
  }

  static String _duree(Duration d) => '${d.inMinutes}:${(d.inSeconds % 60).toString().padLeft(2, '0')}';

  /// Galerie de l'appareil : autorisation, puis 90 médias les plus récents.
  Future<void> _lire({bool demander = true}) async {
    try {
      final ps = demander ? await PhotoManager.requestPermissionExtend() : await PhotoManager.getPermissionState(requestOption: const PermissionRequestOption());
      if (!mounted) return;
      if (!ps.hasAccess) {
        if (demander) setState(() => etat = EtatGalerie.refusee);
        return;
      }
      setState(() {
        etat = EtatGalerie.chargement;
        limitee = ps == PermissionState.limited;
      });
      final albums = await PhotoManager.getAssetPathList(type: widget.video ? RequestType.video : RequestType.common, onlyAll: true);
      final assets = albums.isEmpty ? <AssetEntity>[] : await albums.first.getAssetListPaged(page: 0, size: 90);
      final liste = <MediaGalerie>[];
      for (final a in assets) {
        final octets = await a.thumbnailDataWithSize(const ThumbnailSize(300, 300));
        if (octets == null) continue;
        liste.add(MediaGalerie(image: MemoryImage(octets), duree: a.type == AssetType.video ? _duree(a.videoDuration) : null, asset: a));
      }
      if (!mounted) return;
      setState(() {
        medias = liste;
        etat = liste.isEmpty ? EtatGalerie.vide : EtatGalerie.galerie;
        selection = liste.isEmpty ? const [] : const [0];
      });
    } catch (_) {
      if (mounted && demander) setState(() => etat = EtatGalerie.refusee);
    }
  }

  Future<void> _choisir({bool camera = false}) async {
    final picker = ImagePicker();
    try {
      final fichiers = camera
          ? [if (await picker.pickImage(source: ImageSource.camera) case final f?) f]
          : await picker.pickMultipleMedia(limit: widget.maximum);
      if (!mounted) return;
      if (fichiers.isEmpty) {
        if (medias.isEmpty) setState(() => etat = EtatGalerie.vide);
        return;
      }
      setState(() => etat = EtatGalerie.chargement);
      final nouveaux = <MediaGalerie>[];
      for (final f in fichiers) {
        final type = (f.mimeType ?? f.name).toLowerCase();
        final video = type.contains('video') || RegExp(r'\.(mp4|mov|webm|m4v)$').hasMatch(type);
        if (!video && !RegExp(r'image|\.(jpe?g|png|heic|webp|gif)$').hasMatch(type)) {
          alerte = AlerteGalerie.nonPrisEnCharge;
          continue;
        }
        nouveaux.add(MediaGalerie(image: MemoryImage(await f.readAsBytes()), duree: video ? '' : null, fichier: f));
      }
      if (!mounted) return;
      setState(() {
        medias = [...nouveaux, ...medias];
        etat = medias.isEmpty ? EtatGalerie.vide : EtatGalerie.galerie;
        if (medias.isNotEmpty && selection.isEmpty) selection = [0];
      });
    } catch (_) {
      if (mounted) setState(() => etat = EtatGalerie.refusee);
    }
  }

  void _basculer(int i) => setState(() {
        alerte = AlerteGalerie.aucune;
        if (!multiple || widget.video) {
          selection = [i];
        } else if (selection.contains(i)) {
          selection = [...selection]..remove(i);
        } else if (selection.length >= widget.maximum) {
          alerte = AlerteGalerie.limite;
        } else {
          selection = [...selection, i];
        }
      });

  void _suivant() {
    final choisis = [for (final i in selection) medias[i]];
    if (choisis.isEmpty) return;
    if (widget.onChoisis != null) {
      widget.onChoisis!(choisis);
      return;
    }
    final video = choisis.length == 1 && choisis.first.duree != null;
    Navigator.of(context).push(MaterialPageRoute(
      builder: (_) => Scaffold(
        body: CadrageScreen(
          image: choisis.first.image,
          type: video ? TypeCadrage.video : (choisis.length > 1 ? TypeCadrage.carrousel : TypeCadrage.photo),
          miniatures: [for (final m in choisis) m.image],
          position: 1,
          onSuivant: () => Navigator.of(context).push(MaterialPageRoute(
            builder: (_) => Scaffold(body: LegendeScreen(media: choisis.first.image, ordre: '1/${choisis.length}', onPublier: (l, lieu, collab) => _publier(choisis, l, lieu, collab))),
          )),
        ),
      ),
    ));
  }

  Future<void> _publier(List<MediaGalerie> choisis, String legende, String? lieu, List<PersonneVue> collaborateurs) async {
    final s = SessionScope.of(context);
    final nav = Navigator.of(context);
    await publierCreation(s, format: 'post', fichiers: await GalerieScreen.fichiersDe(choisis), legende: legende, lieu: lieu, collaborateurs: collaborateurs);
    nav.popUntil((r) => r.isFirst);
  }

  void _texte() => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Scaffold(body: MemoScreen())));

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final sansMedia = etat == EtatGalerie.autorisation || etat == EtatGalerie.refusee || etat == EtatGalerie.vide;
    final apercu = widget.apercu ?? (selection.isEmpty || medias.isEmpty ? null : medias[selection.last].image);
    // Zone de sécurité du bas opaque : la grille s'arrête au-dessus (Figma).
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCreation(widget.video ? 'Nouveau Reel' : 'Nouvelle publication', action: 'Suivant', actionActive: selection.isNotEmpty, onAction: _suivant),
        Container(
          height: 24,
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
          child: Text('1 · Choisir les médias', style: BrainetText.regular11h16.copyWith(color: c.texteSecondaire)),
        ),
        Expanded(
          child: sansMedia
              ? ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: _sansMedia(context))
              : SingleChildScrollView(
                  physics: const ClampingScrollPhysics(),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    Container(
                      height: 270,
                      color: c.surface,
                      alignment: Alignment.centerLeft,
                      child: etat == EtatGalerie.chargement
                          ? Text('Chargement de vos médias…', style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire))
                          : (apercu == null ? null : SizedBox.expand(child: Image(image: apercu, fit: BoxFit.cover))),
                    ),
                    Padding(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), child: _corps(context)),
                    _grille(context),
                  ]),
                ),
        ),
      ]),
    );
  }

  List<Widget> _sansMedia(BuildContext context) {
    final c = BrainetColors.of(context);
    final (titre, texte, action, faire) = switch (etat) {
      EtatGalerie.refusee => ('Autorisez l’accès à vos médias', 'Brainet a besoin de votre autorisation pour afficher les photos et vidéos de votre appareil.', 'Ouvrir les paramètres', () => PhotoManager.openSetting()),
      EtatGalerie.vide => ('Aucun média dans cet album', 'Prenez une photo ou partagez une idée sous forme de texte.', 'Appareil photo', () => _choisir(camera: true)),
      _ => ('Vos photos, votre choix', 'Autorisez Brainet à afficher les photos et vidéos que vous souhaitez partager.', 'Choisir les médias autorisés', () => _lire()),
    };
    final w = <Widget>[
      Container(
        height: 232,
        color: c.surface,
        alignment: Alignment.centerLeft,
        child: Text('Choisissez un média pour commencer', style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire)),
      ),
      LigneOption(icone: BrainetIcons.images, libelle: 'Récents', onTap: () => _lire()),
      Semantics(header: true, child: Text(titre, style: BrainetText.titre20.copyWith(color: c.texte))),
      Text(texte, style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire)),
      ActionCreation(action, principale: true, onTap: faire),
      ActionCreation('Créer un texte', onTap: _texte),
    ];
    return [for (final (i, x) in w.indexed) ...[if (i > 0) const SizedBox(height: 16), x]];
  }

  Widget _corps(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget pastille(String l, bool actif, VoidCallback onTap) => Semantics(
          button: true,
          selected: actif,
          label: l,
          excludeSemantics: true,
          child: GestureDetector(
            onTap: onTap,
            child: Container(
              height: 44,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              alignment: Alignment.center,
              decoration: BoxDecoration(color: actif ? c.actionFond : c.surface, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(24)),
              child: Text(l, style: BrainetText.regular13.copyWith(color: actif ? c.actionTexte : c.texte)),
            ),
          ),
        );
    final enTete = <Widget>[
      SizedBox(
        height: 44,
        child: Row(children: [
          SizedBox(width: 67, child: Text('Récents⌄', maxLines: 1, softWrap: false, style: BrainetText.semi15.copyWith(color: c.texte))),
          pastille('Multiple', multiple, () => setState(() {
                multiple = !multiple;
                if (!multiple && selection.length > 1) selection = [selection.last];
              })),
          const SizedBox(width: 8),
          pastille('Texte/Mémo', false, _texte),
        ]),
      ),
      LigneOption(icone: BrainetIcons.appareilPhoto, libelle: 'Appareil photo', onTap: () => _choisir(camera: true)),
    ];
    final (titreAlerte, texteAlerte) = switch (alerte) {
      AlerteGalerie.limite => ('Limite de sélection atteinte', 'Retirez un média avant d’en ajouter un autre.'),
      AlerteGalerie.nonPrisEnCharge => ('Ce média n’est pas pris en charge', 'Choisissez un autre fichier. Vos sélections sont conservées.'),
      AlerteGalerie.aucune => limitee ? ('Accès limité à vos médias', 'Seuls les médias autorisés sont affichés. Modifier l’accès.') : (null, null),
    };
    final suite = <Widget>[
      if (titreAlerte != null) NoticeCreation(titreAlerte, texteAlerte!),
      if (multiple && selection.isNotEmpty) ...[
        SizedBox(
          height: 81,
          child: ListView(scrollDirection: Axis.horizontal, children: [
            for (final (n, i) in selection.indexed) ...[
              if (n > 0) const SizedBox(width: 8),
              _MediaSelectionne(
                image: n < widget.vignettes.length ? widget.vignettes[n] : medias[i].image,
                ordre: n + 1,
                onRetirer: () => setState(() => selection = [...selection]..remove(i)),
              ),
            ],
          ]),
        ),
        Text('${selection.length} sélectionné${selection.length > 1 ? 's' : ''} · Maintenir pour réorganiser', style: BrainetText.regular11h16.copyWith(color: c.texteSecondaire)),
      ],
    ];
    final tout = [...enTete, ...suite];
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      for (final (i, x) in tout.indexed) ...[if (i > 0) const SizedBox(height: 8), x],
    ]);
  }

  Widget _grille(BuildContext context) {
    final c = BrainetColors.of(context);
    return LayoutBuilder(builder: (context, b) {
      final l = ((b.maxWidth - 4) / 3).floorToDouble();
      final n = etat == EtatGalerie.chargement ? 9 : medias.length;
      return Wrap(spacing: 2, runSpacing: 2, children: [
        for (var i = 0; i < n; i++)
          SizedBox(
            width: l,
            height: 100,
            child: etat == EtatGalerie.chargement
                ? ColoredBox(color: c.surface)
                : _Vignette(m: medias[i], ordre: selection.contains(i) ? selection.indexOf(i) + 1 : null, onTap: () => _basculer(i)),
          ),
      ]);
    });
  }
}

class _Vignette extends StatelessWidget {
  const _Vignette({required this.m, this.ordre, this.onTap});
  final MediaGalerie m;
  final int? ordre;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        selected: ordre != null,
        label: '${m.duree == null ? 'Photo' : 'Vidéo'}${ordre == null ? '' : ', sélection $ordre'}',
        excludeSemantics: true,
        child: GestureDetector(
          onTap: onTap,
          child: Stack(fit: StackFit.expand, children: [
            Image(image: m.image, fit: BoxFit.cover),
            if (m.duree != null && m.duree!.isNotEmpty)
              Positioned(left: 8, top: 79, child: Text(m.duree!, style: BrainetText.regular11.copyWith(height: 13.3 / 11, color: BrainetColors.mediaBlanc))),
            if (ordre != null) Positioned(top: 8, right: 8, child: _Ordre(ordre!)),
          ]),
        ),
      );
}

class _Ordre extends StatelessWidget {
  const _Ordre(this.n);
  final int n;
  @override
  Widget build(BuildContext context) => Container(
        width: 32,
        height: 32,
        alignment: Alignment.center,
        decoration: const BoxDecoration(color: BrainetColors.mediaNoir, shape: BoxShape.circle),
        child: Text('$n', style: BrainetText.semi13.copyWith(color: BrainetColors.mediaBlanc)),
      );
}

class _MediaSelectionne extends StatelessWidget {
  const _MediaSelectionne({required this.image, required this.ordre, this.onRetirer});
  final ImageProvider image;
  final int ordre;
  final VoidCallback? onRetirer;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return SizedBox(
      width: 72,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SizedBox(
          height: 64,
          child: Stack(fit: StackFit.expand, children: [
            Image(image: image, fit: BoxFit.cover),
            Positioned(top: 8, right: 8, child: _Ordre(ordre)),
          ]),
        ),
        const SizedBox(height: 4),
        Semantics(
          button: true,
          label: 'Retirer le média $ordre',
          excludeSemantics: true,
          child: GestureDetector(onTap: onRetirer, child: Text('Retirer ×', style: BrainetText.regular11.copyWith(height: 13.3 / 11, color: c.texte))),
        ),
      ]),
    );
  }
}

/// « Information contextuelle » : surface, bord, rayon 8, titre 13 Semi Bold, texte 12.
class NoticeCreation extends StatelessWidget {
  const NoticeCreation(this.titre, [this.texte = '']);
  final String titre, texte;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(12),
        // Bord en avant-plan : il ne s'ajoute pas à la marge intérieure (Figma).
        decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
        foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(titre, style: BrainetText.semi13.copyWith(height: 1.45, color: c.texte)),
          if (texte.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(texte, style: BrainetText.regular12.copyWith(height: 1.45, color: c.texteSecondaire)),
          ],
        ]),
      ),
    );
  }
}
