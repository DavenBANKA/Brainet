// 07B — section 76 : partie Post d'un Combiné (édition, choix des médias, cadrage).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'combine.dart';

/// Option à chevron ou à icône, filet bas. [compacte] : version de la vue 01
/// (57 de haut, libellé et précision séparés de 4).
class OptionPartie extends StatelessWidget {
  const OptionPartie(this.libelle, {super.key, this.precision, this.icone = BrainetIcons.chevronDroite, this.compacte = false, this.onTap});
  final String libelle;
  final String? precision;
  final BrainetIconData icone;
  final bool compacte;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final titre = BrainetText.semi15.copyWith(color: c.texte);
    final Widget texte = switch ((precision, compacte)) {
      (null, _) => Text(libelle, maxLines: 1, style: titre),
      (final p?, true) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(libelle, maxLines: 1, style: titre),
          const SizedBox(height: 4),
          Text(p, maxLines: 1, style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire)),
        ]),
      (final p?, false) => Text.rich(
          TextSpan(children: [
            TextSpan(text: libelle, style: titre),
            TextSpan(text: '\n$p', style: BrainetText.regular13.copyWith(color: c.texteSecondaire)),
          ]),
          maxLines: 2,
        ),
    };
    final hauteur = precision == null ? 48.0 : (compacte ? 57.0 : 58.0);
    return Semantics(
      button: onTap != null,
      label: precision == null ? libelle : '$libelle, $precision',
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          height: hauteur,
          foregroundDecoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
          child: Row(children: [
            Expanded(
              child: precision == null
                  ? Align(alignment: Alignment.centerLeft, child: texte)
                  : Align(alignment: Alignment.topLeft, child: Padding(padding: EdgeInsets.only(top: compacte ? 8 : 12), child: texte)),
            ),
            const SizedBox(width: 12),
            BrainetIcon(icone, taille: 22, couleur: icone == BrainetIcons.chevronDroite ? c.texteSecondaire : c.texte),
          ]),
        ),
      ),
    );
  }
}

/// Champ de saisie du Combiné : libellé 13 Medium, zone 12 de rayon.
class ChampPartie extends StatelessWidget {
  const ChampPartie({super.key, required this.libelle, this.controleur, this.indication = '', this.hauteur = 92, this.marge = 12, this.centre = false, this.focus = false, this.onChanged});
  final String libelle, indication;
  final TextEditingController? controleur;
  final double hauteur, marge;
  /// Texte centré verticalement (vue 01).
  final bool centre;
  final bool focus;
  final ValueChanged<String>? onChanged;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final style = BrainetText.regular15.copyWith(color: c.texte);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      SizedBox(height: 16, child: Text(libelle, style: BrainetText.medium13.copyWith(color: c.texte))),
      const SizedBox(height: 8),
      Container(
        height: hauteur,
        padding: centre ? EdgeInsets.symmetric(horizontal: marge) : EdgeInsets.all(marge),
        alignment: centre ? Alignment.centerLeft : Alignment.topLeft,
        decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
        foregroundDecoration: BoxDecoration(border: Border.all(color: focus ? c.texte : c.bordure), borderRadius: BorderRadius.circular(12)),
        child: TextField(
          controller: controleur,
          autofocus: focus,
          maxLines: null,
          onChanged: onChanged,
          style: style,
          cursorColor: c.texte,
          decoration: InputDecoration.collapsed(hintText: indication, hintStyle: style),
        ),
      ),
    ]);
  }
}

/// Média d'aperçu, rayon 8, indication en haut à droite (durée ou index).
class ApercuPartie extends StatelessWidget {
  const ApercuPartie(this.image, {super.key, this.hauteur = 200, this.indication});
  final ImageProvider? image;
  final double hauteur;
  final String? indication;
  @override
  Widget build(BuildContext context) => ClipRRect(
        borderRadius: BorderRadius.circular(8),
        child: SizedBox(
          height: hauteur,
          child: Stack(fit: StackFit.expand, children: [
            if (image != null) Image(image: image!, fit: BoxFit.cover) else ColoredBox(color: BrainetColors.of(context).surface),
            if (indication != null)
              Positioned(
                top: 12,
                right: 12,
                child: Container(
                  height: 32,
                  padding: const EdgeInsets.symmetric(horizontal: 8),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: BrainetColors.mediaNoir, borderRadius: BorderRadius.circular(4)),
                  child: Text(indication!, style: BrainetText.regular13.copyWith(color: BrainetColors.mediaBlanc)),
                ),
              ),
          ]),
        ),
      );
}

/// Avis d'état : préparation (icône de chargement) ou erreur (cercle d'alerte, encadré).
class AvisPartie extends StatelessWidget {
  const AvisPartie(this.texte, {super.key, this.erreur = false, this.icone});
  final String texte;
  final bool erreur;
  /// Icône de l'avis simple (chargement par défaut, coche pour un brouillon enregistré).
  final BrainetIconData? icone;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      padding: EdgeInsets.all(erreur ? 16 : 12),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(erreur ? 12 : 8)),
      foregroundDecoration: erreur ? BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)) : null,
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        BrainetIcon(erreur ? BrainetIcons.alerte : (icone ?? BrainetIcons.chargement), taille: 18, couleur: erreur ? c.texteSecondaire : c.texte),
        SizedBox(width: erreur ? 12 : 8),
        Expanded(
          child: Text(texte,
              style: erreur ? BrainetText.regular13.copyWith(color: c.texteSecondaire) : BrainetText.regular13h189.copyWith(color: c.texte)),
        ),
      ]),
    );
  }
}

enum EtatPartie { pret, preparation, erreur }

/// Média d'un carrousel : miniature, ordre, poignée et légende individuelle.
class MediaCarrousel {
  const MediaCarrousel(this.miniature, this.legende, {this.nature = 'Photo'});
  final ImageProvider? miniature;
  final String legende, nature;
}

/// 76 — Édition de la partie Post.
class PartiePostScreen extends StatefulWidget {
  const PartiePostScreen({
    super.key,
    this.premiere = false,
    this.nature = 'Photo',
    this.image,
    this.hauteurMedia = 200,
    this.indication,
    this.legende = '',
    this.mentions = '@ines.cree · #Porto',
    this.lieu = 'Porto, Portugal',
    this.couverture,
    this.carrousel = const [],
    this.etat = EtatPartie.pret,
    this.clavier,
    this.onAjouter,
  });
  /// Vue 01 : média de 220, champ « Légende », options compactes.
  final bool premiere;
  /// « Photo », « Vidéo » ou « Carrousel · 3 médias ».
  final String nature;
  final ImageProvider? image;
  final double hauteurMedia;
  final String? indication;
  final String legende, mentions, lieu;
  /// Vidéo : « Image à 00:08 ».
  final String? couverture;
  final List<MediaCarrousel> carrousel;
  final EtatPartie etat;
  final Widget? clavier;
  final ValueChanged<String>? onAjouter;
  @override
  State<PartiePostScreen> createState() => _PartiePostScreenState();
}

class _PartiePostScreenState extends State<PartiePostScreen> {
  late final legende = TextEditingController(text: widget.legende);
  late final individuelles = [for (final m in widget.carrousel) TextEditingController(text: m.legende)];

  @override
  void dispose() {
    legende.dispose();
    for (final t in individuelles) {
      t.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final secondaire = BrainetText.regular13h189.copyWith(color: c.texteSecondaire);
    final p = widget.premiere;
    final n = legende.text.characters.length;
    final sociales = [
      OptionPartie(p ? 'Mention et hashtags' : 'Mentions et hashtags', precision: widget.mentions, compacte: p),
      OptionPartie('Localisation facultative', precision: widget.lieu, icone: BrainetIcons.repere, compacte: p),
      OptionPartie('Texte alternatif', precision: 'Décrire ce média', compacte: p),
    ];
    final corps = <Widget>[
      if (!p) Text('Post · ${widget.nature}', style: secondaire),
      ApercuPartie(widget.image, hauteur: p ? 220 : widget.hauteurMedia, indication: widget.indication),
      if (widget.etat == EtatPartie.preparation) const AvisPartie('Préparation du média en cours… La légende est conservée.'),
      if (widget.etat == EtatPartie.erreur) const AvisPartie('Le média n’a pas pu être préparé. Votre sélection et votre légende sont conservées.', erreur: true),
      ChampPartie(
        libelle: p ? 'Légende' : 'Légende de cette partie · Facultative',
        controleur: legende,
        indication: 'Ajouter une légende à cette partie…',
        hauteur: widget.clavier != null ? 72 : 92,
        marge: p ? 16 : 12,
        centre: p,
        focus: widget.clavier != null,
        onChanged: (_) => setState(() {}),
      ),
      SizedBox(height: 17, child: Text('$n caractères', style: BrainetText.apercu12.copyWith(color: c.texteSecondaire))),
      if (widget.couverture != null) OptionPartie('Couverture de la partie Post', precision: widget.couverture),
      if (widget.nature == 'Vidéo') const OptionPartie('Son', precision: 'Son original activé', icone: BrainetIcons.volume),
      // Vue 01 : options espacées de 12 ; ensuite groupées sans écart.
      if (p) ...sociales else Column(children: sociales),
      if (widget.carrousel.isNotEmpty)
        Column(children: [
          for (final (i, m) in widget.carrousel.indexed) ...[
            if (i > 0) const SizedBox(height: 12),
            SizedBox(
              height: 68,
              child: Row(children: [
                ClipRRect(borderRadius: BorderRadius.circular(4), child: SizedBox(width: 64, height: 68, child: m.miniature == null ? null : Image(image: m.miniature!, fit: BoxFit.cover))),
                const SizedBox(width: 12),
                Expanded(child: Text('Média ${i + 1} · ${m.nature}', style: BrainetText.semi13h189.copyWith(color: c.texte))),
                const SizedBox(width: 12),
                Semantics(
                  label: 'Réorganiser le média ${i + 1}',
                  child: SizedBox.square(dimension: 44, child: Center(child: BrainetIcon(BrainetIcons.poignee, taille: 22, couleur: c.texte))),
                ),
              ]),
            ),
            const SizedBox(height: 8),
            ChampPartie(libelle: 'Légende individuelle', controleur: individuelles[i], hauteur: 60),
          ],
        ]),
    ];
    return SafeArea(
      bottom: widget.clavier == null,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        const EnTeteCombine('Partie Post', retour: true, decalage: 27),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
            for (final (i, w) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
          ]),
        ),
        PiedCombine([
          if (widget.etat == EtatPartie.erreur)
            const BoutonCombine('Réessayer', principal: true)
          else
            BoutonCombine('Ajouter la partie', principal: true, actif: widget.etat == EtatPartie.pret, onTap: () => widget.onAjouter?.call(legende.text)),
        ]),
        ?widget.clavier,
      ]),
    );
  }
}

/// Vignette de galerie 118 × 92 : ordre de sélection, durée.
class _Tuile extends StatelessWidget {
  const _Tuile(this.image, {this.ordre, this.duree});
  final ImageProvider? image;
  final int? ordre;
  final String? duree;
  @override
  Widget build(BuildContext context) => SizedBox(
        width: 118,
        height: 92,
        child: Stack(fit: StackFit.expand, children: [
          if (image != null) Image(image: image!, fit: BoxFit.cover),
          if (ordre != null)
            Positioned(
              top: 6,
              right: 6,
              child: Container(
                width: 24,
                height: 24,
                alignment: Alignment.center,
                decoration: const BoxDecoration(color: BrainetColors.mediaBlanc, shape: BoxShape.circle),
                child: Text('$ordre', style: BrainetText.regular12.copyWith(color: BrainetColors.mediaNoir)),
              ),
            ),
          if (duree != null) Positioned(left: 6, bottom: 6, child: Text(duree!, style: BrainetText.regular11.copyWith(color: BrainetColors.mediaBlanc))),
        ]),
      );
}

/// Média proposé dans la galerie d'une partie.
class MediaPartie {
  const MediaPartie(this.image, {this.ordre, this.duree});
  final ImageProvider? image;
  final int? ordre;
  final String? duree;
}

/// 76 — Choix des médias de la partie Post (sélection multiple, limite).
class ChoixMediaPartieScreen extends StatelessWidget {
  const ChoixMediaPartieScreen({super.key, this.apercu, this.medias = const [], this.limite = false, this.onSuivant, this.onAppareil});
  final ImageProvider? apercu;
  final List<MediaPartie> medias;
  final bool limite;
  final VoidCallback? onSuivant, onAppareil;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final choisis = medias.where((m) => m.ordre != null).length;
    final corps = <Widget>[
      ApercuPartie(apercu, hauteur: 160),
      SizedBox(
        height: 44,
        child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          Text('Récents⌄', style: BrainetText.semi15.copyWith(color: c.texte)),
          Text('Simple', style: BrainetText.regular13.copyWith(color: c.texteSecondaire)),
          Text('✓ Multiple', style: BrainetText.regular13.copyWith(color: c.texte)),
        ]),
      ),
      OptionPartie('Appareil photo', icone: BrainetIcons.appareilPhoto, onTap: onAppareil),
      Wrap(spacing: 2, runSpacing: 2, children: [for (final m in medias) _Tuile(m.image, ordre: m.ordre, duree: m.duree)]),
      Text('$choisis médias sélectionnés pour cette partie', style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire)),
      if (limite) const AvisPartie('Limite de médias atteinte. Retirez un média pour en sélectionner un autre.', erreur: true),
    ];
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCombine('Partie Post', retour: true, decalage: 27, action: 'Suivant', onAction: onSuivant),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
            for (final (i, w) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
          ]),
        ),
        PiedCombine([BoutonCombine('Suivant', principal: true, onTap: onSuivant)]),
      ]),
    );
  }
}

/// 76 — Cadrage non destructif d'une photo.
class CadragePartieScreen extends StatefulWidget {
  const CadragePartieScreen({super.key, this.image, this.onSuivant});
  final ImageProvider? image;
  final VoidCallback? onSuivant;
  @override
  State<CadragePartieScreen> createState() => _CadragePartieScreenState();
}

class _CadragePartieScreenState extends State<CadragePartieScreen> {
  static const formats = ['Original', 'Carré 1:1', 'Portrait 4:5', 'Paysage 16:9'];
  String format = formats.first;
  int quarts = 0;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final secondaire = BrainetText.regular13h189.copyWith(color: c.texteSecondaire);
    final corps = <Widget>[
      Text('Ajuster sans modifier l’original', style: secondaire),
      Text('Pincez pour zoomer · Glissez pour repositionner', style: secondaire),
      SizedBox(
        height: 330,
        child: Stack(fit: StackFit.expand, children: [
          RotatedBox(quarterTurns: quarts, child: widget.image == null ? null : Image(image: widget.image!, fit: BoxFit.cover)),
          Positioned(top: 0, left: 0, right: 0, height: 36, child: ColoredBox(color: c.fond)),
          Positioned(bottom: 0, left: 0, right: 0, height: 36, child: ColoredBox(color: c.fond)),
          Positioned(
            top: 36,
            left: 0,
            right: 0,
            bottom: 36,
            child: DecoratedBox(decoration: BoxDecoration(border: Border.all(color: c.texte))),
          ),
        ]),
      ),
      Wrap(spacing: 8, runSpacing: 8, children: [
        for (final f in formats)
          Semantics(
            selected: f == format,
            button: true,
            child: GestureDetector(
              onTap: () => setState(() => format = f),
              child: Container(
                height: 44,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                decoration: BoxDecoration(color: f == format ? c.actionFond : c.surface, borderRadius: BorderRadius.circular(24)),
                child: Center(widthFactor: 1, child: Text(f, style: BrainetText.regular13.copyWith(color: f == format ? c.actionTexte : c.texte))),
              ),
            ),
          ),
      ]),
      OptionPartie('Rotation 90°', icone: BrainetIcons.rotation, onTap: () => setState(() => quarts = (quarts + 1) % 4)),
      OptionPartie('Réinitialiser', icone: BrainetIcons.annuler, onTap: () => setState(() {
            quarts = 0;
            format = formats.first;
          })),
    ];
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCombine('Cadrer la photo', retour: true, decalage: 27, action: 'Suivant', onAction: widget.onSuivant),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
            for (final (i, w) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
          ]),
        ),
        PiedCombine([BoutonCombine('Suivant', principal: true, onTap: widget.onSuivant)]),
      ]),
    );
  }
}
