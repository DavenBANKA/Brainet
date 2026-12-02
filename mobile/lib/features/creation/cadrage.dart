// 07A — section 62 : « Cadrer les médias », étape 2 · Ajuster sans modifier
// l'original (photo, vidéo et couverture, carrousel, formats, préparation,
// erreurs, découpage vidéo).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'creation_screen.dart';
import 'galerie.dart' show NoticeCreation;
import 'publier.dart' show RetoucheVideo;

enum TypeCadrage { photo, video, carrousel }

enum FormatCadrage { original, carre, portrait, paysage }

enum EtatCadrage { pret, preparation, erreurLecture, incompatible }

class CadrageScreen extends StatefulWidget {
  const CadrageScreen({
    super.key,
    required this.image,
    this.type = TypeCadrage.photo,
    this.format = FormatCadrage.original,
    this.etat = EtatCadrage.pret,
    this.miniatures = const [],
    this.position = 2,
    this.decoupage = false,
    this.progression = 0.32,
    this.onSuivant,
    this.onAutreMedia,
    this.retouche,
    this.duree,
  });
  /// Vidéo réelle : couverture, son et découpage appliqués à la publication.
  final RetoucheVideo? retouche;
  final Duration? duree;
  final ImageProvider image;
  final TypeCadrage type;
  final FormatCadrage format;
  final EtatCadrage etat;
  /// Carrousel : miniatures dans l'ordre ; [position] : média affiché (1…n).
  final List<ImageProvider> miniatures;
  final int position;
  /// Vidéo : poignées de découpage (début, fin).
  final bool decoupage;
  final double progression;
  final VoidCallback? onSuivant, onAutreMedia;
  @override
  State<CadrageScreen> createState() => _CadrageScreenState();
}

class _CadrageScreenState extends State<CadrageScreen> {
  late FormatCadrage format = widget.format;
  late EtatCadrage etat = widget.etat;

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final video = widget.type == TypeCadrage.video;
    final info = switch (widget.type) {
      TypeCadrage.video => 'Vidéo · Choisir la couverture',
      TypeCadrage.carrousel => '${widget.position} sur ${widget.miniatures.length} · Cadrage indépendant',
      TypeCadrage.photo => 'Pincez pour zoomer · Glissez pour repositionner',
    };
    final corps = <Widget>[
      Text(info, style: YannText.regular13h189.copyWith(color: c.texteSecondaire)),
      AspectRatio(aspectRatio: 1, child: _Apercu(image: widget.image, video: video)),
      if (video) ...[
        if (widget.retouche != null)
          RetouchesVideo(retouche: widget.retouche!, duree: widget.duree)
        else ...[
        BarreProgression(widget.progression),
        const LigneOption(icone: YannIcons.image, libelle: 'Couverture', precision: 'Image sélectionnée dans la vidéo'),
        const LigneOption(icone: YannIcons.volume, libelle: 'Son activé'),
        ],
        if (widget.decoupage && widget.retouche == null) ...[
          const Wrap(spacing: 8, children: [PastilleCreation('Début 0:00'), PastilleCreation('Fin 0:18')]),
          Text('Déplacez les poignées pour ajuster le passage.', style: YannText.regular13h189.copyWith(color: c.texteSecondaire)),
        ],
      ] else if (etat == EtatCadrage.preparation) ...[
        const NoticeCreation('Préparation du média…', 'Application de vos réglages. L’original est conservé.'),
        BarreProgression(widget.progression),
      ] else if (etat != EtatCadrage.pret) ...[
        NoticeCreation(etat == EtatCadrage.incompatible ? 'Ce média est incompatible' : 'Impossible de lire ce média', 'Vos autres médias et leurs réglages sont conservés.'),
        ActionCreation('Réessayer', principale: true, onTap: () => setState(() => etat = EtatCadrage.pret)),
        ActionCreation('Choisir un autre média', onTap: widget.onAutreMedia ?? () => Navigator.maybePop(context)),
      ] else ...[
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (final (f, l) in const [(FormatCadrage.original, 'Original'), (FormatCadrage.carre, 'Carré 1:1'), (FormatCadrage.portrait, 'Portrait 4:5'), (FormatCadrage.paysage, 'Paysage 16:9')])
            PastilleCreation(l, active: format == f, onTap: () => setState(() => format = f)),
        ]),
        const Wrap(spacing: 8, children: [PastilleCreation('Rotation 90°'), PastilleCreation('Réinitialiser')]),
        if (widget.type == TypeCadrage.carrousel) ...[
          SizedBox(
            height: 62,
            child: Row(children: [
              for (final (i, m) in widget.miniatures.indexed) ...[
                if (i > 0) const SizedBox(width: 8),
                SizedBox.square(
                  dimension: 62,
                  child: Stack(fit: StackFit.expand, children: [
                    Image(image: m, fit: BoxFit.cover),
                    Positioned(
                      top: 8,
                      right: 8,
                      child: Container(
                        width: 32,
                        height: 32,
                        alignment: Alignment.center,
                        decoration: const BoxDecoration(color: YannColors.mediaNoir, shape: BoxShape.circle),
                        child: Text('${i + 1}', style: YannText.semi13.copyWith(color: YannColors.mediaBlanc)),
                      ),
                    ),
                  ]),
                ),
              ],
            ]),
          ),
          Text('Réorganiser · Maintenir une miniature', style: YannText.regular13h189.copyWith(color: c.texte)),
        ],
      ],
    ];
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCreation('Cadrer les médias', retour: true, action: 'Suivant', actionActive: etat == EtatCadrage.pret, onAction: widget.onSuivant),
        Container(
          height: 24,
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
          child: Text('2 · Ajuster sans modifier l’original', style: YannText.regular11h16.copyWith(color: c.texteSecondaire)),
        ),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
            for (final (i, x) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), x],
          ]),
        ),
      ]),
    );
  }
}

/// Aperçu carré : image ; photo : bandes coupées (60 %) et cadre conservé ; vidéo : bouton lecture.
class _Apercu extends StatelessWidget {
  const _Apercu({required this.image, this.video = false});
  final ImageProvider image;
  final bool video;
  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, b) {
        final cote = b.maxWidth;
        final bande = cote * 36 / 358;
        return Stack(fit: StackFit.expand, children: [
          Image(image: image, fit: BoxFit.cover),
          if (video)
            Center(
              child: Semantics(
                button: true,
                label: 'Lire le média',
                child: Container(
                  width: 48,
                  height: 48,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: YannColors.mediaNoir.withValues(alpha: 0.7), shape: BoxShape.circle),
                  child: const YannIcon(YannIcons.lecture, taille: 20, couleur: YannColors.mediaBlanc),
                ),
              ),
            )
          else ...[
            Positioned(left: 0, right: 0, top: 0, height: bande, child: ColoredBox(color: YannColors.mediaNoir.withValues(alpha: 0.6))),
            Positioned(left: 0, right: 0, bottom: 0, height: bande, child: ColoredBox(color: YannColors.mediaNoir.withValues(alpha: 0.6))),
            Positioned(left: 0, right: 0, top: bande, bottom: bande, child: DecoratedBox(decoration: BoxDecoration(border: Border.all(color: YannColors.mediaBlanc)))),
          ],
        ]);
      });
}
