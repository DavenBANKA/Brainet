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
  const ActionLecture(this.libelle, this.icone, {this.danger = false, this.aDroite = false, this.onTap});
  final VoidCallback? onTap;
  final String libelle;
  final BrainetIconData icone;
  final bool danger;
  /// Icône à droite du libellé (menu du Combiné enregistré).
  final bool aDroite;
}

/// Panneau bas de la lecture : poignée, titre (17 Semi Bold), fermeture, actions 44.
class PanneauLecture extends StatelessWidget {
  const PanneauLecture({super.key, required this.titre, this.actions = const [], this.contenu = const [], this.fermer = true, this.sousTitre, this.simple = false, this.onFermer});
  final VoidCallback? onFermer;
  /// Panneau des sections 86-87 récentes : marge haute 16, poignée, titre, options espacées de 12.
  final bool simple;
  final String titre;
  final String? sousTitre;
  final List<ActionLecture> actions;
  final List<Widget> contenu;
  final bool fermer;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    if (simple) {
      final items = <Widget>[
        Center(child: Container(width: 36, height: 4, decoration: BoxDecoration(color: c.texteSecondaire, borderRadius: BorderRadius.circular(2)))),
        SizedBox(height: 25, child: Text(titre, style: BrainetText.semi15.copyWith(fontSize: 17, height: 1.45, color: c.texte))),
        ...contenu,
      ];
      return Container(
        alignment: Alignment.topCenter,
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
        decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure), borderRadius: const BorderRadius.vertical(top: Radius.circular(20))),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          for (final (i, w) in items.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
        ]),
      );
    }
    return Container(
      alignment: Alignment.topCenter,
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 34),
      decoration: BoxDecoration(
        color: c.surface,
        border: Border.all(color: c.bordure),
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
            if (fermer)
              Semantics(
                button: true,
                label: 'Fermer',
                child: GestureDetector(onTap: onFermer, child: SizedBox.square(dimension: 44, child: Center(child: BrainetIcon(BrainetIcons.fermer, taille: 24, couleur: c.texte)))),
              ),
          ]),
        ),
        const SizedBox(height: 12),
        ...contenu,
        for (final a in actions)
          Semantics(
            button: true,
            label: a.libelle,
            excludeSemantics: true,
            child: GestureDetector(
             behavior: HitTestBehavior.opaque,
             onTap: a.onTap,
             child: SizedBox(
              height: 44,
              child: Row(children: [
                if (!a.aDroite) ...[BrainetIcon(a.icone, taille: 22, couleur: a.danger ? c.erreur : c.texte), const SizedBox(width: 12)],
                Expanded(child: Text(a.libelle, style: BrainetText.menu14.copyWith(height: 1.4, color: a.danger ? c.erreur : c.texte))),
                if (a.aDroite) BrainetIcon(a.icone, taille: 22, couleur: a.danger ? c.erreur : c.texte),
              ]),
             ),
            ),
          ),
      ]),
    );
  }
}

/// Entrée du sommaire d'un Combiné.
class EntreeSommaire {
  const EntreeSommaire({required this.type, required this.titre, this.miniature, this.memo = false, this.onTap});
  /// « Partie 3 · Post vidéo · 00:24 ».
  final String type;
  final String titre;
  final ImageProvider? miniature;
  final bool memo;
  final VoidCallback? onTap;
}

/// Panneau « Sommaire » (Figma 86) : poignée 24, titre 17 + nombre, filet, cartes de partie 76
/// (numéro 28, miniature 38 × 52 ou « ¶ » pour un Mémo, type 11, titre 13 Semi Bold, « En lecture »).
class PanneauSommaire extends StatelessWidget {
  const PanneauSommaire({super.key, required this.parties, this.active = 0});
  final List<EntreeSommaire> parties;
  final int active;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final n = parties.length;
    return Container(
      decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(height: 24, child: Center(child: Container(width: 36, height: 4, decoration: BoxDecoration(color: c.texteSecondaire, borderRadius: BorderRadius.circular(2))))),
        SizedBox(
          height: 44,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(children: [
              Semantics(header: true, child: Text('Sommaire', style: BrainetText.semi15.copyWith(fontSize: 17, height: 24.7 / 17, color: c.texte))),
              const SizedBox(width: 8),
              Text('$n partie${n > 1 ? 's' : ''}', style: BrainetText.regular13.copyWith(color: c.texteSecondaire)),
            ]),
          ),
        ),
        Container(height: 1, color: c.bordure),
        Expanded(
          child: ListView(padding: EdgeInsets.zero, children: [
            for (final (i, e) in parties.indexed) _carte(context, c, i, e, i == active, i == n - 1),
          ]),
        ),
      ]),
    );
  }

  Widget _carte(BuildContext context, BrainetColors c, int i, EntreeSommaire e, bool actif, bool derniere) {
    final petit = BrainetText.regular11.copyWith(height: 13.3 / 11, color: c.texteSecondaire);
    final carte = Container(
      height: 76,
      padding: const EdgeInsets.symmetric(horizontal: 12),
      decoration: BoxDecoration(color: actif ? c.surface : null, border: derniere ? null : Border(bottom: BorderSide(color: c.bordure))),
      child: Row(children: [
        Container(
          width: 28,
          height: 28,
          alignment: Alignment.center,
          decoration: BoxDecoration(color: actif ? c.actionFond : c.surface, shape: BoxShape.circle, border: actif ? null : Border.all(color: c.bordure)),
          child: Text('${i + 1}',
              style: BrainetText.regular13.copyWith(
                  fontVariations: [FontVariation.weight(actif ? 700 : 600)], color: actif ? c.actionTexte : c.texteSecondaire)),
        ),
        const SizedBox(width: 12),
        e.memo || e.miniature == null
            ? Container(
                width: 38,
                height: 52,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(4)),
                child: Text('¶', style: BrainetText.regular15.copyWith(fontSize: 18, height: 21.8 / 18, color: c.texteSecondaire)),
              )
            : ClipRRect(borderRadius: BorderRadius.circular(4), child: Image(image: e.miniature!, width: 38, height: 52, fit: BoxFit.cover)),
        const SizedBox(width: 12),
        Expanded(
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(e.type, maxLines: 1, overflow: TextOverflow.ellipsis, style: petit),
            const SizedBox(height: 2),
            Text(e.titre, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.semi13.copyWith(height: 18.2 / 13, color: c.texte)),
            if (actif) ...[const SizedBox(height: 2), Text('En lecture', style: petit)],
          ]),
        ),
      ]),
    );
    if (e.onTap == null) return carte;
    return Semantics(button: true, selected: actif, label: '${e.type} : ${e.titre}', excludeSemantics: true, child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: e.onTap, child: carte));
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
    this.titre = 'Combiné',
    this.gauche,
    this.voirCombine = false,
    this.progression = true,
    this.arrierePlan,
    this.arrierePlanSuite,
    this.hautPanneau,
    this.hautDialogue = 300,
    this.onRetour,
    this.onOptions,
    this.onPrecedente,
    this.onSuivante,
    this.onSommaire,
    this.actionsGlobales = false,
    this.defilement = 0,
    this.partieIndisponible,
    this.sansAction = false,
    this.piedAction,
  });
  /// En-tête sans action à droite.
  final bool sansAction;
  /// Pied réduit à une action (à la place de la progression).
  final Widget? piedAction;
  /// Rang (1…) d'une partie indisponible : segment rouge à 50 %.
  final int? partieIndisponible;
  /// Défilement initial du contenu (captures).
  final double defilement;
  /// Ligne « Commenter · Partager · Enregistrer » sous la navigation (fin de lecture).
  final bool actionsGlobales;
  final VoidCallback? onRetour, onOptions, onPrecedente, onSuivante, onSommaire;
  /// Fond d'un panneau ouvert sur la couverture : seul le titre, atténué (opacité 0,25).
  final String? arrierePlan;
  /// Seconde ligne du fond atténué (13/15,7 secondaire).
  final String? arrierePlanSuite;
  /// Ordonnée Figma du haut du panneau (il descend jusqu'en bas de l'écran).
  final double? hautPanneau;
  final double hautDialogue;
  /// Titre de l'en-tête (« Partie 3 sur 6 » pour la lecture d'une partie).
  final String titre;
  /// Libellé à gauche (« Retour Combiné ») à la place de la flèche.
  final String? gauche;
  /// Ligne « Voir le Combiné complet » au-dessus de la progression (section 87).
  final bool voirCombine;
  /// Progression par segments ; sinon navigation « Précédente · Retour au sommaire · Suivante ».
  final bool progression;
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

  Widget _tap(VoidCallback? f, String libelle, Widget enfant) =>
      f == null ? enfant : Semantics(button: true, label: libelle, child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: f, child: enfant));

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
        Expanded(child: Container(height: 2, color: i + 1 == partieIndisponible ? BrainetColors.indisponible.withValues(alpha: 0.5) : (i < partie ? c.texte : c.bordure))),
      ],
    ]);
    final navigation = SizedBox(
      height: 44,
      child: navigationTexte
          ? Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              _tap(onPrecedente, 'Précédent', Opacity(opacity: partie <= 1 ? 0.6 : 1, child: Text('Précédent', style: BrainetText.regular12.copyWith(color: partie <= 1 ? c.texteSecondaire : c.texte)))),
              _tap(onSommaire, 'Sommaire', Text('Sommaire', style: BrainetText.regular13.copyWith(color: c.texte))),
              _tap(onSuivante, 'Suivant', Opacity(opacity: partie >= total ? 0.6 : 1, child: Text('Suivant', style: BrainetText.regular12.copyWith(color: partie >= total ? c.texteSecondaire : c.texte)))),
            ])
          : Row(children: [
              _tap(onPrecedente, 'Partie précédente', BrainetIcon(BrainetIcons.chevronGauche, taille: 22, couleur: c.texte)),
              Expanded(child: _tap(onSommaire, 'Sommaire', Center(child: Text('Sommaire', style: BrainetText.semi15.copyWith(color: c.texte))))),
              _tap(onSuivante, 'Partie suivante', BrainetIcon(BrainetIcons.chevronDroite, taille: 22, couleur: c.texte)),
            ]),
    );
    final page = SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCombine(titre, retour: true, decalage: 27, gauche: gauche, action: sansAction ? null : (favori ? '☆   …' : '…'), onFermer: onRetour, onAction: onOptions),
        Expanded(
          child: centre ??
              (arrierePlan != null
                  ? Padding(
                      padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                      child: Align(
                        alignment: Alignment.topLeft,
                        child: Opacity(
                          opacity: 0.25,
                          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Text(arrierePlan!, style: BrainetText.regular15.copyWith(color: c.texte)),
                            if (arrierePlanSuite != null) ...[
                              const SizedBox(height: 12),
                              Text(arrierePlanSuite!, style: BrainetText.regular13.copyWith(color: c.texteSecondaire)),
                            ],
                          ]),
                        ),
                      ),
                    )
                  : null) ??
              ListView(controller: defilement == 0 ? null : ScrollController(initialScrollOffset: defilement), padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
                for (final (i, b) in blocs.indexed) ...[if (i > 0) SizedBox(height: espacement), _bloc(context, b)],
              ]),
        ),
        if (pied)
          Container(
            decoration: BoxDecoration(color: c.fond, border: Border(top: BorderSide(color: c.bordure))),
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
            child: piedAction ?? Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              if (voirCombine && progression) ...[
                SizedBox(height: 19, child: Text('Voir le Combiné complet', style: BrainetText.semi13h189.copyWith(color: c.texte))),
                const SizedBox(height: 8),
              ],
              if (voirCombine && !progression) ...[
                const OptionPartie('Voir le Combiné complet', icone: BrainetIcons.retour),
                const SizedBox(height: 8),
                SizedBox(
                  height: 44,
                  child: Row(children: [
                    for (final t in ['Précédente', 'Retour au sommaire', 'Suivante']) Expanded(child: Text(t, style: BrainetText.apercu12.copyWith(color: c.texte))),
                  ]),
                ),
              ] else ...[
                SizedBox(height: 19, child: Text('Partie $partie sur $total', style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire))),
                const SizedBox(height: 8),
                segments,
                const SizedBox(height: 8),
                navigation,
                if (actionsGlobales) ...[
                  const SizedBox(height: 8),
                  SizedBox(
                    height: 19,
                    child: Row(children: [
                      for (final (i, t) in ['Commenter', 'Partager', 'Enregistrer'].indexed) ...[
                        if (i > 0) const SizedBox(width: 16),
                        Expanded(child: Text(t, style: BrainetText.regular13h189.copyWith(color: c.texte))),
                      ],
                    ]),
                  ),
                ],
              ],
            ]),
          ),
      ]),
    );
    return Stack(children: [
      Positioned.fill(child: page),
      if (panneau != null)
        hautPanneau != null ? Positioned(left: 0, right: 0, top: hautPanneau, bottom: 0, child: panneau!) : Positioned(left: 0, right: 0, bottom: 0, child: panneau!),
      if (dialogue != null) Positioned(left: 16, right: 16, top: hautDialogue, child: dialogue!),
    ]);
  }
}

/// Barre d'interactions du Combiné (J'aime, commentaires, republications, partage, enregistrement).
class InteractionsCombine extends StatelessWidget {
  const InteractionsCombine({super.key, this.jaime = 128, this.commentaires = 12, this.republications = 24, this.enregistre = false});
  final int jaime, commentaires, republications;
  final bool enregistre;
  @override
  Widget build(BuildContext context) => ActionsSociales(
        p: PublicationVue(
          id: 'combine',
          nom: 'Claire Martin',
          pseudo: 'claire.photo',
          date: '3 octobre',
          jaime: jaime,
          commentaires: commentaires,
          republications: republications,
          enregistre: enregistre,
        ),
      );
}

/// Auteur du Combiné réutilisé hors de l'aperçu final.
Widget auteurLecture(ImageProvider avatar, {bool options = false}) => AuteurCombine(avatar: avatar, options: options);

/// En-tête d'une partie lue seule : filet de continuité et « Partie N · Type ».
class NumeroPartie extends StatelessWidget {
  const NumeroPartie(this.texte, {super.key});
  final String texte;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return SizedBox(
      height: 24,
      child: Row(children: [
        Container(width: 1, color: c.bordure),
        const SizedBox(width: 8),
        Text(texte, style: BrainetText.semi13h189.copyWith(color: c.texte)),
      ]),
    );
  }
}
