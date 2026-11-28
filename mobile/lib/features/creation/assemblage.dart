// 07B — section 79 : assemblage du Combiné (liste ordonnée des parties).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'combine.dart';
import 'partie_post.dart';

/// Fond opaque à partir de [fond] et dialogue posé à [haut] (ordonnées Figma).
List<Widget> voileDialogue(Widget dialogue, {required double haut, required double fond}) => [
      Positioned(left: 0, right: 0, top: fond, bottom: 0, child: Builder(builder: (context) => ColoredBox(color: BrainetColors.of(context).fond))),
      Positioned(left: 28, right: 28, top: haut, child: dialogue),
    ];

enum EtatAssemblage { normal, misAJour, unePartie, limite, sauvegarde, sauvegardee, echec, menu, quitter, modification }

/// Partie dans la liste organisable : carte (marge 16, fond) + poignée 76 × 76.
class LignePartie extends StatelessWidget {
  const LignePartie(this.numero, this.partie, {super.key, this.onMenu});
  final int numero;
  final PartieVue partie;
  final VoidCallback? onMenu;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Row(children: [
      Expanded(
        child: Container(
          color: c.fond,
          padding: const EdgeInsets.all(16),
          child: CartePartie(numero, partie, hauteur: null, onMenu: onMenu),
        ),
      ),
      Semantics(
        label: 'Réorganiser la partie $numero',
        child: Container(
          width: 76,
          height: 76,
          color: c.fond,
          alignment: Alignment.center,
          child: BrainetIcon(BrainetIcons.poignee, taille: 22, couleur: c.texte),
        ),
      ),
    ]);
  }
}

/// Panneau d'actions d'une partie (Modifier, Déplacer, Retirer).
class MenuPartie extends StatelessWidget {
  const MenuPartie({super.key, required this.numero, required this.partie, this.onModifier, this.onHaut, this.onBas, this.onRetirer});
  final int numero;
  final PartieVue partie;
  final VoidCallback? onModifier, onHaut, onBas, onRetirer;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget option(String libelle, BrainetIconData icone, VoidCallback? onTap, {bool danger = false}) => Semantics(
          button: true,
          label: libelle,
          excludeSemantics: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onTap,
            child: Container(
              height: 48,
              foregroundDecoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
              child: Row(children: [
                Expanded(child: Text(libelle, style: BrainetText.semi15.copyWith(color: danger ? c.erreur : c.texte))),
                const SizedBox(width: 12),
                BrainetIcon(icone, taille: 22, couleur: danger ? c.erreur : c.texte),
              ]),
            ),
          ),
        );
    final items = <Widget>[
      Center(child: Container(width: 36, height: 4, decoration: BoxDecoration(color: c.texteSecondaire, borderRadius: BorderRadius.circular(2)))),
      SizedBox(height: 25, child: Text('Partie $numero · ${partie.type}', style: BrainetText.semi15.copyWith(fontSize: 17, height: 1.45, color: c.texte))),
      Text(partie.titre, style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire)),
      option('Modifier', BrainetIcons.crayonSimple, onModifier),
      option('Déplacer vers le haut', BrainetIcons.flecheHaut, onHaut),
      option('Déplacer vers le bas', BrainetIcons.flecheBas, onBas),
      option('Retirer', BrainetIcons.cercleMoins, onRetirer, danger: true),
    ];
    return Container(
      decoration: BoxDecoration(color: c.surface, border: Border(top: BorderSide(color: c.bordure))),
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 34),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (final (i, w) in items.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
      ]),
    );
  }
}

/// Dialogue de confirmation du Combiné (quitter la création, abandonner des modifications).
class DialogueCombine extends StatelessWidget {
  const DialogueCombine({
    super.key,
    this.titre = 'Quitter la création du Combiné ?',
    this.texte = 'Votre Combiné n’a pas été publié. Gardez-le comme brouillon ou abandonnez cette création.',
    this.brouillon = true,
    this.onContinuer,
    this.onBrouillon,
    this.onAbandonner,
  });
  final String titre, texte;
  /// Propose « Enregistrer comme brouillon ».
  final bool brouillon;
  final VoidCallback? onContinuer, onBrouillon, onAbandonner;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget bouton(String libelle, VoidCallback? onTap, {bool principal = false, bool danger = false}) => Semantics(
          button: true,
          label: libelle,
          excludeSemantics: true,
          child: GestureDetector(
            onTap: onTap,
            child: Container(
              height: 48,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: principal ? c.actionFond : c.surface,
                border: Border.all(color: principal ? c.actionFond : c.bordure),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(libelle, style: BrainetText.semi15.copyWith(color: principal ? c.actionTexte : (danger ? c.erreur : c.texte))),
            ),
          ),
        );
    final items = <Widget>[
      Text(titre, style: BrainetText.titre20.copyWith(color: c.texte)),
      Text(texte, style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire)),
      bouton('Continuer à modifier', onContinuer, principal: true),
      if (brouillon) bouton('Enregistrer comme brouillon', onBrouillon),
      bouton('Abandonner', onAbandonner, danger: true),
    ];
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
      foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (final (i, w) in items.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
      ]),
    );
  }
}

/// 79 — Assemblage : vue 01 (cartes à poignée intégrée) ou liste organisable.
class AssemblageScreen extends StatelessWidget {
  const AssemblageScreen({
    super.key,
    required this.parties,
    this.premiere = false,
    this.etat = EtatAssemblage.normal,
    this.total,
    this.menu,
    this.misAJour,
    this.onAjouter,
    this.onCouverture,
    this.onSuivant,
    this.onFermer,
    this.onReessayer,
    this.onMenu,
  });
  /// Parties affichées, avec leur numéro dans le Combiné.
  final List<(int, PartieVue)> parties;
  final bool premiere;
  final EtatAssemblage etat;
  /// Nombre total de parties (par défaut, celles affichées).
  final int? total;
  /// Numéro de la partie dont le menu est ouvert.
  final int? menu;
  /// Numéro de la partie mise à jour (avis « Partie N mise à jour. »).
  final int? misAJour;
  final VoidCallback? onAjouter, onCouverture, onSuivant, onFermer, onReessayer;
  final ValueChanged<int>? onMenu;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final n = total ?? parties.length;
    final secondaire = BrainetText.regular13h189.copyWith(color: c.texteSecondaire);
    final titre = n <= 1 ? '$n partie ajoutée' : '$n parties ajoutées';
    final modification = etat == EtatAssemblage.modification;
    final corps = premiere
        ? <Widget>[
            Text('Brouillon · Sauvegarde automatique', style: BrainetText.apercu12.copyWith(color: c.texteSecondaire)),
            Text(titre, style: BrainetText.titre26.copyWith(color: c.texte)),
            Column(children: [
              for (final (i, (k, p)) in parties.indexed) ...[if (i > 0) const SizedBox(height: 8), CartePartie(k, p, icone: BrainetIcons.poignee)],
            ]),
            Container(
              height: 43,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
              child: Row(children: [
                BrainetIcon(BrainetIcons.coche, taille: 16, couleur: c.texte),
                const SizedBox(width: 8),
                Text('Brouillon enregistré', style: BrainetText.regular13h189.copyWith(color: c.texte)),
              ]),
            ),
          ]
        : <Widget>[
            Text(modification ? 'Modifications non enregistrées' : 'Brouillon sur cet appareil', style: secondaire),
            if (etat != EtatAssemblage.misAJour)
              SizedBox(
              height: 24,
              child: Row(children: [
                const SymboleCombine(),
                const SizedBox(width: 8),
                Text('Combiné · $n parties', style: secondaire),
              ]),
            ),
            Text(titre, style: BrainetText.titre26.copyWith(height: 1.45, color: c.texte)),
            ...switch (etat) {
              EtatAssemblage.unePartie => [const AvisPartie('Ajoutez au moins une autre partie pour créer un Combiné.', icone: BrainetIcons.coche)],
              EtatAssemblage.limite => [const AvisPartie('Limite de parties atteinte. Modifiez ou retirez une partie pour continuer.', icone: BrainetIcons.coche)],
              EtatAssemblage.sauvegarde => [const AvisPartie('Sauvegarde du brouillon en cours…')],
              EtatAssemblage.sauvegardee => [const AvisPartie('Brouillon sauvegardé sur cet appareil.', icone: BrainetIcons.coche)],
              EtatAssemblage.echec => [
                  const AvisPartie('La sauvegarde a échoué. Les parties et leurs textes sont conservés ici.', erreur: true),
                  BoutonCombine('Réessayer', onTap: onReessayer),
                ],
              EtatAssemblage.misAJour => [AvisPartie('Partie ${misAJour ?? 1} mise à jour.', icone: BrainetIcons.coche)],
              EtatAssemblage.modification => [
                  AvisPartie('Vérifiez les $n parties avant de publier la mise à jour du Combiné complet. La version publiée reste inchangée.', icone: BrainetIcons.coche),
                ],
              _ => <Widget>[],
            },
            if (etat == EtatAssemblage.misAJour)
              for (final (k, p) in parties) LignePartie(k, p, onMenu: () => onMenu?.call(k))
            else
              Column(children: [
                for (final (i, (k, p)) in parties.indexed) ...[if (i > 0) const SizedBox(height: 4), LignePartie(k, p, onMenu: () => onMenu?.call(k))],
              ]),
          ];
    final page = SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCombine(
          modification ? 'Modifier le Combiné' : 'Votre Combiné',
          gauche: premiere ? null : (modification ? 'Annuler' : 'Fermer'),
          action: modification ? 'Vérifier' : 'Suivant',
          actionActive: etat != EtatAssemblage.unePartie,
          onFermer: onFermer,
          onAction: onSuivant,
        ),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
            for (final (i, w) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
          ]),
        ),
        PiedCombine([
          BoutonCombine(premiere ? 'Ajouter une partie' : 'Ajouter la partie', principal: true, actif: etat != EtatAssemblage.limite, onTap: onAjouter),
          BoutonCombine(modification ? 'Vérifier toutes les parties' : 'Définir la couverture', actif: etat != EtatAssemblage.unePartie, onTap: modification ? onSuivant : onCouverture),
        ]),
      ]),
    );
    final ouvert = menu == null ? null : parties.where((e) => e.$1 == menu).firstOrNull;
    return Stack(children: [
      Positioned.fill(child: page),
      if (ouvert != null) Positioned(left: 0, right: 0, bottom: 0, child: MenuPartie(numero: ouvert.$1, partie: ouvert.$2)),
      if (etat == EtatAssemblage.quitter) ...voileDialogue(const DialogueCombine(), haut: 515.5, fond: 263),
    ]);
  }
}

/// 81 — Réorganiser les parties (poignées ; [deplacement] : numéro de la carte saisie).
class ReorganiserScreen extends StatelessWidget {
  const ReorganiserScreen({super.key, required this.parties, this.deplacement, this.onTerminer, this.onAnnuler});
  final List<(int, PartieVue)> parties;
  final int? deplacement;
  final VoidCallback? onTerminer, onAnnuler;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final secondaire = BrainetText.regular13h189.copyWith(color: c.texteSecondaire);
    final corps = <Widget>[
      Text('Faites glisser les poignées pour choisir l’ordre des parties.', style: BrainetText.texte15h218.copyWith(color: c.texte)),
      Text('${parties.length} parties ajoutées · Contenus inchangés', style: secondaire),
      Column(children: [
        for (final (i, (k, p)) in parties.indexed) ...[
          if (i > 0) const SizedBox(height: 8),
          CartePartie(k, p, icone: BrainetIcons.poignee, deplacement: k == deplacement),
        ],
      ]),
      Text('Vous pouvez aussi déplacer une partie avec son menu.', style: secondaire),
    ];
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCombine('Réorganiser', gauche: 'Annuler', tailleGauche: 13, action: 'Terminer', onFermer: onAnnuler, onAction: onTerminer),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
            for (final (i, w) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
          ]),
        ),
        PiedCombine([BoutonCombine('Terminer', principal: true, onTap: onTerminer)]),
      ]),
    );
  }
}

enum EtatRetrait { confirmation, enCours, succes, echec, dernierePartie }

/// 82 — Retirer une partie : panneau de confirmation sur fond masqué, toast d'annulation.
class RetirerPartieScreen extends StatelessWidget {
  const RetirerPartieScreen({super.key, required this.parties, required this.retiree, this.etat = EtatRetrait.confirmation, this.onRetirer, this.onAnnuler});
  /// Parties du Combiné (avant retrait, sauf après succès).
  final List<(int, PartieVue)> parties;
  final (int, PartieVue) retiree;
  final EtatRetrait etat;
  final VoidCallback? onRetirer, onAnnuler;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final panneau = etat != EtatRetrait.succes;
    final page = SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCombine('Votre Combiné', action: 'Suivant', actionGrisee: panneau && etat != EtatRetrait.confirmation),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
            Text('Brouillon · ${parties.length} parties ajoutées', style: BrainetText.texte15h218.copyWith(color: c.texteSecondaire)),
            const SizedBox(height: 12),
            for (final (i, (k, p)) in parties.indexed) ...[
              if (i > 0) const SizedBox(height: 8),
              Opacity(opacity: etat == EtatRetrait.enCours && k == retiree.$1 ? 0.4 : 1, child: CartePartie(k, p)),
            ],
          ]),
        ),
      ]),
    );
    Widget bouton(String libelle, {bool principal = false, bool danger = false, bool attente = false, VoidCallback? onTap}) => Semantics(
          button: true,
          label: libelle,
          excludeSemantics: true,
          child: GestureDetector(
            onTap: onTap,
            child: Container(
              height: 48,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: danger ? BrainetEtat.danger : (principal ? c.actionFond : c.fond),
                border: Border.all(color: danger ? BrainetEtat.danger : (principal ? c.actionFond : c.bordure)),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(libelle,
                  style: BrainetText.semi15.copyWith(color: danger ? BrainetColors.mediaNoir : (principal ? c.actionTexte : (attente ? c.texteSecondaire : c.texte)))),
            ),
          ),
        );
    Widget bandeau(BrainetIconData icone, String texte, Color fond, Color bord, Color couleur) => Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: fond, border: Border.all(color: bord), borderRadius: BorderRadius.circular(8)),
          child: Row(children: [
            BrainetIcon(icone, taille: 16, couleur: couleur),
            const SizedBox(width: 8),
            Expanded(child: Text(texte, style: BrainetText.regular13.copyWith(color: couleur))),
          ]),
        );
    final secondaire = BrainetText.regular13h189.copyWith(color: c.texteSecondaire);
    final contenu = <Widget>[
      Align(alignment: Alignment.centerLeft, child: Container(width: 36, height: 4, decoration: BoxDecoration(color: c.texteSecondaire, borderRadius: BorderRadius.circular(2)))),
      Text(switch (etat) { EtatRetrait.enCours => 'Retrait en cours…', EtatRetrait.echec => 'Retrait impossible', _ => 'Retirer cette partie ?' },
          style: BrainetText.titre20.copyWith(color: c.texte)),
      Opacity(opacity: etat == EtatRetrait.enCours ? 0.5 : 1, child: CartePartie(retiree.$1, retiree.$2, menu: false)),
      if (etat == EtatRetrait.confirmation || etat == EtatRetrait.dernierePartie) ...[
        Text('Elle sera retirée de ce Combiné.', style: BrainetText.texte15h218.copyWith(color: c.texte)),
        Text('Cette action ne supprime pas le média original de votre appareil.', style: secondaire),
      ],
      if (etat == EtatRetrait.echec)
        bandeau(BrainetIcons.alerte, 'Une erreur est survenue. Veuillez réessayer.', BrainetEtat.dangerFond, BrainetEtat.danger, BrainetEtat.danger),
      if (etat == EtatRetrait.dernierePartie)
        bandeau(BrainetIcons.triangleAlerte, 'Un Combiné doit contenir au moins deux parties avant sa publication.', BrainetEtat.avertissementFond, BrainetEtat.avertissementBord,
            BrainetEtat.avertissement),
      ...switch (etat) {
        EtatRetrait.enCours => [bouton('Chargement…', principal: true), bouton('Chargement…', attente: true)],
        EtatRetrait.echec => [bouton('Réessayer', principal: true, onTap: onRetirer), bouton('Annuler', onTap: onAnnuler)],
        EtatRetrait.dernierePartie => [bouton('Retirer quand même', danger: true, onTap: onRetirer), bouton('Annuler', onTap: onAnnuler)],
        _ => [bouton('Retirer', danger: true, onTap: onRetirer), bouton('Annuler', onTap: onAnnuler)],
      },
    ];
    return Stack(children: [
      Positioned.fill(child: page),
      if (panneau) ...[
        Positioned(left: 0, right: 0, top: 100, bottom: 34, child: ColoredBox(color: c.fond)),
        Positioned(
          left: 0,
          right: 0,
          bottom: 34,
          child: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: c.surface,
              border: Border.all(color: c.bordure),
              borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
            ),
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              for (final (i, w) in contenu.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
            ]),
          ),
        ),
      ] else
        Positioned(
          left: 16,
          right: 16,
          top: 744,
          child: Container(
            height: 48,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            decoration: BoxDecoration(
              color: c.surface,
              border: Border.all(color: c.bordure),
              borderRadius: BorderRadius.circular(12),
              boxShadow: [BoxShadow(color: BrainetColors.mediaNoir.withValues(alpha: 0.25), blurRadius: 12, offset: const Offset(0, 4))],
            ),
            child: Row(children: [
              Expanded(child: Text('Partie retirée', style: BrainetText.regular13.copyWith(color: c.texte))),
              GestureDetector(onTap: onAnnuler, child: Text('Annuler', style: BrainetText.semi13.copyWith(color: c.texte))),
            ]),
          ),
        ),
    ]);
  }
}
