// 08B — section 114 : récapitulatif et paiement du badge.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'badge.dart';
import 'parametres_screen.dart';

enum VuePaiement {
  principale,
  principaleSuite,
  avecRemise,
  avecRemiseSuite,
  sansRemise,
  sansRemiseSuite,
  moyenAbsent,
  verification,
  authentification,
  enCours,
  annule,
  sessionExpiree,
  remiseExpiree,
  montantActualise,
}

const _conditions = 'En confirmant, vous acceptez les conditions du badge et le renouvellement indiqué.';
const _payer = 'Payer [MONTANT_OFFICIEL]';

/// Barre de paiement (60) : bouton 52 dont le libellé 14 est centré sur 44.
Widget piedPaiement(BuildContext context) {
  final c = BrainetColors.of(context);
  return Container(
    height: 60,
    padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
    color: c.fond,
    child: Container(
      height: 52,
      alignment: Alignment.topCenter,
      decoration: BoxDecoration(color: c.actionFond, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
      child: SizedBox(height: 44, child: Center(child: Text(_payer, style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.actionTexte)))),
    ),
  );
}

/// 114 — Récapitulatif et paiement.
class PaiementScreen extends StatelessWidget {
  const PaiementScreen({super.key, this.vue = VuePaiement.principale});
  final VuePaiement vue;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    PageParametre page(List<Widget> corps) => PageParametre(titre: 'Récapitulatif et paiement', corps: corps);
    Widget t(String s, {bool principal = false}) => texteParametre(context, s, secondaire: !principal);
    List<Widget> valeur(String l, String v) => [t(l), t(v, principal: true)];
    const moyen = LigneParametre('Moyen de paiement', precision: '[PRESTATAIRE] · •••• [4_DERNIERS_CHIFFRES]', recherche: true);
    const suite = LigneParametre('Conditions du badge · Conditions d’utilisation', precision: 'Politique de remboursement : si disponible', recherche: true);
    List<Widget> recap(String remise) => [
          titreParametre(context, 'Récapitulatif du paiement'),
          const LigneParametre('Offre mensuelle', precision: 'Badge Brainet', recherche: true),
          ...valeur('Offre mensuelle · par mois', '[PRIX_MENSUEL_OFFICIEL]'),
          ...valeur('Devise', '[DEVISE]'),
          ...valeur('Taxes applicables', '[TAXES_APPLICABLES]'),
          t(remise),
          ...valeur('Sous-total', '[MONTANT_OFFICIEL]'),
          ...valeur('Total à payer', '[MONTANT_OFFICIEL]'),
          const LigneParametre('Prochaine échéance', precision: '[DATE_OFFICIELLE]', recherche: true),
          moyen,
          t(_conditions),
        ];
    switch (vue) {
      case VuePaiement.principale:
        return PageParametre(titre: 'Récapitulatif et paiement', hautCorps: 8, page: '1 / 2', hauteurCorps: 644, pied: piedPaiement(context), corps: const [
          SectionParametres('Votre offre'),
          LigneParametre('Badge Brainet · Mensuelle', precision: 'Par mois'),
          LigneOfficielle(['Prix officiel', '[PRIX_MENSUEL_OFFICIEL]  [DEVISE]']),
          LigneParametre('Remise de parrainage', precision: '−10 % · [ID_REMISE] · Réservée'),
          SectionParametres('Total du paiement'),
          LigneOfficielle(['Sous-total', '[MONTANT_OFFICIEL]']),
          LigneOfficielle(['Taxes applicables', '[TAXES_APPLICABLES]']),
          LigneOfficielle(['Total maintenant', '[MONTANT_OFFICIEL]  [DEVISE]']),
          LigneParametre('Prochain renouvellement', precision: '[DATE_OFFICIELLE]'),
          LigneParametre('Renouvellement', precision: '[RENOUVELLEMENT_OFFICIEL]'),
          SectionParametres('Méthode de paiement'),
        ]);
      case VuePaiement.principaleSuite:
        return PageParametre(titre: 'Récapitulatif et paiement', hautCorps: 8, page: '2 / 2', hauteurCorps: 269, pied: piedPaiement(context), corps: [
          const LigneParametre('Prestataire sécurisé', icone: BrainetIcons.bouclierCoche, precision: '[MOYEN_MASQUÉ]'),
          const LigneParametre('Ajouter / modifier le moyen'),
          SizedBox(
            height: 48,
            child: Padding(padding: const EdgeInsets.only(top: 4), child: Text(_conditions, style: BrainetText.regular13.copyWith(height: 20 / 13, color: c.texteSecondaire))),
          ),
          const LigneParametre('Conditions du badge'),
          const LigneParametre('Conditions d’utilisation'),
        ]);
      case VuePaiement.avecRemise:
        return page(recap('Remise de parrainage : 10 % · Réservée'));
      case VuePaiement.sansRemise:
        return page(recap('Aucune remise appliquée'));
      case VuePaiement.avecRemiseSuite || VuePaiement.sansRemiseSuite:
        return page([suite, const BoutonParametre(_payer)]);
      case VuePaiement.moyenAbsent:
        return page([
          titreParametre(context, 'Ajouter un moyen de paiement'),
          ...valeur('Offre mensuelle · par mois', '[PRIX_MENSUEL_OFFICIEL]'),
          ...valeur('Devise', '[DEVISE]'),
          ...valeur('Taxes applicables', '[TAXES_APPLICABLES]'),
          ...valeur('Total', '[MONTANT_OFFICIEL]'),
          const LigneParametre('Composant sécurisé du prestataire', precision: '[COMPOSANT_PRESTATAIRE_PAIEMENT]', recherche: true),
          t(_conditions),
          const BoutonParametre(_payer, actif: false),
        ]);
      case VuePaiement.verification:
        return page([
          titreParametre(context, 'Vérification de votre paiement'),
          moyen,
          ...squeletteParametres(context, 4, court: 240, rayon: 0),
          const BoutonParametre('Vérification…', actif: false),
        ]);
      case VuePaiement.authentification:
        return page([
          titreParametre(context, 'Authentifiez votre paiement'),
          const LigneParametre('Authentification externe', precision: '[COMPOSANT_SÉCURISÉ_DU_PRESTATAIRE]', recherche: true),
          t('Terminez l’authentification auprès de votre établissement bancaire.'),
          const BoutonParametre('Revenir au paiement'),
        ]);
      case VuePaiement.enCours:
        return page([
          titreParametre(context, 'Paiement en cours'),
          ...valeur('Devise', '[DEVISE]'),
          ...valeur('Taxes applicables', '[TAXES_APPLICABLES]'),
          ...valeur('Total', '[MONTANT_OFFICIEL]'),
          t('Ne relancez pas le paiement pendant son traitement.'),
          const BoutonParametre('Traitement…', actif: false),
        ]);
      case VuePaiement.annule:
        return page([
          titreParametre(context, 'Paiement annulé'),
          t('La remise réservée n’a pas été utilisée.'),
          const BoutonParametre('Reprendre le paiement'),
          const BoutonParametre('Retour aux offres'),
        ]);
      case VuePaiement.sessionExpiree:
        return page([titreParametre(context, 'Votre session a expiré'), t('Reconnectez-vous avant de confirmer un paiement.'), const BoutonParametre('Se reconnecter')]);
      case VuePaiement.remiseExpiree:
        return page([
          titreParametre(context, 'La remise a expiré'),
          ...valeur('Nouveau total sans remise', '[MONTANT_OFFICIEL]'),
          t(_conditions),
          const BoutonParametre('Confirmer le nouveau montant'),
          const BoutonParametre('Retour aux offres'),
        ]);
      case VuePaiement.montantActualise:
        return page([
          titreParametre(context, 'Le montant a été mis à jour'),
          ...valeur('Nouveau montant officiel', '[MONTANT_OFFICIEL]'),
          t(_conditions),
          t('Une nouvelle confirmation est nécessaire avant le paiement.'),
          const BoutonParametre(_payer),
        ]);
    }
  }
}
