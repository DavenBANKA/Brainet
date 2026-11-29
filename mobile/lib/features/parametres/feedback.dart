// 08B — section 118 : envoyer un feedback (formulaire, pièce jointe, envoi, états).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'badge.dart';
import 'parametres_screen.dart';

enum VueFeedback { principale, principaleSuite, detail, clavier, pieceJointe, envoi, succes, echec }

const _secret = 'Ne partagez pas de mot de passe ni d’informations bancaires.';

/// 118 — Envoyer un feedback.
class FeedbackScreen extends StatelessWidget {
  const FeedbackScreen({super.key, this.vue = VueFeedback.principale, this.clavier});
  final VueFeedback vue;
  final Widget? clavier;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget t(String s) => texteParametre(context, s);
    PageParametre page(List<Widget> corps, {Widget? clavier}) => PageParametre(titre: 'Envoyer un feedback', corps: corps, clavier: clavier);
    final champs = <Widget>[
      const ChampParametre('Sujet', valeur: 'Favoris', oeil: false),
      const ChampParametre('Description', valeur: 'Je souhaite retrouver plus facilement mes favoris.', oeil: false, lignes: 2),
    ];
    List<Widget> formulaire() => [
          titreParametre(context, 'Donner votre avis'),
          const LigneParametre('Type', precision: 'Idée ou suggestion', recherche: true),
          ...champs,
          const LigneParametre('Capture d’écran', precision: 'Ajouter une pièce jointe', recherche: true),
          SizedBox(
            height: 40,
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(width: 24, height: 24, decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure))),
              const SizedBox(width: 8),
              Expanded(child: Text('J’accepte de joindre les informations techniques minimales.', style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte))),
            ]),
          ),
          t('Version de l’application et appareil, uniquement avec votre consentement. Ces informations facilitent l’analyse du retour.'),
          t(_secret),
        ];
    switch (vue) {
      case VueFeedback.principale:
        return PageParametre(titre: 'Envoyer un feedback', hautCorps: 8, page: '1 / 2', hauteurCorps: 493, pied: piedBadge(context, 'Envoyer'), corps: const [
          SectionParametres('Type de retour'),
          LigneParametre('Idée ou suggestion', fin: BrainetIcons.cercleCoche),
          LigneParametre('Problème rencontré', fin: BrainetIcons.cercle),
          LigneParametre('Expérience générale', fin: BrainetIcons.cercle),
          LigneParametre('Autre', fin: BrainetIcons.cercle),
          RechercheSimple('Sujet', indication: 'Retrouver mes favoris plus facilement'),
          RechercheSimple('Description', indication: 'Une recherche par type serait utile dans mes favoris.'),
          LigneParametre('Joindre une capture d’écran', icone: BrainetIcons.trombone, precision: 'Facultatif'),
        ]);
      case VueFeedback.principaleSuite:
        return PageParametre(titre: 'Envoyer un feedback', hautCorps: 8, page: '2 / 2', hauteurCorps: 181, pied: piedBadge(context, 'Envoyer'), corps: const [
          LigneParametre(
            'Partager des informations techniques minimales',
            precision: 'Version de l’application et plateforme uniquement, avec votre accord.',
            lignesPrecision: 3,
            interrupteur: false,
            pisteNeutre: true,
          ),
          InfoParametre(_secret),
        ]);
      case VueFeedback.detail:
        return page([...formulaire(), const BoutonParametre('Envoyer')]);
      case VueFeedback.clavier:
        return page([...champs, t(_secret), const BoutonParametre('Envoyer')], clavier: clavier);
      case VueFeedback.pieceJointe:
        return page([...formulaire(), const LigneParametre('Capture jointe', precision: '[PIÈCE_JOINTE] · Retirer', recherche: true), const BoutonParametre('Envoyer')]);
      case VueFeedback.envoi:
        return page([...formulaire(), const BoutonParametre('Envoi…', actif: false)]);
      case VueFeedback.succes:
        return page([titreParametre(context, 'Merci pour votre retour.'), t('Votre avis a été envoyé.'), const BoutonParametre('Retour aux paramètres')]);
      case VueFeedback.echec:
        return page([texteParametre(context, 'Votre retour n’a pas pu être envoyé.', erreur: true), ...formulaire(), const BoutonParametre('Réessayer')]);
    }
  }
}
