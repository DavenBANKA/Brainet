// 08B — section 124 : supprimer le compte (conséquences, consentement, badge actif).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'badge.dart';
import 'parametres_screen.dart';

enum VueSuppression { principale, principaleSuite, nonCochee, cochee, badgeActif, badgeActifSuite, chargement, erreur }

const _delai = '[DÉLAI OFFICIEL DE SUPPRESSION OU DE RÉTRACTATION]';
const _comprends = 'Je comprends les conséquences de la suppression de mon compte.';

/// Case de consentement (24) suivie d'un texte 14/20 sur deux lignes.
class ConsentementParametre extends StatelessWidget {
  const ConsentementParametre(this.texte, {super.key, this.coche = false});
  final String texte;
  final bool coche;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return SizedBox(
      height: 40,
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(width: 24, height: 24, decoration: BoxDecoration(color: coche ? c.actionFond : c.surface, border: Border.all(color: c.bordure))),
        const SizedBox(width: 8),
        Expanded(child: Text(coche ? '✓ $texte' : texte, style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte))),
      ]),
    );
  }
}

/// 124 — Supprimer le compte.
class SuppressionCompteScreen extends StatelessWidget {
  const SuppressionCompteScreen({super.key, this.vue = VueSuppression.principale});
  final VueSuppression vue;

  @override
  Widget build(BuildContext context) {
    Widget t(String s) => texteParametre(context, s);
    PageParametre page(List<Widget> corps) => PageParametre(titre: 'Supprimer le compte', corps: corps);
    List<Widget> consequences() => [
          titreParametre(context, 'Avant de supprimer votre compte'),
          const LigneParametre('Votre profil ne sera plus accessible.', recherche: true),
          const LigneParametre('Vos publications, Reels, Moments et Combinés seront traités selon la politique officielle de suppression.', recherche: true, lignesLibelle: 3),
          const LigneParametre('Votre accès aux groupes privés et communautés sera perdu.', recherche: true, lignesLibelle: 2),
          const LigneParametre('Badge et renouvellement', precision: 'Consultez les conditions officielles du badge.', recherche: true),
          const LigneParametre('Les remises de parrainage inutilisées seront perdues.', recherche: true, lignesLibelle: 2),
          const LigneParametre(
            'Conservation des données',
            precision: 'Selon la politique officielle. Certains éléments liés à la sécurité, à la conformité ou aux échanges avec d’autres utilisateurs peuvent être conservés selon cette politique.',
            lignesPrecision: 4,
            recherche: true,
          ),
          t(_delai),
        ];
    switch (vue) {
      case VueSuppression.principale:
        return PageParametre(titre: 'Supprimer le compte', hautCorps: 8, page: '1 / 2', hauteurCorps: 591, pied: piedBadge(context, 'Continuer vers la suppression', actif: false), corps: [
          const SectionParametres('Avant de supprimer votre compte'),
          const LigneParametre('Votre profil sera inaccessible', icone: BrainetIcons.utilisateurRetire),
          const LigneParametre('Vos publications, Reels, Moments et Combinés', icone: BrainetIcons.calques, precision: 'Retirés selon la politique officielle.', lignesPrecision: 2),
          const LigneParametre('Groupes et communautés', icone: BrainetIcons.personnes, precision: 'Vous perdrez l’accès lié à votre compte.'),
          const LigneParametre('Badge et renouvellement', icone: BrainetIcons.badgeCoche, precision: 'Selon les conditions officielles du badge.'),
          const LigneParametre('Remises inutilisées', icone: BrainetIcons.ticketPourcent, precision: 'Vos remises inutilisées seront perdues.'),
          const LigneParametre('Conservation des données', icone: BrainetIcons.bouclierSimple, precision: 'Selon la politique de confidentialité officielle.'),
          explicationParametre(context, 'Certains contenus liés à la sécurité, à la conformité et aux échanges avec d’autres membres peuvent être conservés selon les règles officielles.', lignes: 4),
          const InfoParametre(_delai),
        ]);
      case VueSuppression.principaleSuite:
        return PageParametre(titre: 'Supprimer le compte', hautCorps: 8, page: '2 / 2', hauteurCorps: 252, pied: piedBadge(context, 'Continuer vers la suppression', actif: false), corps: const [
          SectionParametres('Avant de continuer'),
          LigneParametre('Consulter le statut du badge'),
          LigneParametre('Annuler le renouvellement du badge'),
          LigneParametre('Contacter l’assistance'),
          LigneParametre(_comprends, lignesLibelle: 2, fin: BrainetIcons.carre),
        ]);
      case VueSuppression.nonCochee:
        return page([...consequences(), const ConsentementParametre(_comprends), const BoutonParametre('Continuer', actif: false)]);
      case VueSuppression.cochee:
        return page([...consequences(), const ConsentementParametre(_comprends, coche: true), const BoutonParametre('Continuer')]);
      case VueSuppression.badgeActif:
        return page([...consequences(), t('Votre badge est actif. Consultez son statut et les conditions de renouvellement avant de poursuivre.'), const BoutonParametre('Consulter mon badge')]);
      case VueSuppression.badgeActifSuite:
        return page([
          const BoutonParametre('Gérer le renouvellement du badge'),
          const BoutonParametre('Contacter l’assistance'),
          const ConsentementParametre(_comprends),
          const BoutonParametre('Continuer', actif: false),
        ]);
      case VueSuppression.chargement:
        return page([...squeletteParametres(context, 12, court: 240, rayon: 0), const BoutonParametre('Continuer', actif: false)]);
      case VueSuppression.erreur:
        return page([
          titreParametre(context, 'Les informations de suppression n’ont pas pu être chargées'),
          const BoutonParametre('Réessayer'),
          const BoutonParametre('Retour aux paramètres'),
        ]);
    }
  }
}
