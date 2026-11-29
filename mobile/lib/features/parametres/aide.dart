// 08B — section 117 : centre d'aide (catégories, recherche, article, avis).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import 'parametres_screen.dart';

enum VueAide { complete, principale, principaleSuite, accueil, recherche, resultats, aucunResultat, chargement, erreur, article, articleUtile, articleNonUtile, clavier, accueilSuite }

const categoriesAide = ['Premiers pas', 'Profil et confidentialité', 'Publications et Combinés', 'Messages, groupes et communautés', 'Parrainage', 'Badge et paiement', 'Sécurité', 'Signalements'];

/// 117 — Centre d'aide.
class AideScreen extends StatelessWidget {
  const AideScreen({super.key, this.vue = VueAide.principale, this.clavier, this.onLigne});
  final VueAide vue;

  /// Ligne touchée (catégorie, article, « Contacter l’assistance »).
  final ValueChanged<String>? onLigne;
  final Widget? clavier;

  @override
  Widget build(BuildContext context) {
    Widget t(String s, {bool principal = false}) => texteParametre(context, s, secondaire: !principal);
    PageParametre page(List<Widget> corps, {Widget? clavier}) => PageParametre(titre: 'Centre d’aide', corps: corps, clavier: clavier);
    ChampParametre champ(String v) => ChampParametre('Rechercher dans le centre d’aide', valeur: v, oeil: false);
    const remise = LigneParametre('Comment obtenir une remise ?', icone: BrainetIcons.cercleQuestion, precision: 'Parrainage', recherche: true);
    List<Widget> article(List<Widget> avis) => [
          titreParametre(context, 'Comment obtenir une remise ?'),
          const LigneParametre('Parrainage · [DATE_MISE_À_JOUR]', recherche: true),
          t('1. Partagez votre code ou votre lien personnel.\n2. Votre proche l’utilise à l’inscription.\n3. Son e-mail doit être vérifié et son profil complet.\n4. Une validation génère une remise de 10 % pour le parrain.'),
          t('Une seule remise par paiement. Les remises ne sont pas cumulables. Aucun avantage pour le filleul n’est annoncé.'),
          const LigneParametre('Articles liés', precision: 'Utiliser une remise pour le badge', recherche: true),
          titreParametre(context, 'Cet article vous a-t-il aidé ?'),
          ...avis,
        ];
    LigneParametre l(String libelle, {String? precision}) => LigneParametre(libelle, precision: precision, onTap: () => onLigne?.call(libelle));
    switch (vue) {
      case VueAide.complete:
        return PageParametre(titre: 'Centre d’aide', hautCorps: 8, corps: [
          const SectionParametres('Catégories'),
          for (final cat in categoriesAide) l(cat),
          const SectionParametres('Articles populaires'),
          l('Comment obtenir une remise ?', precision: 'Parrainage'),
          l('Gérer mon abonnement', precision: 'Badge et paiement'),
          const SectionParametres('Questions fréquentes'),
          l('Comment changer mon e-mail ?'),
          l('Comment rendre mon compte privé ?'),
          l('Contacter l’assistance'),
        ]);
      case VueAide.principale:
        return PageParametre(titre: 'Centre d’aide', hautCorps: 8, page: '1 / 2', corps: [
          const RechercheSimple('Rechercher dans l’aide'),
          const SectionParametres('Catégories'),
          for (final cat in categoriesAide) LigneParametre(cat),
          const SectionParametres('Articles populaires'),
        ]);
      case VueAide.principaleSuite:
        return PageParametre(titre: 'Centre d’aide', hautCorps: 8, page: '2 / 2', corps: const [
          LigneParametre('Comment obtenir une remise ?', precision: 'Parrainage'),
          LigneParametre('Gérer mon abonnement', precision: 'Badge et paiement'),
          SectionParametres('Questions fréquentes'),
          LigneParametre('Comment changer mon e-mail ?'),
          LigneParametre('Comment rendre mon compte privé ?'),
          LigneParametre('Contacter l’assistance'),
        ]);
      case VueAide.accueil:
        return page([
          champ(''),
          for (final cat in categoriesAide) LigneParametre(cat, recherche: true),
          titreParametre(context, 'Articles populaires'),
          remise,
          const LigneParametre('FAQ', recherche: true),
        ]);
      case VueAide.recherche:
        return page([champ('parrainage'), const LigneParametre('Parrainage', recherche: true), remise]);
      case VueAide.resultats:
        return page([
          champ('remise'),
          remise,
          const LigneParametre('Utiliser une remise pour le badge', icone: BrainetIcons.cercleQuestion, precision: 'Badge et paiement', recherche: true),
        ]);
      case VueAide.aucunResultat:
        return page([champ('inexistant'), titreParametre(context, 'Aucun résultat'), const BoutonParametre('Contacter l’assistance')]);
      case VueAide.chargement:
        return page(squeletteParametres(context, 12, court: 240, rayon: 0));
      case VueAide.erreur:
        return page([titreParametre(context, 'Le centre d’aide n’a pas pu être chargé'), const BoutonParametre('Réessayer')]);
      case VueAide.article:
        return page(article(const [BoutonParametre('Oui'), BoutonParametre('Non')]));
      case VueAide.articleUtile:
        return page(article([t('Merci pour votre avis.')]));
      case VueAide.articleNonUtile:
        return page(article(const [
          ChampParametre('Commentaire facultatif', oeil: false),
          BoutonParametre('Envoyer mon avis'),
          BoutonParametre('Contacter l’assistance'),
        ]));
      case VueAide.clavier:
        return page([champ('remise'), remise], clavier: clavier);
      case VueAide.accueilSuite:
        return page([const BoutonParametre('Contacter l’assistance')]);
    }
  }
}
