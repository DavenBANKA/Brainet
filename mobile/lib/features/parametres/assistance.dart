// 08B — section 119 : contacter l'assistance (formulaire, validation, envoi, états).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import 'badge.dart';
import 'parametres_screen.dart';

enum VueAssistance { principale, principaleSuite, detail, validation, clavier, envoi, succes, echec, indisponible }

const _secret = 'Ne partagez pas de mot de passe ni d’informations bancaires.';
const categoriesAssistance = ['Compte', 'Sécurité', 'Publication', 'Messagerie', 'Parrainage', 'Badge et paiement', 'Signalement', 'Autre'];

/// 119 — Contacter l'assistance.
class AssistanceScreen extends StatelessWidget {
  const AssistanceScreen({super.key, this.vue = VueAssistance.principale, this.clavier});
  final VueAssistance vue;
  final Widget? clavier;

  @override
  Widget build(BuildContext context) {
    Widget t(String s) => texteParametre(context, s);
    PageParametre page(List<Widget> corps, {Widget? clavier}) => PageParametre(titre: 'Contacter l’assistance', corps: corps, clavier: clavier);
    const champs = [
      ChampParametre('Sujet', valeur: 'Paiement du badge', oeil: false),
      ChampParametre('Description', valeur: 'Je souhaite vérifier le statut de mon paiement.', oeil: false),
    ];
    List<Widget> formulaire() => [
          const LigneParametre('Catégorie', precision: 'Badge et paiement', recherche: true),
          ...champs,
          const LigneParametre('Pièces jointes', precision: 'Ajouter une pièce jointe', recherche: true),
          const ChampParametre('Référence de paiement facultative', valeur: '[RÉFÉRENCE_PAIEMENT]', oeil: false),
          const LigneParametre('Votre adresse e-mail', precision: 'camille.martin@exemple.fr', recherche: true),
          t(_secret),
        ];
    switch (vue) {
      case VueAssistance.principale:
        return PageParametre(titre: 'Contacter l’assistance', hautCorps: 8, page: '1 / 2', hauteurCorps: 528, pied: piedBadge(context, 'Envoyer la demande'), corps: [
          const SectionParametres('Catégorie'),
          for (final cat in categoriesAssistance) LigneParametre(cat, fin: cat == 'Badge et paiement' ? BrainetIcons.cercleCoche : BrainetIcons.cercle),
          const RechercheSimple('Sujet', indication: 'Vérifier le statut de mon paiement'),
        ]);
      case VueAssistance.principaleSuite:
        return PageParametre(titre: 'Contacter l’assistance', hautCorps: 8, page: '2 / 2', hauteurCorps: 456, pied: piedBadge(context, 'Envoyer la demande'), corps: const [
          RechercheSimple('Description', indication: 'Mon paiement est toujours en attente de confirmation.'),
          RechercheSimple('Référence de paiement · Facultatif', indication: '[RÉFÉRENCE_PAIEMENT]'),
          LigneParametre('Pièces jointes', icone: BrainetIcons.trombone, precision: 'Ajouter un fichier'),
          SectionParametres('Canal de réponse privé'),
          LigneParametre('Votre adresse e-mail', icone: BrainetIcons.courrier, precision: 'camille.martin@exemple.fr\nVisible uniquement dans votre compte privé.'),
          InfoParametre(_secret),
        ]);
      case VueAssistance.detail:
        return page([...formulaire(), const BoutonParametre('Envoyer une demande')]);
      case VueAssistance.validation:
        return page([
          const ChampParametre('Sujet', oeil: false),
          texteParametre(context, 'Renseignez un sujet.', erreur: true),
          const ChampParametre('Description', oeil: false),
          texteParametre(context, 'Décrivez votre demande.', erreur: true),
          const BoutonParametre('Envoyer une demande', actif: false),
        ]);
      case VueAssistance.clavier:
        return page([...champs, const BoutonParametre('Envoyer une demande')], clavier: clavier);
      case VueAssistance.envoi:
        return page([...formulaire(), const BoutonParametre('Envoi…', actif: false)]);
      case VueAssistance.succes:
        return page([
          titreParametre(context, 'Votre demande a été envoyée'),
          const LigneParametre('Demande', precision: '[NUMÉRO_DEMANDE]', recherche: true),
          const LigneParametre('Statut', precision: 'Envoyée', recherche: true),
          t('L’assistance vous répondra via le canal indiqué.'),
          const BoutonParametre('Retour aux paramètres'),
        ]);
      case VueAssistance.echec:
        return page([texteParametre(context, 'Votre demande n’a pas pu être envoyée.', erreur: true), ...formulaire(), const BoutonParametre('Réessayer')]);
      case VueAssistance.indisponible:
        return page([
          titreParametre(context, 'L’assistance est indisponible'),
          t('Votre demande n’a pas été envoyée. Vos informations sont conservées.'),
          const BoutonParametre('Réessayer'),
          const BoutonParametre('Retour aux paramètres'),
        ]);
    }
  }
}
