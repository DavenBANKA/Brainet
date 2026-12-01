// 07B — section 76 : partie Post d'un Combiné (édition, choix des médias, cadrage).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'assemblage.dart' show DialogueCombine, voileDialogue;
import 'combine.dart';

/// Option à chevron ou à icône, filet bas. [compacte] : version de la vue 01
/// (57 de haut, libellé et précision séparés de 4).
class OptionPartie extends StatelessWidget {
  const OptionPartie(this.libelle, {super.key, this.precision, this.icone = YannIcons.chevronDroite, this.compacte = false, this.danger = false, this.onTap});
  /// Action destructrice (« Signaler ») en couleur d'erreur.
  final bool danger;
  final String libelle;
  final String? precision;
  final YannIconData icone;
  final bool compacte;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final titre = YannText.semi15.copyWith(color: danger ? c.erreur : c.texte);
    final Widget texte = switch ((precision, compacte)) {
      (null, _) => Text(libelle, maxLines: 1, style: titre),
      (final p?, true) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(libelle, maxLines: 1, style: titre),
          const SizedBox(height: 4),
          Text(p, maxLines: 1, style: YannText.regular13h189.copyWith(color: c.texteSecondaire)),
        ]),
      (final p?, false) => Text.rich(
          TextSpan(children: [
            TextSpan(text: libelle, style: titre),
            TextSpan(text: '\n$p', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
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
            YannIcon(icone, taille: 22, couleur: icone == YannIcons.chevronDroite ? c.texteSecondaire : c.texte),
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
    final c = YannColors.of(context);
    final style = YannText.regular15.copyWith(color: c.texte);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      SizedBox(height: 16, child: Text(libelle, style: YannText.medium13.copyWith(color: c.texte))),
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
          decoration: InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none, disabledBorder: InputBorder.none, hintText: indication, hintStyle: style),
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
            if (image != null) Image(image: image!, fit: BoxFit.cover) else ColoredBox(color: YannColors.of(context).surface),
            if (indication != null)
              Positioned(
                top: 12,
                right: 12,
                child: Container(
                  height: 32,
                  padding: const EdgeInsets.symmetric(horizontal: 8),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: YannColors.mediaNoir, borderRadius: BorderRadius.circular(4)),
                  child: Text(indication!, style: YannText.regular13.copyWith(color: YannColors.mediaBlanc)),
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
  /// Icône (chargement par défaut ; alerte pour une erreur).
  final YannIconData? icone;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Container(
      padding: EdgeInsets.all(erreur ? 16 : 12),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(erreur ? 12 : 8)),
      foregroundDecoration: erreur ? BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)) : null,
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        YannIcon(icone ?? (erreur ? YannIcons.alerte : YannIcons.chargement), taille: 18, couleur: c.texte),
        SizedBox(width: erreur ? 12 : 8),
        Expanded(
          child: Text(texte,
              style: erreur ? YannText.regular13.copyWith(color: c.texteSecondaire) : YannText.regular13h189.copyWith(color: c.texte)),
        ),
      ]),
    );
  }
}

enum EtatPartie { pret, preparation, erreur, enregistrement }

/// Média d'un carrousel : miniature, ordre, poignée et légende individuelle.
class MediaCarrousel {
  const MediaCarrousel(this.miniature, this.legende, {this.nature = 'Photo'});
  final ImageProvider? miniature;
  final String legende, nature;
}

/// 76 — Édition de la partie Post ; 80 — modification d'une partie existante ([modification]).
class PartiePostScreen extends StatefulWidget {
  const PartiePostScreen({
    super.key,
    this.premiere = false,
    this.modification,
    this.nature = 'Photo',
    this.image,
    this.hauteurMedia = 200,
    this.hauteurChamp,
    this.indication,
    this.legende = '',
    this.mentions = '@ines.cree · #Porto',
    this.lieu = 'Porto, Portugal',
    this.couverture,
    this.vignettes = const [],
    this.vignetteChoisie = 1,
    this.carrousel = const [],
    this.etat = EtatPartie.pret,
    this.clavier,
    this.abandon = false,
    this.onAjouter,
  });
  /// Vue 01 : champ centré, options compactes espacées.
  final bool premiere;
  /// Numéro de la partie modifiée (section 80) ; null pour une nouvelle partie.
  final int? modification;
  /// « Photo », « Vidéo » ou « Carrousel · 3 médias ».
  final String nature;
  final ImageProvider? image;
  final double hauteurMedia;
  final double? hauteurChamp;
  final String? indication;
  final String legende, mentions, lieu;
  /// Vidéo : « Image à 00:08 ».
  final String? couverture;
  /// Images de la vidéo proposées comme couverture (00:00, 00:08, 00:16).
  final List<ImageProvider> vignettes;
  final int vignetteChoisie;
  final List<MediaCarrousel> carrousel;
  final EtatPartie etat;
  final Widget? clavier;
  /// Dialogue « Abandonner les modifications ? » ouvert.
  final bool abandon;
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

  Widget _medias(YannColors c, bool modif) => Column(children: [
        for (final (i, m) in widget.carrousel.indexed) ...[
          if (i > 0) const SizedBox(height: 12),
          SizedBox(
            height: 68,
            child: Row(children: [
              ClipRRect(borderRadius: BorderRadius.circular(4), child: SizedBox(width: 64, height: 68, child: m.miniature == null ? null : Image(image: m.miniature!, fit: BoxFit.cover))),
              const SizedBox(width: 12),
              Expanded(child: Text('Média ${i + 1} · ${m.nature}', style: YannText.semi13h189.copyWith(color: c.texte))),
              const SizedBox(width: 12),
              Semantics(
                label: 'Réorganiser le média ${i + 1}',
                child: SizedBox.square(dimension: 44, child: Center(child: YannIcon(YannIcons.poignee, taille: 22, couleur: c.texte))),
              ),
            ]),
          ),
          const SizedBox(height: 8),
          ChampPartie(libelle: 'Légende individuelle', controleur: individuelles[i], hauteur: 60),
          if (modif) ...[const SizedBox(height: 8), const OptionPartie('Retirer ce média', icone: YannIcons.cercleMoins)],
        ],
      ]);

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final secondaire = YannText.regular13h189.copyWith(color: c.texteSecondaire);
    final p = widget.premiere;
    final modif = widget.modification != null;
    final n = legende.text.characters.length;
    final avis = switch (widget.etat) {
      EtatPartie.preparation => const AvisPartie('Préparation du média en cours… La légende est conservée.'),
      EtatPartie.enregistrement => const AvisPartie('Enregistrement de la partie en cours…'),
      EtatPartie.erreur => AvisPartie(
          modif ? 'La partie n’a pas pu être enregistrée. Votre texte et vos médias sont conservés.' : 'Le média n’a pas pu être préparé. Votre sélection et votre légende sont conservées.',
          erreur: true),
      EtatPartie.pret => null,
    };
    final sociales = [
      OptionPartie(p ? 'Mention et hashtags' : 'Mentions et hashtags', precision: widget.mentions, compacte: p),
      OptionPartie('Localisation facultative', precision: widget.lieu, icone: YannIcons.repere, compacte: p),
      OptionPartie('Texte alternatif', precision: 'Décrire ce média', compacte: p),
    ];
    final List<Widget> options;
    if (p && modif) {
      options = [
        const OptionPartie('Recadrer', precision: 'Original', icone: YannIcons.recadrer, compacte: true),
        const OptionPartie('Ordre du carrousel', precision: 'Ruelle, façade, atelier · 3 médias', compacte: true),
        const OptionPartie('Retirer un média', icone: YannIcons.cercleMoins, compacte: true),
        OptionPartie('Couverture vidéo', precision: widget.couverture ?? 'Image à 00:08', compacte: true),
        OptionPartie('Mentions, hashtags et localisation', precision: '${widget.mentions} · ${widget.lieu}', compacte: true),
      ];
    } else {
      options = [
        if (modif && widget.nature == 'Photo') const OptionPartie('Recadrer', precision: 'Original', icone: YannIcons.recadrer),
        if (widget.couverture != null) OptionPartie('Couverture de la partie Post', precision: widget.couverture),
        if (widget.nature == 'Vidéo' && !modif) const OptionPartie('Son', precision: 'Son original activé', icone: YannIcons.volume),
        if (widget.vignettes.isNotEmpty) ...[
          const AvisPartie('Nouvelle couverture sélectionnée à 00:08. La vidéo est conservée.', icone: YannIcons.coche),
          SizedBox(height: 22, child: Text('Couverture de la partie Post', style: YannText.semi15.copyWith(height: 1.45, color: c.texte))),
          Row(children: [
            for (final (i, v) in widget.vignettes.indexed) ...[
              if (i > 0) const SizedBox(width: 8),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Container(
                    height: 64,
                    foregroundDecoration: BoxDecoration(
                      border: Border.all(color: i == widget.vignetteChoisie ? c.texte : c.bordure, width: i == widget.vignetteChoisie ? 2 : 1),
                    ),
                    child: Image(image: v, fit: BoxFit.cover, width: double.infinity),
                  ),
                  const SizedBox(height: 4),
                  Text('00:${(i * 8).toString().padLeft(2, '0')}', style: YannText.apercu12.copyWith(color: c.texteSecondaire)),
                ]),
              ),
            ],
          ]),
        ],
        if (modif && widget.carrousel.isNotEmpty) _medias(c, true),
        if (p) ...sociales else Column(children: sociales),
        if (!modif && widget.carrousel.isNotEmpty) _medias(c, false),
      ];
    }
    final corps = <Widget>[
      if (modif)
        Text('Partie ${widget.modification} · Post · Modifications non enregistrées', style: secondaire)
      else if (!p)
        Text('Post · ${widget.nature}', style: secondaire),
      if (modif && avis != null) avis,
      ApercuPartie(widget.image, hauteur: p && !modif ? 220 : widget.hauteurMedia, indication: widget.indication),
      if (!modif && avis != null) avis,
      ChampPartie(
        libelle: modif ? 'Légende de la partie' : (p ? 'Légende' : 'Légende de cette partie · Facultative'),
        controleur: legende,
        indication: 'Ajouter une légende à cette partie…',
        hauteur: widget.hauteurChamp ?? (widget.clavier != null ? 72 : 92),
        marge: p ? 16 : 12,
        centre: p,
        focus: widget.clavier != null,
        onChanged: (_) => setState(() {}),
      ),
      if (!(p && modif)) SizedBox(height: 17, child: Text('$n caractères', style: YannText.apercu12.copyWith(color: c.texteSecondaire))),
      ...options,
    ];
    final enregistrement = widget.etat == EtatPartie.enregistrement;
    final page = SafeArea(
      bottom: widget.clavier == null,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (modif)
          EnTeteCombine('Modifier la partie', gauche: 'Annuler', tailleGauche: p ? 13 : 12, action: 'Enregistrer', actionActive: !enregistrement, onAction: () => widget.onAjouter?.call(legende.text))
        else
          const EnTeteCombine('Partie Post', retour: true, decalage: 27),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
            for (final (i, w) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
          ]),
        ),
        PiedCombine([
          if (widget.etat == EtatPartie.erreur)
            const BoutonCombine('Réessayer', principal: true)
          else if (modif)
            BoutonCombine(enregistrement ? 'Enregistrement…' : 'Enregistrer', principal: true, actif: !enregistrement, onTap: () => widget.onAjouter?.call(legende.text))
          else
            BoutonCombine('Ajouter la partie', principal: true, actif: widget.etat == EtatPartie.pret, onTap: () => widget.onAjouter?.call(legende.text)),
        ]),
        ?widget.clavier,
      ]),
    );
    if (!widget.abandon) return page;
    return Stack(children: [
      Positioned.fill(child: page),
      ...voileDialogue(
        DialogueCombine(
          titre: 'Abandonner les modifications ?',
          texte: 'Vos modifications non enregistrées seront perdues.',
          brouillon: false,
          onContinuer: () => Navigator.maybePop(context),
        ),
        haut: 499,
        fond: 207,
      ),
    ]);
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
                decoration: const BoxDecoration(color: YannColors.mediaBlanc, shape: BoxShape.circle),
                child: Text('$ordre', style: YannText.regular12.copyWith(color: YannColors.mediaNoir)),
              ),
            ),
          if (duree != null) Positioned(left: 6, bottom: 6, child: Text(duree!, style: YannText.regular11.copyWith(color: YannColors.mediaBlanc))),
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
    final c = YannColors.of(context);
    final choisis = medias.where((m) => m.ordre != null).length;
    final corps = <Widget>[
      ApercuPartie(apercu, hauteur: 160),
      SizedBox(
        height: 44,
        child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          Text('Récents⌄', style: YannText.semi15.copyWith(color: c.texte)),
          Text('Simple', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
          Text('✓ Multiple', style: YannText.regular13.copyWith(color: c.texte)),
        ]),
      ),
      OptionPartie('Appareil photo', icone: YannIcons.appareilPhoto, onTap: onAppareil),
      Wrap(spacing: 2, runSpacing: 2, children: [for (final m in medias) _Tuile(m.image, ordre: m.ordre, duree: m.duree)]),
      Text('$choisis médias sélectionnés pour cette partie', style: YannText.regular13h189.copyWith(color: c.texteSecondaire)),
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
    final c = YannColors.of(context);
    final secondaire = YannText.regular13h189.copyWith(color: c.texteSecondaire);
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
                child: Center(widthFactor: 1, child: Text(f, style: YannText.regular13.copyWith(color: f == format ? c.actionTexte : c.texte))),
              ),
            ),
          ),
      ]),
      OptionPartie('Rotation 90°', icone: YannIcons.rotation, onTap: () => setState(() => quarts = (quarts + 1) % 4)),
      OptionPartie('Réinitialiser', icone: YannIcons.annuler, onTap: () => setState(() {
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
