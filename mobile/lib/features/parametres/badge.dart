// 08B — section 111 : badge Yann (présentation, offres officielles, états).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'parametres_screen.dart';

enum VueBadge { principale, principaleSuite, detail, actif, chargement, indisponible, erreur }

/// Ligne de valeurs officielles : lignes 14/20 espacées de 4, chevron centré, filet bas.
class LigneOfficielle extends StatelessWidget {
  const LigneOfficielle(this.lignes, {super.key, this.fin = YannIcons.chevronDroite, this.icone});
  /// Une entrée par ligne officielle ; « \n » : ligne repliée sur deux.
  final List<String> lignes;
  final YannIconData? icone;
  /// Icône de fin (chevron, ou cercle d'un sélecteur unique).
  final YannIconData fin;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final style = YannText.regular14.copyWith(height: 20 / 14, color: c.texte);
    return Container(
      height: 16 + 20.0 * lignes.fold<int>(0, (n, l) => n + '\n'.allMatches(l).length + 1) + 4 * (lignes.length - 1),
      padding: const EdgeInsets.only(top: 8),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
      child: Row(children: [
        if (icone != null) ...[Padding(padding: const EdgeInsets.only(bottom: 8), child: YannIcon(icone!, taille: 24, couleur: c.texte)), const SizedBox(width: 12)],
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            for (final (i, l) in lignes.indexed) ...[if (i > 0) const SizedBox(height: 4), l.contains('\n') ? Text(l, style: style) : SizedBox(height: 20, child: Text(l, style: style, softWrap: false, overflow: TextOverflow.visible))],
          ]),
        ),
        const SizedBox(width: 12),
        Padding(padding: const EdgeInsets.only(bottom: 8), child: YannIcon(fin, taille: 24, couleur: fin == YannIcons.chevronDroite ? c.texteSecondaire : c.texte)),
      ]),
    );
  }
}

/// Barre d'actions fixe (68) : bouton plein 52, rayon 8, libellé 13 SemiBold.
Widget piedBadge(BuildContext context, String libelle, {bool actif = true}) {
  final c = YannColors.of(context);
  return Container(
    height: 68,
    padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
    color: c.fond,
    child: Opacity(
      opacity: actif ? 1 : 0.35,
      child: Container(
        height: 52,
        alignment: Alignment.center,
        decoration: BoxDecoration(color: c.actionFond, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
        child: Text(libelle, style: YannText.semi13.copyWith(color: c.actionTexte)),
      ),
    ),
  );
}

/// 111 — Badge Yann.
class BadgeScreen extends StatelessWidget {
  const BadgeScreen({super.key, this.vue = VueBadge.principale});
  final VueBadge vue;

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final pied = piedBadge(context, 'Voir les offres');
    final detail = <Widget>[
      titreParametre(context, 'Affirmez votre présence sur Yann'),
      const LigneParametre('Camille Martin · @camille.martin', precision: 'Badge Yann', recherche: true),
      const LigneParametre('Badge visible sur votre profil', recherche: true),
      const LigneParametre('Un profil clairement identifiable', recherche: true),
      const LigneParametre('Un abonnement que vous pouvez gérer', recherche: true),
    ];
    PageParametre page(List<Widget> corps) => PageParametre(titre: 'Badge Yann', corps: corps);
    switch (vue) {
      case VueBadge.principale:
        return PageParametre(titre: 'Badge Yann', hautCorps: 8, page: '1 / 2', hauteurCorps: 631, pied: pied, corps: [
          const BlocCompte(nom: 'Camille Martin', pseudo: 'camille.martin'),
          SizedBox(
            height: 120,
            child: Padding(
              padding: const EdgeInsets.only(top: 16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                YannIcon(YannIcons.badgeCoche, taille: 24, couleur: c.texte),
                const SizedBox(height: 12),
                Text('Affirmez votre présence sur Yann', style: YannText.titre22.copyWith(height: 26.4 / 22, color: c.texte)),
              ]),
            ),
          ),
          const LigneParametre('Un badge visible', icone: YannIcons.badgeCoche, precision: 'Près de votre nom sur votre profil.'),
          const LigneParametre('Une identification plus claire', icone: YannIcons.utilisateur, precision: 'Votre profil est plus facile à reconnaître.'),
          const LigneParametre('Gestion de votre abonnement', icone: YannIcons.recu, precision: 'Retrouvez votre offre et vos justificatifs.'),
          const SectionParametres('Offres officielles'),
          const LigneOfficielle(['Mensuelle', '[PRIX_MENSUEL_OFFICIEL]  [DEVISE]', 'Par mois']),
          const LigneOfficielle(['Annuelle', '[PRIX_ANNUEL_OFFICIEL]  [DEVISE]', 'Par an']),
        ]);
      case VueBadge.principaleSuite:
        return PageParametre(titre: 'Badge Yann', hautCorps: 8, page: '2 / 2', hauteurCorps: 188, pied: pied, corps: const [
          LigneOfficielle(['Taxes', '[TAXES_APPLICABLES]']),
          SizedBox(height: 104, child: InfoParametre('Le badge ne constitue pas une vérification d’identité légale ou une certification de compétence. Il ne garantit pas de visibilité.')),
        ]);
      case VueBadge.detail:
        return page([
          ...detail,
          texteParametre(context, 'Offre mensuelle · par mois'),
          texteParametre(context, '[PRIX_MENSUEL_OFFICIEL]', secondaire: false),
          texteParametre(context, 'Devise'),
          texteParametre(context, '[DEVISE]', secondaire: false),
          texteParametre(context, 'Taxes applicables'),
          texteParametre(context, '[TAXES_APPLICABLES]', secondaire: false),
          texteParametre(context, 'Offre annuelle · par an'),
          texteParametre(context, '[PRIX_ANNUEL_OFFICIEL]', secondaire: false),
          const BoutonParametre('Voir les offres'),
        ]);
      case VueBadge.actif:
        return page([...detail, texteParametre(context, 'Votre badge est actif.'), const BoutonParametre('Gérer l’abonnement')]);
      case VueBadge.chargement:
        return page([...detail, ...squeletteParametres(context, 4, court: 240, rayon: 0), const BoutonParametre('Voir les offres', actif: false)]);
      case VueBadge.indisponible:
        return page([...detail, texteParametre(context, 'Les offres ne sont pas disponibles pour le moment.'), const BoutonParametre('Retour aux paramètres')]);
      case VueBadge.erreur:
        return page([...detail, texteParametre(context, 'Les offres n’ont pas pu être chargées.', erreur: true), const BoutonParametre('Réessayer')]);
    }
  }
}
