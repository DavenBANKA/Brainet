// 08B — section 115 : résultat du paiement du badge.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'badge.dart';
import 'parametres_screen.dart';

enum VueResultat { principale, principaleSuite, succes, succesSuite, attente, refuse, authentification, moyenExpire, connexion, annule }

/// 115 — Résultat du paiement.
class ResultatPaiementScreen extends StatelessWidget {
  const ResultatPaiementScreen({super.key, this.vue = VueResultat.principale});
  final VueResultat vue;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    PageParametre page(List<Widget> corps) => PageParametre(titre: 'Résultat du paiement', corps: corps);
    Widget t(String s, {bool principal = false}) => texteParametre(context, s, secondaire: !principal);
    const reference = LigneParametre('Référence', precision: '[RÉFÉRENCE_PAIEMENT]', recherche: true);
    List<Widget> echec(String raison) => [
          titreParametre(context, 'Le paiement n’a pas abouti'),
          texteParametre(context, raison, erreur: true),
          reference,
          t('La remise reste réservée et n’est pas utilisée.'),
          const BoutonParametre('Réessayer'),
          const BoutonParametre('Changer de moyen de paiement'),
          const BoutonParametre('Retour aux offres'),
        ];
    switch (vue) {
      case VueResultat.principale:
        return PageParametre(titre: 'Résultat du paiement', hautCorps: 8, page: '1 / 2', hauteurCorps: 601, pied: piedBadge(context, 'Gérer mon abonnement'), corps: [
          SizedBox(
            height: 124,
            child: Padding(
              padding: const EdgeInsets.only(top: 16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                BrainetIcon(BrainetIcons.badgeCoche, taille: 24, couleur: c.texte),
                const SizedBox(height: 12),
                Text('Votre badge Brainet est actif', style: BrainetText.titre22.copyWith(height: 26.4 / 22, color: c.texte)),
                const SizedBox(height: 12),
                Text('Le paiement a été confirmé.', style: BrainetText.regular13.copyWith(height: 18 / 13, color: c.texteSecondaire)),
              ]),
            ),
          ),
          const BlocCompte(nom: 'Camille Martin', pseudo: 'camille.martin'),
          const LigneParametre('Offre', precision: '[OFFRE_OFFICIELLE]'),
          const LigneOfficielle(['Montant payé', '[MONTANT_OFFICIEL]  [DEVISE]']),
          const LigneParametre('Remise utilisée', precision: '10 % · [ID_REMISE]'),
          const LigneParametre('Date de paiement', precision: '[DATE_PAIEMENT]'),
          const LigneParametre('Prochain renouvellement', precision: '[DATE_OFFICIELLE]'),
          const LigneParametre('Référence du paiement', precision: '[RÉFÉRENCE_PAIEMENT]'),
        ]);
      case VueResultat.principaleSuite:
        return PageParametre(titre: 'Résultat du paiement', hautCorps: 8, page: '2 / 2', hauteurCorps: 152, pied: piedBadge(context, 'Gérer mon abonnement'), corps: const [
          LigneParametre('Télécharger le justificatif', icone: BrainetIcons.telecharger),
          LigneParametre('Voir mon profil'),
          LigneParametre('Gérer mon abonnement'),
        ]);
      case VueResultat.succes:
        return page([
          titreParametre(context, 'Votre badge Brainet est actif'),
          const LigneParametre('Camille Martin · @camille.martin', precision: 'Badge Brainet', recherche: true),
          const LigneParametre('Offre mensuelle', recherche: true),
          t('Devise'),
          t('[DEVISE]', principal: true),
          t('Taxes applicables'),
          t('[TAXES_APPLICABLES]', principal: true),
          t('Total'),
          t('[MONTANT_OFFICIEL]', principal: true),
          t('Remise de 10 % utilisée après confirmation du paiement.'),
          const LigneParametre('Date', precision: '[DATE_PAIEMENT]', recherche: true),
          const LigneParametre('Prochaine échéance', precision: '[DATE_OFFICIELLE]', recherche: true),
          reference,
          const BoutonParametre('Voir le justificatif'),
          const BoutonParametre('Voir mon profil'),
        ]);
      case VueResultat.succesSuite:
        return page([const BoutonParametre('Gérer l’abonnement')]);
      case VueResultat.attente:
        return page([
          Container(
            height: 152,
            padding: const EdgeInsets.fromLTRB(16, 32, 0, 16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              BrainetIcon(BrainetIcons.horloge, taille: 24, couleur: c.texte),
              const SizedBox(height: 12),
              t('Paiement en cours de confirmation', principal: true),
              const SizedBox(height: 12),
              t('Cette opération peut prendre quelques instants.', principal: true),
            ]),
          ),
          reference,
          t('Remise réservée · pas encore utilisée'),
          const BoutonParametre('Actualiser'),
          const BoutonParametre('Retour aux paramètres'),
        ]);
      case VueResultat.refuse:
        return page(echec('Le paiement a été refusé.'));
      case VueResultat.authentification:
        return page(echec('L’authentification bancaire n’a pas été terminée.'));
      case VueResultat.moyenExpire:
        return page(echec('Votre moyen de paiement a expiré.'));
      case VueResultat.connexion:
        return page(echec('La confirmation du paiement n’a pas pu être obtenue.'));
      case VueResultat.annule:
        return page([
          titreParametre(context, 'Paiement annulé'),
          t('La remise n’a pas été utilisée.'),
          const BoutonParametre('Reprendre'),
          const BoutonParametre('Retour aux offres'),
        ]);
    }
  }
}
