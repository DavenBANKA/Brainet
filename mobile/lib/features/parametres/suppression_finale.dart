// 08B — section 125 : vérification d'identité, confirmation finale et suppression du compte.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'badge.dart';
import 'parametres_screen.dart';

enum VueSuppressionFinale {
  motDePasseClavier,
  saisieExacte,
  enCoursPrincipale,
  enregistreePrincipale,
  motDePasse,
  code,
  prestataire,
  verification,
  identiteConfirmee,
  motDePasseIncorrect,
  codeIncorrect,
  codeExpire,
  tropDeTentatives,
  sessionExpiree,
  clavierMotDePasse,
  confirmationVide,
  confirmationPartielle,
  supprimerExact,
  clavierConfirmation,
  enCours,
  enregistree,
  echec,
}

const _delai = '[DÉLAI OFFICIEL DE SUPPRESSION OU DE RÉTRACTATION]';

/// 125 — Suppression du compte.
class SuppressionFinaleScreen extends StatelessWidget {
  const SuppressionFinaleScreen({super.key, this.vue = VueSuppressionFinale.motDePasse, this.clavier});
  final VueSuppressionFinale vue;
  final Widget? clavier;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget t(String s) => texteParametre(context, s);
    Widget erreur(String s) => texteParametre(context, s, erreur: true);
    PageParametre page(List<Widget> corps, {Widget? clavier}) => PageParametre(titre: 'Suppression du compte', corps: corps, clavier: clavier);
    final identite = titreParametre(context, 'Confirmez votre identité');
    const motDePasse = ChampParametre('Mot de passe actuel', valeur: '••••••••••');
    const code = ChampParametre('Code de vérification', valeur: '[CODE_SAISI]', oeil: false);
    const renvoyer = LigneParametre('Renvoyer le code', precision: '[DÉLAI_RENVOI_OFFICIEL]', recherche: true);
    List<Widget> confirmation(String saisie, {bool exact = false}) => [
          titreParametre(context, 'Supprimer définitivement le compte ?'),
          const LigneParametre('Camille Martin · @camille.martin', recherche: true),
          t('Votre profil et vos contenus seront traités selon la politique officielle de suppression.'),
          ChampParametre('Saisissez SUPPRIMER pour confirmer', valeur: saisie, oeil: false),
          const BoutonParametre('Annuler'),
          BoutonParametre('Supprimer définitivement mon compte', confirmeDanger: true, actif: exact),
        ];
    Widget pied(String libelle, {bool actif = true}) => piedBadge(context, libelle, actif: actif);
    switch (vue) {
      case VueSuppressionFinale.motDePasseClavier:
        return PageParametre(titre: 'Suppression du compte', hautCorps: 8, hauteurCorps: 268, pied: pied('Vérifier mon identité'), clavier: clavier, corps: const [
          SectionParametres('Confirmez votre identité'),
          InfoParametre('Vérifiez votre identité avant de poursuivre la suppression du compte.'),
          RechercheSimple('Mot de passe actuel', indication: '••••••••••', oeil: true),
          LigneParametre('Mot de passe oublié ?'),
        ]);
      case VueSuppressionFinale.saisieExacte:
        Widget action(String libelle, {bool danger = false}) => Container(
              height: 52,
              alignment: Alignment.center,
              decoration: BoxDecoration(color: danger ? BrainetEtat.dangerFonce : c.fond, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
              child: Text(libelle, style: (danger ? BrainetText.semi13 : BrainetText.semi15).copyWith(color: danger ? BrainetColors.mediaBlanc : c.texte)),
            );
        return PageParametre(
          titre: 'Suppression du compte',
          hautCorps: 8,
          hauteurCorps: 520,
          pied: Container(
            height: 128,
            color: c.fond,
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: Column(children: [action('Supprimer définitivement mon compte', danger: true), const SizedBox(height: 8), action('Annuler')]),
          ),
          corps: [
            const BlocCompte(nom: 'Camille Martin', pseudo: 'camille.martin'),
            statutParametre(context, BrainetIcons.poubelle, 'Supprimer définitivement le compte ?', description: 'Votre profil deviendra inaccessible. Les contenus seront traités selon les règles officielles.', danger: true),
            const InfoParametre(_delai),
            const RechercheSimple('Saisissez SUPPRIMER', indication: 'SUPPRIMER'),
            const InfoParametre('Cette action nécessite votre confirmation explicite.'),
          ],
        );
      case VueSuppressionFinale.enCoursPrincipale:
        return PageParametre(titre: 'Suppression du compte', hautCorps: 8, hauteurCorps: 158, pied: pied('Traitement en cours', actif: false), corps: [
          statutParametre(context, BrainetIcons.chargement, 'Suppression du compte en cours', description: 'Votre demande est en cours de traitement. N’envoyez pas une seconde demande.'),
        ]);
      case VueSuppressionFinale.enregistreePrincipale:
        return PageParametre(titre: 'Suppression du compte', hautCorps: 8, hauteurCorps: 325, pied: pied('Terminer'), corps: [
          statutParametre(context, BrainetIcons.cercleCoche, 'Votre demande a été enregistrée', description: 'Votre demande a été confirmée par le service.'),
          const LigneParametre('Date d’effet', precision: '[DATE_EFFET_OFFICIELLE]'),
          const InfoParametre(_delai),
          const LigneParametre('Contacter l’assistance'),
        ]);
      case VueSuppressionFinale.motDePasse:
        return page([identite, motDePasse, const BoutonParametre('Mot de passe oublié ?'), const BoutonParametre('Vérifier mon identité')]);
      case VueSuppressionFinale.clavierMotDePasse:
        return page([identite, motDePasse, const BoutonParametre('Mot de passe oublié ?'), const BoutonParametre('Vérifier mon identité')], clavier: clavier);
      case VueSuppressionFinale.code:
        return page([identite, code, renvoyer, const BoutonParametre('Vérifier le code')]);
      case VueSuppressionFinale.prestataire:
        return page([
          identite,
          const LigneParametre('Réauthentification externe', precision: '[PRESTATAIRE_OFFICIEL]', recherche: true),
          const BoutonParametre('Continuer auprès du prestataire'),
          const BoutonParametre('Annuler'),
        ]);
      case VueSuppressionFinale.verification:
        return page([identite, motDePasse, const BoutonParametre('Vérification…', actif: false)]);
      case VueSuppressionFinale.identiteConfirmee:
        return page([titreParametre(context, 'Votre identité a été confirmée'), const BoutonParametre('Continuer vers la confirmation finale')]);
      case VueSuppressionFinale.motDePasseIncorrect:
        return page([identite, motDePasse, erreur('Le mot de passe est incorrect.'), const BoutonParametre('Mot de passe oublié ?'), const BoutonParametre('Vérifier mon identité')]);
      case VueSuppressionFinale.codeIncorrect:
        return page([identite, code, erreur('Le code est incorrect.'), renvoyer, const BoutonParametre('Vérifier le code')]);
      case VueSuppressionFinale.codeExpire:
        return page([identite, code, erreur('Ce code a expiré.'), renvoyer, const BoutonParametre('Renvoyer le code')]);
      case VueSuppressionFinale.tropDeTentatives:
        return page([
          titreParametre(context, 'Trop de tentatives'),
          t('La vérification est temporairement indisponible.\n[DÉLAI_OFFICIEL_NOUVELLE_TENTATIVE]'),
          const BoutonParametre('Vérifier mon identité', actif: false),
          const BoutonParametre('Retour aux paramètres'),
        ]);
      case VueSuppressionFinale.sessionExpiree:
        return page([titreParametre(context, 'Votre session a expiré'), const BoutonParametre('Se reconnecter'), const BoutonParametre('Retour aux paramètres')]);
      case VueSuppressionFinale.confirmationVide:
        return page(confirmation(''));
      case VueSuppressionFinale.confirmationPartielle:
        return page(confirmation('SUPP'));
      case VueSuppressionFinale.supprimerExact:
        return page(confirmation('SUPPRIMER', exact: true));
      case VueSuppressionFinale.clavierConfirmation:
        return page(confirmation('SUPP'), clavier: clavier);
      case VueSuppressionFinale.enCours:
        return page([titreParametre(context, 'Suppression du compte en cours'), t('Votre demande est en cours de traitement.'), const BoutonParametre('Suppression…', confirmeDanger: true, actif: false)]);
      case VueSuppressionFinale.enregistree:
        return page([
          Container(
            padding: const EdgeInsets.fromLTRB(16, 16, 0, 16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 16),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  BrainetIcon(BrainetIcons.cercleCoche, taille: 24, couleur: c.texte),
                  const SizedBox(height: 12),
                  texteParametre(context, 'Votre demande a été enregistrée', secondaire: false),
                ]),
              ),
              const SizedBox(height: 8),
              const LigneParametre('Date d’effet', precision: '[DATE_EFFET_OFFICIELLE]', recherche: true),
            ]),
          ),
          t(_delai),
          const BoutonParametre('Contacter l’assistance'),
          const BoutonParametre('Terminer'),
        ]);
      case VueSuppressionFinale.echec:
        return page([
          titreParametre(context, 'Le compte n’a pas pu être supprimé'),
          t('Vous êtes toujours connecté à votre compte.'),
          const BoutonParametre('Réessayer'),
          const BoutonParametre('Contacter l’assistance'),
          const BoutonParametre('Retour aux paramètres'),
        ]);
    }
  }
}
