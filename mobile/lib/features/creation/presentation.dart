// 07B — section 83 : couverture et présentation du Combiné.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'combine.dart';
import 'partie_post.dart';

enum EtatPresentation { normal, sansCouverture, titreVide, titreLong, invitation, erreurMedia }

/// 83 — Présenter le Combiné : couverture, titre obligatoire, présentation, réglages.
class PresentationScreen extends StatefulWidget {
  const PresentationScreen({
    super.key,
    this.premiere = false,
    this.couverture,
    this.medias = const [],
    this.titre = 'Porto, au fil des ruelles',
    this.presentation = 'Un carnet de promenade, entre photos et notes. Suivre la lumière, s’arrêter, puis repartir.',
    this.hauteurTitre = 52,
    this.etat = EtatPresentation.normal,
    this.clavier,
    this.onSuivant,
  });
  /// Vue 01 : champs centrés, un seul réglage « Paramètres sociaux et collaborateurs ».
  final bool premiere;
  final ImageProvider? couverture;
  /// Médias des parties proposés comme couverture (sans couverture choisie).
  final List<ImageProvider> medias;
  final String titre, presentation;
  final double hauteurTitre;
  final EtatPresentation etat;
  final Widget? clavier;
  final void Function(String titre, String presentation)? onSuivant;
  @override
  State<PresentationScreen> createState() => _PresentationScreenState();
}

class _PresentationScreenState extends State<PresentationScreen> {
  late final titre = TextEditingController(text: widget.titre);
  late final presentation = TextEditingController(text: widget.presentation);
  static const limiteTitre = 120;

  @override
  void dispose() {
    titre.dispose();
    presentation.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final p = widget.premiere;
    final clavier = widget.clavier != null;
    final compteur = BrainetText.apercu12.copyWith(color: c.texteSecondaire);
    final secondaire = BrainetText.regular13h189.copyWith(color: c.texteSecondaire);
    final t = titre.text.trim();
    final bloque = t.isEmpty || t.characters.length > limiteTitre || widget.etat == EtatPresentation.erreurMedia;
    final corps = <Widget>[
      ...switch (widget.etat) {
        EtatPresentation.titreLong => [const AvisPartie('Le titre dépasse la longueur autorisée. Raccourcissez-le pour continuer.', erreur: true)],
        EtatPresentation.invitation => [const AvisPartie('Inès · @ines.cree — Invitation en attente', icone: BrainetIcons.coche)],
        EtatPresentation.erreurMedia => [const AvisPartie('La couverture n’a pas pu être préparée. Votre titre et votre Présentation sont conservés.', erreur: true)],
        _ => <Widget>[],
      },
      SizedBox(height: 22, child: Text('Couverture', style: BrainetText.semi15.copyWith(height: 1.45, color: c.texte))),
      if (widget.etat == EtatPresentation.sansCouverture) ...[
        const BoutonCombine('Choisir parmi les médias des parties'),
        Row(children: [
          for (final (i, m) in widget.medias.indexed) ...[
            if (i > 0) const SizedBox(width: 8),
            Expanded(child: ClipRRect(borderRadius: BorderRadius.circular(4), child: Image(image: m, height: 84, fit: BoxFit.cover))),
          ],
        ]),
        Text('Photo de la partie 1 ou image d’une vidéo.', style: secondaire),
      ] else ...[
        ApercuPartie(widget.couverture, hauteur: clavier ? 56 : 148),
        if (!clavier)
          OptionPartie('Choisir ou cadrer la couverture', precision: p ? null : 'Médias existants des parties', icone: BrainetIcons.recadrer),
      ],
      ChampPartie(
        libelle: 'Titre du Combiné · Obligatoire',
        controleur: titre,
        indication: 'Ajouter le titre du Combiné…',
        hauteur: widget.hauteurTitre,
        marge: p ? 16 : 12,
        centre: p,
        onChanged: (_) => setState(() {}),
      ),
      SizedBox(height: 17, child: Text('${titre.text.characters.length} caractères', style: compteur)),
      if (t.isEmpty) Text('Ajoutez un titre pour continuer.', style: BrainetText.regular13h189.copyWith(color: c.texte)),
      ChampPartie(
        libelle: 'Présentation · Facultative, recommandée',
        controleur: presentation,
        indication: 'Présentez votre Combiné en quelques mots…',
        marge: p ? 16 : 12,
        centre: p,
        focus: clavier,
        onChanged: (_) => setState(() {}),
      ),
      if (p)
        SizedBox(height: 17, child: Text('La présentation est distincte des légendes de vos Posts.', style: compteur))
      else ...[
        SizedBox(height: 17, child: Text('${presentation.text.characters.length} caractères', style: compteur)),
        Text('La Présentation concerne le Combiné complet, pas la légende d’un Post.', style: secondaire),
      ],
      if (p)
        const OptionPartie('Paramètres sociaux et collaborateurs')
      else ...[
        const OptionPartie('Mentions et hashtags du Combiné', precision: '@ines.cree · #Porto'),
        const OptionPartie('Localisation du Combiné', precision: 'Porto, Portugal', icone: BrainetIcons.repere),
        OptionPartie('Collaborateurs', precision: widget.etat == EtatPresentation.invitation ? 'Inès · invitation en attente' : 'Aucune invitation', icone: BrainetIcons.personnes),
        const OptionPartie('Assistance IA', precision: 'Confirmation avant insertion', icone: BrainetIcons.etincelles),
      ],
    ];
    return SafeArea(
      bottom: !clavier,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCombine('Présenter le Combiné', retour: true, decalage: 27, action: 'Suivant', actionActive: !bloque, onAction: () => widget.onSuivant?.call(titre.text.trim(), presentation.text.trim())),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
            for (final (i, w) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
          ]),
        ),
        PiedCombine([
          if (widget.etat == EtatPresentation.erreurMedia)
            const BoutonCombine('Réessayer', principal: true)
          else
            BoutonCombine('Suivant', principal: true, actif: !bloque, onTap: () => widget.onSuivant?.call(titre.text.trim(), presentation.text.trim())),
        ]),
        ?widget.clavier,
      ]),
    );
  }
}
