// 07B — section 84 : aperçu final du Combiné avant publication.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'combine.dart';
import 'partie_post.dart';

enum EtatApercu { pret, titreManquant, invitation, preparation, erreurPartie }

/// 84 — Aperçu final : couverture, titre, présentation, auteur, sommaire.
class ApercuFinalScreen extends StatelessWidget {
  const ApercuFinalScreen({
    super.key,
    required this.couverture,
    this.avatar,
    required this.parties,
    this.premiere = false,
    this.titre = 'Porto, au fil des ruelles',
    this.presentation = 'Un carnet de promenade, entre photos et notes. Suivre la lumière, s’arrêter, puis repartir.',
    this.nom = 'Claire Martin',
    this.pseudo = 'claire.photo',
    this.etat = EtatApercu.pret,
    this.onPublier,
  });
  final ImageProvider? couverture, avatar;
  final String presentation, nom, pseudo;
  final List<(int, PartieVue)> parties;
  /// Vue 01 : couverture pleine largeur, première partie et « Voir les 6 parties ».
  final bool premiere;
  final String titre;
  final EtatApercu etat;
  final VoidCallback? onPublier;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final secondaire = BrainetText.regular13h189.copyWith(color: c.texteSecondaire);
    final n = parties.length;
    final publiable = etat == EtatApercu.pret || etat == EtatApercu.invitation;
    final auteur = AuteurCombine(avatar: avatar, nom: nom, pseudo: pseudo, options: premiere);
    final presentation = Text(this.presentation, style: BrainetText.texte15h218.copyWith(color: c.texte));
    final List<Widget> corps;
    if (premiere) {
      corps = [
        Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          ApercuPartie(couverture, hauteur: 148),
          const SizedBox(height: 12),
          SizedBox(
            height: 20,
            child: Row(children: [
              const SymboleCombine(taille: 20),
              const SizedBox(width: 8),
              Text('Combiné · $n parties · Posts et Mémos', style: BrainetText.medium13.copyWith(color: c.texteSecondaire)),
            ]),
          ),
          const SizedBox(height: 12),
          Text(titre, style: BrainetText.titre26.copyWith(color: c.texte)),
        ]),
        presentation,
        auteur,
        Text('Avec Inès Moreau · Collaboration confirmée', style: secondaire),
        SizedBox(height: 22, child: Text('Sommaire', style: BrainetText.semi15.copyWith(height: 1.45, color: c.texte))),
        CartePartie(parties.first.$1, parties.first.$2),
        OptionPartie('Voir les $n parties'),
      ];
    } else {
      corps = [
        if (etat != EtatApercu.pret) switch (etat) {
          EtatApercu.titreManquant => const AvisPartie('Le titre du Combiné est manquant. Ajoutez-le avant de publier.', erreur: true),
          EtatApercu.invitation => const AvisPartie('Inès · @ines.cree — Invitation en attente', icone: BrainetIcons.coche),
          EtatApercu.preparation => const AvisPartie('La vidéo de la partie 3 est en préparation. Le Combiné reste en brouillon.', icone: BrainetIcons.coche),
          _ => const AvisPartie('La vidéo de la partie 4 doit être préparée de nouveau.', erreur: true),
        },
        Text('Public · Commentaires autorisés · Partage autorisé', style: secondaire),
        if (etat != EtatApercu.pret)
          Text(etat == EtatApercu.invitation ? 'Porto, Portugal · 0 collaborateur confirmé · 1 invitation' : 'Porto, Portugal · Inès · Collaboration confirmée', style: secondaire),
        SizedBox(height: 24, child: Row(children: [const SymboleCombine(), const SizedBox(width: 8), Text('Combiné · $n parties', style: secondaire)])),
        Container(
          color: c.fond,
          padding: const EdgeInsets.all(16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            ApercuPartie(couverture, hauteur: 148),
            const SizedBox(height: 12),
            Text(etat == EtatApercu.titreManquant ? 'Titre à compléter' : titre, style: BrainetText.titre26.copyWith(color: c.texte)),
          ]),
        ),
        presentation,
        auteur,
        const OptionPartie('Modifier la couverture et la Présentation', icone: BrainetIcons.crayonSimple),
        SizedBox(height: 22, child: Text('Sommaire · $n parties', style: BrainetText.semi15.copyWith(height: 1.45, color: c.texte))),
        Column(children: [
          for (final (i, (k, p)) in parties.indexed) ...[
            if (i > 0) const SizedBox(height: 4),
            Container(color: c.fond, padding: const EdgeInsets.all(16), child: CartePartie(k, p)),
          ],
        ]),
      ];
    }
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCombine('Aperçu', retour: true, decalage: 27, action: 'Publier', actionActive: publiable, onAction: onPublier),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
            for (final (i, w) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
          ]),
        ),
        PiedCombine([
          BoutonCombine('Publier le Combiné', principal: true, actif: publiable, onTap: onPublier),
          ...switch (etat) {
            EtatApercu.titreManquant => [const BoutonCombine('Compléter le titre')],
            EtatApercu.preparation => [const BoutonCombine('Modifier les parties')],
            EtatApercu.erreurPartie => [const BoutonCombine('Préparer de nouveau la partie 4')],
            _ => <Widget>[],
          },
        ]),
      ]),
    );
  }
}

enum EtapePublication { preparation, televersement, succes, echec, echecPartiel }

/// 85 — Publication du Combiné : étapes, progression, partie concernée.
class PublicationCombineScreen extends StatelessWidget {
  const PublicationCombineScreen({super.key, required this.etape, required this.partie, this.progression = 0.5, this.actions = const []});
  /// Rappels des boutons du pied, dans l'ordre.
  final List<VoidCallback?> actions;
  final EtapePublication etape;
  final (int, PartieVue) partie;
  final double progression;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final texte = BrainetText.texte15h218.copyWith(color: c.texte);
    final titre = BrainetText.titre26.copyWith(color: c.texte);
    final echec = etape == EtapePublication.echec || etape == EtapePublication.echecPartiel;
    Widget etapeVue(int n, String libelle, bool faite) => Container(
          height: 44,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
          foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
          child: Row(children: [
            Container(
              width: 28,
              height: 28,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: faite ? c.texte : c.surface,
                shape: BoxShape.circle,
                border: faite ? null : Border.all(color: c.bordure),
              ),
              child: Text(faite ? '✓' : '$n', style: BrainetText.semi13.copyWith(color: faite ? c.fond : (echec ? c.erreur : c.texte))),
            ),
            const SizedBox(width: 12),
            Text(libelle, style: BrainetText.semi13.copyWith(color: c.texte)),
          ]),
        );
    final etapes = Column(children: [
      for (final (i, l) in ['Vérification des parties', 'Préparation des médias', 'Création de la couverture', 'Assemblage', 'Publication'].indexed) ...[
        if (i > 0) const SizedBox(height: 4),
        etapeVue(i + 1, l, i < 4),
      ],
    ]);
    Widget etat(String t) => Align(
          alignment: Alignment.centerLeft,
          child: Container(
            height: 35,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              BrainetIcon(BrainetIcons.coche, taille: 16, couleur: c.texte),
              const SizedBox(width: 8),
              Text(t, style: BrainetText.regular13h189.copyWith(color: c.texte)),
            ]),
          ),
        );
    Widget bloc(String libelle) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          SizedBox(height: 16, child: Text(libelle, style: BrainetText.semi13.copyWith(color: c.texte))),
          const SizedBox(height: 4),
          CartePartie(partie.$1, partie.$2),
        ]);
    final (entete, corps, libelles) = switch (etape) {
      EtapePublication.preparation || EtapePublication.televersement => (
          etape == EtapePublication.preparation ? 'Préparation' : 'Téléversement',
          <Widget>[
            Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Text(etape == EtapePublication.preparation ? 'Préparation de votre Combiné' : 'Votre Combiné est en cours d’envoi', style: titre),
              const SizedBox(height: 4),
              Text(etape == EtapePublication.preparation ? 'Vérifiez les étapes avant de publier.' : 'Les médias sont traités en arrière-plan.', style: texte),
              const SizedBox(height: 4),
              SizedBox(
                height: 16,
                child: Row(children: [
                  Expanded(child: Text('Progression générale', style: BrainetText.semi13.copyWith(color: c.texte))),
                  Text('${(progression * 100).round()}%', style: BrainetText.regular13.copyWith(color: c.texteSecondaire)),
                ]),
              ),
              const SizedBox(height: 8),
              Container(
                height: 8,
                alignment: Alignment.centerLeft,
                decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(999)),
                child: FractionallySizedBox(
                  widthFactor: progression,
                  child: Container(decoration: BoxDecoration(color: c.texte, borderRadius: BorderRadius.circular(999))),
                ),
              ),
            ]),
            etapes,
            bloc(etape == EtapePublication.preparation ? 'Partie actuelle' : 'Média en cours'),
            etat(etape == EtapePublication.preparation ? '3 parties prêtes · 3 restantes à vérifier' : '4 parties prêtes · 2 restantes à traiter'),
          ],
          etape == EtapePublication.preparation ? ['Continuer', 'Annuler', 'Enregistrer comme brouillon'] : ['Annuler', 'Réduire', 'Enregistrer comme brouillon'],
        ),
      EtapePublication.succes => (
          'Publié',
          <Widget>[
            Align(alignment: Alignment.centerLeft, child: BrainetIcon(BrainetIcons.cercleCoche, taille: 48, couleur: c.texte)),
            Text('Votre Combiné est publié', style: titre),
            Text('Toutes ses parties sont maintenant réunies dans une seule publication.', style: texte),
            CartePartie(partie.$1, partie.$2),
            etat('Publication unique · 6 parties'),
          ],
          ['Voir le Combiné', 'Retour à l’accueil', 'Partager'],
        ),
      _ => (
          etape == EtapePublication.echec ? 'Échec' : 'Échec partiel',
          <Widget>[
            Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Center(child: BrainetIcon(BrainetIcons.cercleQuestion, taille: 48, couleur: c.erreur)),
              const SizedBox(height: 8),
              Text(etape == EtapePublication.echec ? 'Le Combiné n’a pas pu être publié' : 'Votre Combiné n’a pas été rendu public', style: titre),
              const SizedBox(height: 8),
              Text(etape == EtapePublication.echec ? 'Une erreur s’est produite pendant la publication.' : 'Vous pouvez reprendre l’envoi. Le brouillon est conservé.', style: texte),
            ]),
            etapes,
            bloc(etape == EtapePublication.echec ? 'Partie concernée' : 'Brouillon'),
            etat(etape == EtapePublication.echec ? 'Échec à l’étape 5 · Partie 5 concernée' : 'Aucun Combiné partiellement public · Brouillon conservé'),
          ],
          etape == EtapePublication.echec
              ? ['Réessayer', 'Modifier la partie concernée', 'Enregistrer comme brouillon']
              : ['Reprise envoi', 'Annulation', 'Brouillon enregistré'],
        ),
    };
    final retour = etape == EtapePublication.preparation || etape == EtapePublication.televersement;
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCombine(entete, retour: retour),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 8, 16, 8), children: [
            for (final (i, w) in corps.indexed) ...[if (i > 0) const SizedBox(height: 4), w],
          ]),
        ),
        PiedCombine([for (final (i, a) in libelles.indexed) BoutonCombine(a, principal: i == 0, onTap: i < this.actions.length ? this.actions[i] : null)]),
      ]),
    );
  }
}

/// Auteur du Combiné : avatar 40, nom 14 Medium, « @pseudo · date », options.
class AuteurCombine extends StatelessWidget {
  const AuteurCombine({super.key, this.avatar, this.nom = 'Claire Martin', this.pseudo = 'claire.photo', this.date = '3 octobre', this.options = false});
  final ImageProvider? avatar;
  final String nom, pseudo, date;
  final bool options;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return SizedBox(
      height: 64,
      child: Row(children: [
        Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle, image: avatar == null ? null : DecorationImage(image: avatar!, fit: BoxFit.cover)),
          foregroundDecoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: c.bordure)),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
            SizedBox(height: 20, child: Text(nom, style: BrainetText.nom14.copyWith(color: c.texte))),
            const SizedBox(height: 4),
            SizedBox(
              height: 18,
              child: Row(children: [
                for (final (i, t) in ['@$pseudo', '·', date].indexed) ...[
                  if (i > 0) const SizedBox(width: 6),
                  Text(t, style: BrainetText.meta12.copyWith(color: c.texteSecondaire)),
                ],
              ]),
            ),
          ]),
        ),
        if (options) SizedBox.square(dimension: 44, child: Center(child: BrainetIcon(BrainetIcons.options, taille: 23, couleur: c.texteSecondaire))),
      ]),
    );
  }
}
