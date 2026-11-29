// 08B — section 112 : choix de l'offre du badge (mensuelle, annuelle, états).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'badge.dart';
import 'parametres_screen.dart';

enum VueOffre { sansChoix, aucune, aucuneSuite, mensuelle, mensuelleSuite, annuelle, annuelleSuite, chargement, erreur }

/// 112 — Choix de l'offre.
class OffreScreen extends StatelessWidget {
  const OffreScreen({super.key, this.vue = VueOffre.sansChoix});
  final VueOffre vue;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    PageParametre page(List<Widget> corps) => PageParametre(titre: 'Choix de l’offre', corps: corps);
    List<Widget> valeur(String l, String v) => [texteParametre(context, l), texteParametre(context, v, secondaire: false)];
    // Détail commun : prix, devise, taxes, total, renouvellement, conditions.
    List<Widget> detail(int? choix) => [
          if (choix == null)
            Container(
              height: 84,
              padding: const EdgeInsets.fromLTRB(16, 16, 0, 16),
              child: Container(
                alignment: Alignment.centerLeft,
                decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
                child: Text('○ Mensuelle', style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte)),
              ),
            )
          else
            ChoixParametre('Mensuelle', choisi: choix == 0, compact: true),
          ...valeur('par mois', '[PRIX_MENSUEL_OFFICIEL]'),
          ChoixParametre('Annuelle', choisi: choix == 1, compact: true),
          ...valeur('par an', '[PRIX_ANNUEL_OFFICIEL]'),
          ...valeur('Devise', '[DEVISE]'),
          ...valeur('Taxes applicables', '[TAXES_APPLICABLES]'),
          ...valeur('Total', '[MONTANT_OFFICIEL]'),
          const LigneParametre('Renouvellement', precision: '[RENOUVELLEMENT_OFFICIEL]', recherche: true),
          const LigneParametre('Prochaine échéance', precision: '[DATE_OFFICIELLE]', recherche: true),
          const LigneParametre('Conditions et annulation', precision: '[CONDITIONS_OFFICIELLES]', recherche: true),
          texteParametre(context, 'Seules les offres configurées par le service sont présentées.'),
        ];
    switch (vue) {
      case VueOffre.sansChoix:
        return PageParametre(titre: 'Choix de l’offre', hautCorps: 8, pied: piedBadge(context, 'Continuer', actif: false), corps: const [
          SectionParametres('Choisissez votre offre'),
          LigneOfficielle(['Mensuelle', '[PRIX_MENSUEL_OFFICIEL]  [DEVISE]  · par mois'], fin: BrainetIcons.cercle),
          LigneOfficielle(['Annuelle', '[PRIX_ANNUEL_OFFICIEL]  [DEVISE]  · par an'], fin: BrainetIcons.cercle),
          LigneOfficielle(['Taxes applicables', '[TAXES_APPLICABLES]']),
          LigneOfficielle(['Total de l’offre', '[PRIX_MENSUEL_OFFICIEL]']),
          LigneParametre('Renouvellement', precision: '[RENOUVELLEMENT_OFFICIEL]'),
          LigneParametre('Prochain renouvellement', precision: '[DATE_OFFICIELLE]'),
          InfoParametre('L’annulation est soumise aux conditions officielles du badge.'),
          LigneParametre('Conditions du badge'),
          SizedBox(height: 68, child: InfoParametre('Sélectionnez une offre pour continuer.')),
        ]);
      case VueOffre.aucune:
        return page(detail(null));
      case VueOffre.mensuelle:
        return page(detail(0));
      case VueOffre.annuelle:
        return page(detail(1));
      case VueOffre.aucuneSuite:
        return page([const BoutonParametre('Continuer', actif: false)]);
      case VueOffre.mensuelleSuite || VueOffre.annuelleSuite:
        return page([const BoutonParametre('Continuer')]);
      case VueOffre.chargement:
        return page([titreParametre(context, 'Choisir une offre'), ...squeletteParametres(context, 8, court: 240, rayon: 0), const BoutonParametre('Continuer', actif: false)]);
      case VueOffre.erreur:
        return page([titreParametre(context, 'Les offres n’ont pas pu être chargées'), const BoutonParametre('Réessayer')]);
    }
  }
}
