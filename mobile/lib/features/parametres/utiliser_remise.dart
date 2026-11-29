// 08B — section 113 : utiliser une remise au paiement du badge.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'badge.dart';
import 'parametres_screen.dart';

enum VueUtiliserRemise { principale, aucune, detail, selectionnee, expirationProche, reservee, expiree, erreurReservation, sansRemise }

const _cumul = 'Une seule remise peut être utilisée. Les remises ne sont pas cumulables.';

/// 113 — Utiliser une remise.
class UtiliserRemiseScreen extends StatelessWidget {
  const UtiliserRemiseScreen({super.key, this.vue = VueUtiliserRemise.principale});
  final VueUtiliserRemise vue;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    PageParametre page(List<Widget> corps) => PageParametre(titre: 'Utiliser une remise', corps: corps);
    final cumul = texteParametre(context, _cumul);
    const remise = LigneParametre('Remise de 10 %', precision: 'Filleul validé\n[ID_REMISE] · Expire : [DATE_EXPIRATION]', recherche: true);
    List<Widget> choix(bool? remiseChoisie) => [
          ChoixParametre('Remise de 10 %', choisi: remiseChoisie == true, compact: true),
          remise,
          const ChoixParametre('Sans remise', compact: true),
          cumul,
        ];
    switch (vue) {
      case VueUtiliserRemise.principale:
        return PageParametre(titre: 'Utiliser une remise', hautCorps: 8, hauteurCorps: 251, pied: piedBadge(context, 'Continuer'), corps: const [
          InfoParametre(_cumul),
          SectionParametres('Remises disponibles'),
          LigneParametre('10 % sur le badge Brainet', precision: 'Filleul validé · Expire le [DATE_EXPIRATION] · [ID_REMISE]', lignesPrecision: 2, fin: BrainetIcons.cercle),
          LigneParametre('Continuer sans remise', fin: BrainetIcons.cercleCoche),
        ]);
      case VueUtiliserRemise.aucune:
        return page([
          titreParametre(context, 'Aucune remise disponible'),
          const ChoixParametre('Sans remise', choisi: true, compact: true),
          cumul,
          const BoutonParametre('Continuer sans remise'),
        ]);
      case VueUtiliserRemise.detail:
        return page([...choix(false), const BoutonParametre('Continuer', actif: false)]);
      case VueUtiliserRemise.selectionnee:
        return page([
          ...choix(true),
          texteParametre(context, 'Prix original'),
          texteParametre(context, '[PRIX_MENSUEL_OFFICIEL]', secondaire: false),
          texteParametre(context, 'Remise : −10 %'),
          texteParametre(context, 'Total estimé par le service'),
          texteParametre(context, '[MONTANT_OFFICIEL]', secondaire: false),
          const BoutonParametre('Continuer'),
        ]);
      case VueUtiliserRemise.expirationProche:
        return page([...choix(true), texteParametre(context, 'Cette remise expire prochainement.'), const BoutonParametre('Continuer')]);
      case VueUtiliserRemise.reservee:
        return page([
          titreParametre(context, 'Remise déjà réservée'),
          const LigneParametre('Remise de 10 %', precision: '[ID_REMISE] · [RÉFÉRENCE_PAIEMENT]', recherche: true),
          texteParametre(context, 'La remise reste réservée, elle n’est pas utilisée.'),
          const BoutonParametre('Reprendre le paiement'),
          const BoutonParametre('Continuer sans remise'),
        ]);
      case VueUtiliserRemise.expiree:
        return page([titreParametre(context, 'Cette remise a expiré'), const ChoixParametre('Sans remise', compact: true), cumul, const BoutonParametre('Continuer sans remise')]);
      case VueUtiliserRemise.erreurReservation:
        return page([
          texteParametre(context, 'La remise n’a pas pu être réservée.', erreur: true),
          remise,
          const ChoixParametre('Sans remise', compact: true),
          cumul,
          const BoutonParametre('Réessayer'),
        ]);
      case VueUtiliserRemise.sansRemise:
        return page([
          const ChoixParametre('Sans remise', choisi: true, compact: true),
          cumul,
          Container(
            height: 52,
            decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
            child: Row(children: [
              Expanded(child: Text('Total sans remise', style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte))),
              const SizedBox(width: 12),
              BrainetIcon(BrainetIcons.chevronDroite, taille: 24, couleur: c.texteSecondaire),
            ]),
          ),
          texteParametre(context, '[MONTANT_OFFICIEL]', secondaire: false),
          const BoutonParametre('Continuer'),
        ]);
    }
  }
}
