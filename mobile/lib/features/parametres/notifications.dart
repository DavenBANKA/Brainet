// 08B — section 100 : préférences de notifications.
import 'package:flutter/material.dart';

import 'parametres_screen.dart';

/// Catégories de notifications, dans l'ordre du Figma.
const categoriesNotifications = [
  'J’aime et réactions',
  'Commentaires et réponses',
  'Nouveaux abonnés',
  'Demandes d’abonnement',
  'Mentions et identifications',
  'Collaborations',
  'Messages privés',
  'Groupes privés',
  'Communautés',
  'Reels et Moments',
  'Parrainage',
  'Badge et paiement',
  'Sécurité',
  'Informations Brainet',
];

enum VueNotifications { proposition, categories, pushRefusees, silence, detail }

/// 100 — Notifications.
class NotificationsScreen extends StatelessWidget {
  const NotificationsScreen({
    super.key,
    this.vue = VueNotifications.categories,
    this.actives = const {},
    this.toutes = true,
    this.debut = 0,
    this.fin,
    this.page,
    this.enregistrement = false,
    this.echec = false,
  });
  final VueNotifications vue;
  /// Catégories activées (si [toutes] est faux).
  final Set<String> actives;
  final bool toutes;
  /// Tranche de la liste affichée (écrans de défilement du Figma).
  final int debut;
  final int? fin;
  final String? page;
  final bool enregistrement, echec;

  bool _active(String c) => toutes || actives.contains(c);

  @override
  Widget build(BuildContext context) {
    final List<Widget> corps;
    switch (vue) {
      case VueNotifications.proposition:
        // Libellés courts de la proposition (« Demandes de suivi », « Informations de Brainet »).
        const noms = [
          'J’aime et réactions', 'Commentaires et réponses', 'Nouveaux abonnés', 'Demandes de suivi', 'Mentions et identifications',
          'Collaborations', 'Messages privés', 'Groupes privés', 'Communautés', 'Reels et Moments', 'Parrainage', 'Badge et paiement',
          'Sécurité', 'Informations de Brainet',
        ];
        final premier = debut == 0;
        corps = [
          if (premier) ...[const LigneParametre('Autoriser les notifications', interrupteur: true), const SectionParametres('Catégories')],
          for (final n in noms.sublist(debut, fin ?? noms.length)) LigneParametre(n, interrupteur: true),
          if (!premier) const InfoParametre('Les alertes essentielles de sécurité ne peuvent pas être totalement désactivées.'),
        ];
        return PageParametre(titre: 'Notifications', action: 'Enregistrer', hautCorps: 8, page: page, corps: corps);
      case VueNotifications.categories:
        corps = [
          if (echec) const InfoParametre('L’enregistrement a échoué. Les préférences précédentes ont été rétablies.', principal: true),
          for (final c in categoriesNotifications.sublist(debut, fin ?? categoriesNotifications.length))
            LigneParametre(c, precision: _active(c) ? 'Activées' : 'Désactivées', recherche: true, interrupteur: _active(c)),
        ];
      case VueNotifications.pushRefusees:
        corps = [
          titreParametre(context, 'Notifications push désactivées par le système'),
          texteParametre(context, 'L’autorisation doit être modifiée dans les réglages de votre téléphone'),
          const LigneParametre('Dans l’application', precision: 'Activées', recherche: true),
          const LigneParametre('Push', precision: 'Refusées par le système', recherche: true),
          const LigneParametre('E-mail', precision: 'Selon disponibilité', recherche: true),
          const BoutonParametre('Ouvrir les réglages du téléphone'),
        ];
      case VueNotifications.silence:
        corps = [
          const LigneParametre('Sons', precision: 'Désactivées', recherche: true, interrupteur: false),
          const LigneParametre('Vibrations', precision: 'Désactivées', recherche: true, interrupteur: false),
          const LigneParametre('Aperçu sur l’écran verrouillé', precision: 'Désactivées', recherche: true, interrupteur: false),
          const LigneParametre('Période silencieuse', precision: 'Activées', recherche: true, interrupteur: true),
          const LigneParametre('Plage horaire', precision: '[HEURE_DÉBUT] – [HEURE_FIN]', recherche: true),
          texteParametre(context, 'Les alertes essentielles de sécurité ne peuvent pas être entièrement désactivées.'),
          if (enregistrement) const BoutonParametre('Enregistrement…', actif: false),
        ];
      case VueNotifications.detail:
        corps = [
          titreParametre(context, 'Commentaires et réponses'),
          const LigneParametre('Dans l’application', precision: 'Activées', recherche: true, interrupteur: true),
          const LigneParametre('Push', precision: 'Activées', recherche: true, interrupteur: true),
          const LigneParametre('E-mail · selon disponibilité', precision: 'Désactivées', recherche: true, interrupteur: false),
          const LigneParametre('Fréquence', precision: '[FRÉQUENCE_OFFICIELLE]', recherche: true),
          const BoutonParametre('Enregistrer'),
        ];
    }
    return PageParametre(titre: 'Notifications', action: 'Enregistrer', corps: corps);
  }
}
