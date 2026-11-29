// 08B — section 108 : parrainage (code, lien, partage, explications).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'parametres_screen.dart';

enum VueParrainage { principale, principaleSuite, detail, detailSuite, codeCopie, lienCopie, partageSysteme, partageBrainet, chargement, indisponible, erreur }

/// 108 — Parrainage.
class ParrainageScreen extends StatelessWidget {
  const ParrainageScreen({
    super.key,
    this.vue = VueParrainage.principale,
    this.code = '[CODE_PERSONNEL]',
    this.lien = '[LIEN_PERSONNEL]',
    this.remises = '1 remise disponible',
    this.onCopierCode,
    this.onCopierLien,
    this.onPartager,
    this.onFilleuls,
    this.onRemises,
    this.onReessayer,
  });
  final VueParrainage vue;
  final String code, lien, remises;
  final VoidCallback? onCopierCode, onCopierLien, onPartager, onFilleuls, onRemises, onReessayer;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    const accroche = 'Recevez une remise de 10 % sur le badge payant lorsqu’un filleul est validé.';
    Widget explication(String t) => SizedBox(
          height: 48,
          child: Padding(padding: const EdgeInsets.only(top: 4), child: Text(t, style: BrainetText.regular13.copyWith(height: 20 / 13, color: c.texteSecondaire))),
        );
    Widget champ(String l, String v) => SizedBox(
          height: 88,
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            SizedBox(height: 16, child: Text(l, style: BrainetText.medium13.copyWith(color: c.texte))),
            const SizedBox(height: 8),
            Container(
              height: 52,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              alignment: Alignment.centerLeft,
              decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
              foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
              child: Text(v, style: BrainetText.regular15.copyWith(color: c.texteSecondaire)),
            ),
          ]),
        );
    final codeLien = [
      titreParametre(context, 'Invitez vos proches sur Brainet'),
      texteParametre(context, accroche),
      LigneParametre('Votre code', precision: code, recherche: true),
      BoutonParametre('Copier le code', onTap: onCopierCode),
      LigneParametre('Votre lien', precision: lien, recherche: true),
      BoutonParametre('Copier le lien', onTap: onCopierLien),
      BoutonParametre('Partager', onTap: onPartager),
    ];
    final fonctionnement = [
      titreParametre(context, 'Comment fonctionne le parrainage ?'),
      const LigneParametre('1. Votre proche utilise votre code ou votre lien à l’inscription.', recherche: true, lignesLibelle: 2),
      const LigneParametre('2. Son adresse e-mail doit être vérifiée.', recherche: true),
      const LigneParametre('3. Son profil doit être complet.', recherche: true),
      const LigneParametre('4. Un filleul validé génère une remise de 10 % pour le parrain.', recherche: true, lignesLibelle: 2),
    ];
    switch (vue) {
      case VueParrainage.principale:
        return PageParametre(titre: 'Parrainage', hautCorps: 8, page: '1 / 2', corps: [
          const LigneParametre('Informations', icone: BrainetIcons.info),
          SizedBox(
            height: 142,
            child: Padding(
              padding: const EdgeInsets.only(top: 16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                BrainetIcon(BrainetIcons.personnes, taille: 24, couleur: c.texte),
                const SizedBox(height: 12),
                Text('Invitez vos proches sur Brainet', style: BrainetText.titre22.copyWith(height: 26.4 / 22, color: c.texte)),
                const SizedBox(height: 12),
                Text(accroche, style: BrainetText.regular13.copyWith(height: 18 / 13, color: c.texteSecondaire)),
              ]),
            ),
          ),
          champ('Votre code personnel', code),
          LigneParametre('Copier le code', icone: BrainetIcons.copier, onTap: onCopierCode),
          champ('Votre lien personnel', lien),
          LigneParametre('Copier le lien', icone: BrainetIcons.lien, onTap: onCopierLien),
          LigneParametre('Partager l’invitation', icone: BrainetIcons.partage, onTap: onPartager),
          const SectionParametres('Comment ça fonctionne'),
          explication('Votre proche utilise votre code ou votre lien lors de son inscription.'),
        ]);
      case VueParrainage.principaleSuite:
        return PageParametre(titre: 'Parrainage', hautCorps: 8, page: '2 / 2', corps: [
          explication('Son e-mail doit être vérifié et son profil complété.'),
          explication('Lorsqu’un filleul est validé, une remise de 10 % est attribuée au parrain seulement.'),
          explication('Une remise par paiement. Les remises ne sont pas cumulables.'),
          explication('Aucun avantage n’est attribué au filleul dans ce programme.'),
          LigneParametre('Mes filleuls', precision: onFilleuls == null ? '→ 109' : null, onTap: onFilleuls),
          LigneParametre('Mes remises', precision: onRemises == null ? '$remises → 110' : remises, onTap: onRemises),
        ]);
      case VueParrainage.detail:
        return PageParametre(titre: 'Parrainage', corps: [...codeLien, ...fonctionnement]);
      case VueParrainage.detailSuite:
        return PageParametre(titre: 'Parrainage', corps: [
          texteParametre(context, 'Une seule remise par paiement. Les remises ne sont pas cumulables. Le bénéfice concerne uniquement le parrain.'),
        ]);
      case VueParrainage.codeCopie || VueParrainage.lienCopie:
        return PageParametre(titre: 'Parrainage', corps: [
          ...codeLien,
          texteParametre(context, vue == VueParrainage.codeCopie ? 'Code copié dans le presse-papiers.' : 'Lien copié dans le presse-papiers.'),
        ]);
      case VueParrainage.partageSysteme:
        final page = PageParametre(titre: 'Parrainage', corps: [...codeLien, ...fonctionnement]);
        Widget bouton(String t) => Container(
              height: 44,
              alignment: Alignment.center,
              decoration: BoxDecoration(color: c.actionFond, border: Border.all(color: c.actionFond), borderRadius: BorderRadius.circular(12)),
              child: Text(t, style: BrainetText.semi15.copyWith(color: c.actionTexte)),
            );
        return Stack(children: [
          Positioned.fill(child: page),
          Positioned.fill(child: ColoredBox(color: BrainetColors.mediaNoir.withValues(alpha: 0.64))),
          Positioned(
            left: 0,
            right: 0,
            top: 488,
            child: Container(
              color: c.surface,
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 34),
              child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                for (final (i, w) in [
                  titreParametre(context, 'Partager votre invitation'),
                  texteParametre(context, lien, secondaire: false),
                  texteParametre(context, 'Applications proposées par le système', secondaire: false),
                  texteParametre(context, '[APPLICATIONS_COMPATIBLES]', secondaire: false),
                  bouton('Copier le lien'),
                  bouton('Annuler'),
                ].indexed) ...[if (i > 0) const SizedBox(height: 12), w],
              ]),
            ),
          ),
        ]);
      case VueParrainage.partageBrainet:
        return PageParametre(titre: 'Parrainage', corps: [
          titreParametre(context, 'Partager sur Brainet'),
          LigneParametre('Invitation', precision: lien, recherche: true),
          const ChampParametre('Rechercher un destinataire', oeil: false),
          const LigneParametre('@claire.photo', precision: 'Sélectionner', recherche: true),
          const LigneParametre('@leo.vagabond', precision: 'Sélectionner', recherche: true),
          const BoutonParametre('Partager', actif: false),
        ]);
      case VueParrainage.chargement:
        return PageParametre(titre: 'Parrainage', corps: [titreParametre(context, 'Votre invitation'), ...squeletteParametres(context, 7, court: 240, rayon: 0)]);
      case VueParrainage.indisponible:
        return PageParametre(titre: 'Parrainage', corps: [
          titreParametre(context, 'Votre code n’est pas disponible'),
          texteParametre(context, 'Aucun code ni lien ne peut être partagé pour le moment.'),
          const BoutonParametre('Retour aux paramètres'),
        ]);
      case VueParrainage.erreur:
        return PageParametre(titre: 'Parrainage', corps: [titreParametre(context, 'Votre invitation n’a pas pu être chargée'), BoutonParametre('Réessayer', onTap: onReessayer)]);
    }
  }
}
