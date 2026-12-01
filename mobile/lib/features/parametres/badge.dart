// 08B — section 111 : badge Brainet (présentation, offres officielles, états).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'parametres_screen.dart';

enum VueBadge { principale, principaleSuite, detail, actif, chargement, indisponible, erreur }

/// Ligne de valeurs officielles : lignes 14/20 espacées de 4, chevron centré, filet bas.
class LigneOfficielle extends StatelessWidget {
  const LigneOfficielle(this.lignes, {super.key, this.fin = BrainetIcons.chevronDroite, this.icone, this.onTap});
  final VoidCallback? onTap;
  /// Une entrée par ligne officielle ; « \n » : ligne repliée sur deux.
  final List<String> lignes;
  final BrainetIconData? icone;
  /// Icône de fin (chevron, ou cercle d'un sélecteur unique).
  final BrainetIconData fin;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final style = BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte);
    final ligne = Container(
      height: 16 + 20.0 * lignes.fold<int>(0, (n, l) => n + '\n'.allMatches(l).length + 1) + 4 * (lignes.length - 1),
      padding: const EdgeInsets.only(top: 8),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
      child: Row(children: [
        if (icone != null) ...[Padding(padding: const EdgeInsets.only(bottom: 8), child: BrainetIcon(icone!, taille: 24, couleur: c.texte)), const SizedBox(width: 12)],
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            for (final (i, l) in lignes.indexed) ...[if (i > 0) const SizedBox(height: 4), l.contains('\n') ? Text(l, style: style) : SizedBox(height: 20, child: Text(l, style: style, softWrap: false, overflow: TextOverflow.visible))],
          ]),
        ),
        const SizedBox(width: 12),
        Padding(padding: const EdgeInsets.only(bottom: 8), child: BrainetIcon(fin, taille: 24, couleur: fin == BrainetIcons.chevronDroite ? c.texteSecondaire : c.texte)),
      ]),
    );
    if (onTap == null) return ligne;
    return Semantics(
      button: true,
      selected: fin == BrainetIcons.cercleCoche,
      child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: onTap, child: ligne),
    );
  }
}

/// Barre d'actions fixe (68) : bouton plein 52, rayon 8, libellé 13 SemiBold.
Widget piedBadge(BuildContext context, String libelle, {bool actif = true, VoidCallback? onTap}) {
  final c = BrainetColors.of(context);
  final pied = Container(
    height: 68,
    padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
    color: c.fond,
    child: Opacity(
      opacity: actif ? 1 : 0.35,
      child: Container(
        height: 52,
        alignment: Alignment.center,
        decoration: BoxDecoration(color: c.actionFond, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
        child: Text(libelle, style: BrainetText.semi13.copyWith(color: c.actionTexte)),
      ),
    ),
  );
  if (onTap == null) return pied;
  return Semantics(button: true, enabled: actif, label: libelle, child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: actif ? onTap : null, child: ExcludeSemantics(child: pied)));
}

/// 111 — Badge Brainet.
class BadgeScreen extends StatelessWidget {
  const BadgeScreen({super.key, this.vue = VueBadge.principale});
  final VueBadge vue;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final pied = piedBadge(context, 'Voir les offres');
    final detail = <Widget>[
      titreParametre(context, 'Affirmez votre présence sur Brainet'),
      const LigneParametre('Camille Martin · @camille.martin', precision: 'Badge Brainet', recherche: true),
      const LigneParametre('Badge visible sur votre profil', recherche: true),
      const LigneParametre('Un profil clairement identifiable', recherche: true),
      const LigneParametre('Un abonnement que vous pouvez gérer', recherche: true),
    ];
    PageParametre page(List<Widget> corps) => PageParametre(titre: 'Badge Brainet', corps: corps);
    switch (vue) {
      case VueBadge.principale:
        return PageParametre(titre: 'Badge Brainet', hautCorps: 8, page: '1 / 2', hauteurCorps: 631, pied: pied, corps: [
          const BlocCompte(nom: 'Camille Martin', pseudo: 'camille.martin'),
          SizedBox(
            height: 120,
            child: Padding(
              padding: const EdgeInsets.only(top: 16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                BrainetIcon(BrainetIcons.badgeCoche, taille: 24, couleur: c.texte),
                const SizedBox(height: 12),
                Text('Affirmez votre présence sur Brainet', style: BrainetText.titre22.copyWith(height: 26.4 / 22, color: c.texte)),
              ]),
            ),
          ),
          const LigneParametre('Un badge visible', icone: BrainetIcons.badgeCoche, precision: 'Près de votre nom sur votre profil.'),
          const LigneParametre('Une identification plus claire', icone: BrainetIcons.utilisateur, precision: 'Votre profil est plus facile à reconnaître.'),
          const LigneParametre('Gestion de votre abonnement', icone: BrainetIcons.recu, precision: 'Retrouvez votre offre et vos justificatifs.'),
          const SectionParametres('Offres officielles'),
          const LigneOfficielle(['Mensuelle', '[PRIX_MENSUEL_OFFICIEL]  [DEVISE]', 'Par mois']),
          const LigneOfficielle(['Annuelle', '[PRIX_ANNUEL_OFFICIEL]  [DEVISE]', 'Par an']),
        ]);
      case VueBadge.principaleSuite:
        return PageParametre(titre: 'Badge Brainet', hautCorps: 8, page: '2 / 2', hauteurCorps: 188, pied: pied, corps: const [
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
