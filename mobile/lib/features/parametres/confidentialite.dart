// 08B — section 101 : confidentialité (visibilité, audiences, mots masqués).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import 'parametres_screen.dart';

enum VueConfidentialite { principale, principaleSuite, detail, detailSuite, detailLecture2, selecteur, modification, enregistrement, succes, echec, indisponible, confirmationPrive, motsMasques }

const _audiences = [
  'Qui peut vous suivre',
  'Qui peut vous envoyer un message',
  'Qui peut commenter',
  'Qui peut répondre aux Moments',
  'Qui peut vous mentionner',
  'Qui peut vous identifier',
  'Qui peut vous inviter à collaborer',
  'Qui peut vous ajouter à un groupe privé',
  'Qui peut voir vos abonnés',
  'Qui peut voir vos abonnements',
  'Qui peut voir votre activité',
  'Confirmations de lecture',
];

/// 101 — Confidentialité.
class ConfidentialiteScreen extends StatelessWidget {
  const ConfidentialiteScreen({super.key, this.vue = VueConfidentialite.principale, this.prive = false});
  final VueConfidentialite vue;
  final bool prive;

  @override
  Widget build(BuildContext context) {
    final audience = prive ? 'Abonnés' : 'Tout le monde';
    LigneParametre aud(String l) => LigneParametre(l, precision: audience, recherche: true);
    final List<Widget> corps;
    switch (vue) {
      case VueConfidentialite.principale:
        return PageParametre(titre: 'Confidentialité', hautCorps: 8, page: '1 / 2', corps: [
          const SectionParametres('Visibilité du compte'),
          LigneParametre('Public', precision: 'Vos contenus publics sont visibles sur Brainet.', fin: prive ? BrainetIcons.cercle : BrainetIcons.cercleCoche),
          LigneParametre('Privé', precision: 'Seuls les abonnés approuvés voient vos contenus privés.', lignesPrecision: 2, fin: prive ? BrainetIcons.cercleCoche : BrainetIcons.cercle),
          const SectionParametres('Qui peut…'),
          for (final l in ['Me suivre', 'M’envoyer un message', 'Commenter mes publications', 'Répondre à mes Moments', 'Me mentionner', 'M’identifier', 'M’inviter comme collaborateur'])
            LigneParametre(l, precision: audience),
        ]);
      case VueConfidentialite.principaleSuite:
        return PageParametre(titre: 'Confidentialité', hautCorps: 8, page: '2 / 2', corps: [
          for (final l in ['M’ajouter à un groupe privé', 'Voir mes abonnés', 'Voir mes abonnements', 'Voir mon activité', 'Voir mes confirmations de lecture'])
            LigneParametre(l, precision: audience),
          const SectionParametres('Contenus'),
          const LigneParametre('Masquer le nombre de J’aime', interrupteur: true),
          const LigneParametre('Filtres offensants', precision: 'Indisponible'),
          const LigneParametre('Mots masqués', precision: 'Disponibilité à confirmer'),
          const LigneParametre('Comptes en sourdine'),
          const LigneParametre('Moments masqués'),
        ]);
      case VueConfidentialite.detail:
        corps = [
          LigneParametre('Compte privé', precision: prive ? 'Activées' : 'Désactivées', recherche: true, interrupteur: prive),
          for (final l in _audiences.sublist(0, 9)) aud(l),
        ];
      case VueConfidentialite.detailSuite:
        corps = [for (final l in _audiences.sublist(10)) aud(l)];
      case VueConfidentialite.detailLecture2:
        corps = [aud(_audiences[9])];
      case VueConfidentialite.selecteur:
        corps = [
          titreParametre(context, 'Qui peut commenter ?'),
          for (final (i, l) in ['Tout le monde', 'Comptes suivis', 'Abonnés', 'Abonnements mutuels', 'Personne'].indexed) ChoixParametre(l, choisi: i == 0),
          texteParametre(context, 'Options à aligner avec les possibilités du service.'),
          const BoutonParametre('Enregistrer'),
        ];
      case VueConfidentialite.modification:
        corps = [
          titreParametre(context, 'Audience des commentaires'),
          const ChoixParametre('Abonnés', choisi: true),
          const ChoixParametre('Tout le monde'),
          const BoutonParametre('Enregistrer'),
        ];
      case VueConfidentialite.enregistrement:
        corps = [const ChoixParametre('Abonnés', choisi: true), const BoutonParametre('Enregistrement…', actif: false)];
      case VueConfidentialite.succes:
        corps = [
          titreParametre(context, 'Vos paramètres de confidentialité ont été mis à jour'),
          const LigneParametre('Qui peut commenter ?', precision: 'Abonnés', recherche: true),
          const BoutonParametre('Terminer'),
        ];
      case VueConfidentialite.echec:
        corps = [
          const InfoParametre('Vos paramètres n’ont pas pu être enregistrés.', principal: true),
          const LigneParametre('Qui peut commenter ?', precision: 'Tout le monde', recherche: true),
          const BoutonParametre('Réessayer'),
        ];
      case VueConfidentialite.indisponible:
        corps = [
          titreParametre(context, 'Ce réglage est indisponible'),
          texteParametre(context, 'Les préférences existantes restent inchangées.'),
          const BoutonParametre('Retour à la confidentialité'),
        ];
      case VueConfidentialite.confirmationPrive:
        return PageParametre(
          titre: 'Confidentialité',
          corps: const [LigneParametre('Compte privé', precision: 'Désactivées', recherche: true, interrupteur: false)],
          dialogue: const DialogueParametre(
            titre: 'Passer à un compte privé ?',
            texte: 'Seuls les abonnés approuvés pourront voir vos contenus privés.',
            action: 'Passer à un compte privé',
            plein: true,
          ),
        );
      case VueConfidentialite.motsMasques:
        corps = [
          titreParametre(context, 'Mots masqués'),
          const ChampParametre('Ajouter un mot', valeur: '[MOT_MASQUÉ]'),
          const LigneParametre('Liste de mots masqués', precision: '[MOT_MASQUÉ]', recherche: true),
          const BoutonParametre('Ajouter'),
          const LigneParametre('Comptes mis en sourdine'),
          const LigneParametre('Moments masqués'),
          texteParametre(context, 'Masquage des J’aime et filtres offensants : uniquement si pris en charge.'),
        ];
    }
    return PageParametre(titre: 'Confidentialité', corps: corps);
  }
}
