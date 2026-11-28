// 07B — section 86 : lecture d'un Combiné publié (couverture, parties, panneaux, états).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/social_kit.dart' show ActionsSociales, PublicationVue;
import '../../ui/tokens.dart';
import 'apercu_final.dart' show AuteurCombine;
import 'combine.dart';
import 'partie_post.dart';

/// Élément du fil de lecture d'un Combiné.
sealed class BlocLecture {
  const BlocLecture();
}

/// Libellé de partie (« Partie 1 sur 6 · Post photo »), 15/21,8 secondaire.
class BlocEtiquette extends BlocLecture {
  const BlocEtiquette(this.texte);
  final String texte;
}

class BlocMedia extends BlocLecture {
  const BlocMedia(this.image, {this.hauteur = 220, this.indication});
  final ImageProvider? image;
  final double hauteur;
  final String? indication;
}

class BlocTexte extends BlocLecture {
  const BlocTexte(this.texte, {this.secondaire = false});
  final String texte;
  final bool secondaire;
}

class BlocTitre extends BlocLecture {
  const BlocTitre(this.texte);
  final String texte;
}

class BlocCarte extends BlocLecture {
  const BlocCarte(this.numero, this.partie);
  final int numero;
  final PartieVue partie;
}

/// Tout autre élément (avis, auteur, actions…).
class BlocWidget extends BlocLecture {
  const BlocWidget(this.enfant);
  final Widget enfant;
}

/// Action d'un panneau de lecture.
class ActionLecture {
  const ActionLecture(this.libelle, this.icone, {this.danger = false, this.aDroite = false});
  final String libelle;
  final BrainetIconData icone;
  final bool danger;
  /// Icône à droite du libellé (menu du Combiné enregistré).
  final bool aDroite;
}

/// Panneau bas de la lecture : poignée, titre (17 Semi Bold), fermeture, actions 44.
class PanneauLecture extends StatelessWidget {
  const PanneauLecture({super.key, required this.titre, this.actions = const [], this.contenu = const [], this.fermer = true, this.sousTitre});
  final String titre;
  final String? sousTitre;
  final List<ActionLecture> actions;
  final List<Widget> contenu;
  final bool fermer;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 34),
      decoration: BoxDecoration(
        color: c.surface,
        border: Border.all(color: c.bordure),
        borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
      ),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(height: 24, child: Center(child: Container(width: 36, height: 4, decoration: BoxDecoration(color: c.texteSecondaire, borderRadius: BorderRadius.circular(2))))),
        const SizedBox(height: 12),
        SizedBox(
          height: 44,
          child: Row(children: [
            Expanded(
              child: Text.rich(TextSpan(children: [
                TextSpan(text: titre, style: BrainetText.semi15.copyWith(fontSize: 17, height: 1.45, color: c.texte)),
                if (sousTitre != null) TextSpan(text: '  $sousTitre', style: BrainetText.regular12.copyWith(color: c.texteSecondaire)),
              ])),
            ),
            if (fermer) SizedBox.square(dimension: 44, child: Center(child: BrainetIcon(BrainetIcons.fermer, taille: 24, couleur: c.texte))),
          ]),
        ),
        const SizedBox(height: 12),
        ...contenu,
        for (final a in actions)
          Semantics(
            button: true,
            label: a.libelle,
            excludeSemantics: true,
            child: SizedBox(
              height: 44,
              child: Row(children: [
                if (!a.aDroite) ...[BrainetIcon(a.icone, taille: 22, couleur: a.danger ? c.erreur : c.texte), const SizedBox(width: 12)],
                Expanded(child: Text(a.libelle, style: BrainetText.menu14.copyWith(height: 1.4, color: a.danger ? c.erreur : c.texte))),
                if (a.aDroite) BrainetIcon(a.icone, taille: 22, couleur: a.danger ? c.erreur : c.texte),
              ]),
            ),
          ),
      ]),
    );
  }
}

/// 86 — Lecture d'un Combiné : contenu en blocs, progression par parties, panneau éventuel.
class LectureCombineScreen extends StatelessWidget {
  const LectureCombineScreen({
    super.key,
    this.blocs = const [],
    this.partie = 1,
    this.total = 6,
    this.navigationTexte = false,
    this.favori = true,
    this.panneau,
    this.dialogue,
    this.centre,
    this.pied = true,
    this.espacement = 12,
  });
  final List<BlocLecture> blocs;
  final int partie, total;
  /// Navigation « Précédent · Sommaire · Suivant » en texte (sinon chevrons).
  final bool navigationTexte;
  /// Action d'en-tête « ☆ … » (sinon « … »).
  final bool favori;
  final Widget? panneau, dialogue;
  /// Contenu centré à la place des blocs (erreur, indisponible).
  final Widget? centre;
  final bool pied;
  final double espacement;

  Widget _bloc(BuildContext context, BlocLecture b) {
    final c = BrainetColors.of(context);
    return switch (b) {
      BlocEtiquette(:final texte) => Text(texte, style: BrainetText.texte15h218.copyWith(color: c.texteSecondaire)),
      BlocMedia(:final image, :final hauteur, :final indication) => ApercuPartie(image, hauteur: hauteur, indication: indication),
      BlocTexte(:final texte, :final secondaire) =>
        Text(texte, style: (secondaire ? BrainetText.regular13h189 : BrainetText.texte15h218).copyWith(color: secondaire ? c.texteSecondaire : c.texte)),
      BlocTitre(:final texte) => Text(texte, style: BrainetText.titre26.copyWith(color: c.texte)),
      BlocCarte(:final numero, :final partie) => CartePartie(numero, partie),
      BlocWidget(:final enfant) => enfant,
    };
  }

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final segments = Row(children: [
      for (var i = 0; i < total; i++) ...[
        if (i > 0) const SizedBox(width: 4),
        Expanded(child: Container(height: 2, color: i < partie ? c.texte : c.bordure)),
      ],
    ]);
    final navigation = SizedBox(
      height: 44,
      child: navigationTexte
          ? Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              Opacity(opacity: partie <= 1 ? 0.6 : 1, child: Text('Précédent', style: BrainetText.regular12.copyWith(color: partie <= 1 ? c.texteSecondaire : c.texte))),
              Text('Sommaire', style: BrainetText.regular13.copyWith(color: c.texte)),
              Text('Suivant', style: BrainetText.regular12.copyWith(color: c.texte)),
            ])
          : Row(children: [
              BrainetIcon(BrainetIcons.chevronGauche, taille: 22, couleur: c.texte),
              Expanded(child: Center(child: Text('Sommaire', style: BrainetText.semi15.copyWith(color: c.texte)))),
              BrainetIcon(BrainetIcons.chevronDroite, taille: 22, couleur: c.texte),
            ]),
    );
    final page = SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCombine('Combiné', retour: true, decalage: 27, action: favori ? '☆   …' : '…'),
        Expanded(
          child: centre ??
              ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
                for (final (i, b) in blocs.indexed) ...[if (i > 0) SizedBox(height: espacement), _bloc(context, b)],
              ]),
        ),
        if (pied)
          Container(
            decoration: BoxDecoration(color: c.fond, border: Border(top: BorderSide(color: c.bordure))),
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              SizedBox(height: 19, child: Text('Partie $partie sur $total', style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire))),
              const SizedBox(height: 8),
              segments,
              const SizedBox(height: 8),
              navigation,
            ]),
          ),
      ]),
    );
    return Stack(children: [
      Positioned.fill(child: page),
      if (panneau != null || dialogue != null) Positioned.fill(child: ColoredBox(color: BrainetColors.mediaNoir.withValues(alpha: 0.8))),
      if (panneau != null) Positioned(left: 0, right: 0, bottom: 0, child: panneau!),
      if (dialogue != null) Positioned(left: 16, right: 16, top: 0, bottom: 0, child: Center(child: dialogue)),
    ]);
  }
}

/// Barre d'interactions du Combiné (J'aime, commentaires, republications, partage, enregistrement).
class InteractionsCombine extends StatelessWidget {
  const InteractionsCombine({super.key});
  @override
  Widget build(BuildContext context) => const ActionsSociales(
        p: PublicationVue(id: 'combine', nom: 'Claire Martin', pseudo: 'claire.photo', date: '3 octobre', jaime: 128, commentaires: 12, republications: 24),
      );
}

/// Auteur du Combiné réutilisé hors de l'aperçu final.
Widget auteurLecture(ImageProvider avatar, {bool options = false}) => AuteurCombine(avatar: avatar, options: options);
