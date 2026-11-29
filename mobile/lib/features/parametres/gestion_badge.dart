// 08B — section 116 : gestion du badge (abonnement, justificatifs, états).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'badge.dart';
import 'parametres_screen.dart';

enum VueGestionBadge {
  principale,
  principaleSuite,
  actif,
  renouvellement,
  attente,
  annulationProgrammee,
  renouvellementAnnule,
  retard,
  expire,
  aucunJustificatif,
  historique,
  chargement,
  erreur,
  confirmationAnnulation,
}

/// 116 — Gestion du badge.
class GestionBadgeScreen extends StatelessWidget {
  const GestionBadgeScreen({super.key, this.vue = VueGestionBadge.principale});
  final VueGestionBadge vue;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget t(String s, {bool principal = false}) => texteParametre(context, s, secondaire: !principal);
    PageParametre page(List<Widget> corps, {Widget? dialogue}) => PageParametre(titre: 'Gestion du badge', corps: corps, dialogue: dialogue, hautDialogue: 302);
    final abonnement = <Widget>[
      const LigneParametre('Offre mensuelle · Badge Brainet', recherche: true),
      t('Offre mensuelle · par mois'),
      t('[PRIX_MENSUEL_OFFICIEL]', principal: true),
      t('Devise'),
      t('[DEVISE]', principal: true),
      t('Taxes applicables'),
      t('[TAXES_APPLICABLES]', principal: true),
      const LigneParametre('Début', precision: '[DATE_DÉBUT]', recherche: true),
      const LigneParametre('Prochaine échéance', precision: '[DATE_OFFICIELLE]', recherche: true),
      const LigneParametre('Moyen de paiement', precision: '[PRESTATAIRE] · •••• [4_DERNIERS_CHIFFRES]', recherche: true),
    ];
    List<Widget> detail(String statut, {String action = 'Gérer le moyen de paiement'}) => [
          titreParametre(context, 'Votre abonnement'),
          ...abonnement,
          t(statut),
          BoutonParametre(action),
          const LigneParametre('Actions disponibles', precision: '[MODIFIER_ANNULER_RÉACTIVER_CHANGER_OFFRE_SELON_AUTORISATIONS]', lignesPrecision: 2, recherche: true),
        ];
    switch (vue) {
      case VueGestionBadge.principale:
        return PageParametre(titre: 'Gestion du badge', hautCorps: 8, page: '1 / 2', corps: [
          const BlocCompte(nom: 'Camille Martin', pseudo: 'camille.martin'),
          SizedBox(
            height: 124,
            child: Padding(
              padding: const EdgeInsets.only(top: 16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                BrainetIcon(BrainetIcons.badgeCoche, taille: 24, couleur: c.texte),
                const SizedBox(height: 12),
                Text('Actif', style: BrainetText.titre22.copyWith(height: 26.4 / 22, color: c.texte)),
                const SizedBox(height: 12),
                Text('Actif jusqu’au [DATE_DE_FIN]', style: BrainetText.regular13.copyWith(height: 18 / 13, color: c.texteSecondaire)),
              ]),
            ),
          ),
          const LigneParametre('Offre', precision: '[OFFRE_OFFICIELLE]'),
          const LigneOfficielle(['Prix et périodicité', '[PRIX_MENSUEL_OFFICIEL]  [DEVISE]  · par mois']),
          const LigneParametre('Début', precision: '[DATE_DÉBUT]'),
          const LigneParametre('Prochain renouvellement', precision: '[DATE_OFFICIELLE]'),
          const LigneParametre('Moyen de paiement', precision: '[MOYEN_MASQUÉ]'),
          const LigneParametre('Modifier le moyen de paiement'),
          const LigneParametre('Changer d’offre', precision: 'Disponibilité selon configuration'),
        ]);
      case VueGestionBadge.principaleSuite:
        return PageParametre(titre: 'Gestion du badge', hautCorps: 8, page: '2 / 2', corps: const [
          LigneParametre('Annuler le renouvellement', icone: BrainetIcons.cercleCroix, danger: true),
          SectionParametres('Justificatifs'),
          LigneOfficielle(['Paiement confirmé', '[DATE_PAIEMENT] · [MONTANT_OFFICIEL]\n[DEVISE]', 'Remise : 10 % · [RÉFÉRENCE_PAIEMENT]'], icone: BrainetIcons.recu),
          LigneParametre('Télécharger le justificatif', icone: BrainetIcons.telecharger),
          LigneOfficielle(['Paiement confirmé', '[DATE_PAIEMENT] · [MONTANT_OFFICIEL]\n[DEVISE]', 'Sans remise · [RÉFÉRENCE_PAIEMENT]'], icone: BrainetIcons.recu),
          LigneParametre('Télécharger le justificatif', icone: BrainetIcons.telecharger),
        ]);
      case VueGestionBadge.actif:
        return page(detail('Votre badge est actif.'));
      case VueGestionBadge.renouvellement:
        return page(detail('Renouvellement en cours de confirmation.'));
      case VueGestionBadge.attente:
        return page(detail('L’activation est en attente de confirmation.'));
      case VueGestionBadge.annulationProgrammee:
        return page(detail('Le badge reste actif jusqu’au [DATE_DE_FIN].'));
      case VueGestionBadge.renouvellementAnnule:
        return page(detail('Le renouvellement a été annulé. Le badge reste actif jusqu’au [DATE_DE_FIN].'));
      case VueGestionBadge.retard:
        return page(detail('Le renouvellement n’a pas pu être payé. Consultez le statut officiel du badge.'));
      case VueGestionBadge.expire:
        return page(detail('Votre badge a expiré.', action: 'Voir les offres'));
      case VueGestionBadge.aucunJustificatif:
        return page([titreParametre(context, 'Historique des paiements'), t('Aucun justificatif disponible.')]);
      case VueGestionBadge.historique:
        return page([
          const LigneParametre('Paiement confirmé', icone: BrainetIcons.recu, precision: '[DATE_PAIEMENT]\nRemise : 10 % · [RÉFÉRENCE_PAIEMENT]', recherche: true),
          Container(
            height: 52,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: c.actionFond, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
            child: Text('Télécharger le justificatif', style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.actionTexte)),
          ),
          t('Montant payé', principal: true),
          t('[MONTANT_OFFICIEL]', principal: true),
        ]);
      case VueGestionBadge.chargement:
        return page([titreParametre(context, 'Votre abonnement'), ...squeletteParametres(context, 11, court: 240, rayon: 0)]);
      case VueGestionBadge.erreur:
        return page([titreParametre(context, 'Votre abonnement n’a pas pu être chargé'), const BoutonParametre('Réessayer')]);
      case VueGestionBadge.confirmationAnnulation:
        return page(
          abonnement,
          dialogue: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              titreParametre(context, 'Annuler le renouvellement du badge ?'),
              const SizedBox(height: 8),
              t('Votre badge restera actif jusqu’au [DATE_DE_FIN], puis il sera retiré de votre profil.'),
              const SizedBox(height: 8),
              const BoutonParametre('Conserver mon abonnement'),
              const SizedBox(height: 8),
              const BoutonParametre('Confirmer l’annulation'),
            ]),
          ),
        );
    }
  }
}
