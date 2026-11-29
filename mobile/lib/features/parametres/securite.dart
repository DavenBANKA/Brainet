// 08B — section 99 : sécurité (mot de passe, sessions, appareils reconnus).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'parametres_screen.dart';

enum VueSecurite { accueil, sessions, motDePasse, motDePasseSuite, actuelIncorrect, criteres, confirmations, echec, enregistrement, succes, sessionExpiree, deconnecterAppareil, deconnecterTous, appareils }

/// 99 — Sécurité.
class SecuriteScreen extends StatelessWidget {
  const SecuriteScreen({super.key, this.vue = VueSecurite.accueil, this.alertes = true, this.saisie = false, this.clavier});
  final VueSecurite vue;
  final bool alertes;
  /// Champs du mot de passe remplis (bouton actif).
  final bool saisie;
  final Widget? clavier;

  @override
  Widget build(BuildContext context) {
    const sessions = [
      LigneParametre('Cet appareil', precision: 'iPhone · iOS · Porto, Portugal\nActif maintenant', recherche: true),
      LigneParametre('Session Web', precision: 'Navigateur · [PLATEFORME]\n[RÉGION] · [DERNIÈRE_ACTIVITÉ]', recherche: true),
      BoutonParametre('Déconnecter cette session'),
      BoutonParametre('Déconnecter tous les autres appareils'),
    ];
    final champs = [
      const ChampParametre('Mot de passe actuel', valeur: '••••••••••'),
      const ChampParametre('Nouveau mot de passe', valeur: '••••••••••'),
      const ChampParametre('Confirmer le nouveau mot de passe', valeur: '••••••••••'),
      if (clavier == null) texteParametre(context, 'Afficher / masquer : aucun mot de passe n’est révélé ici.'),
      // Critères et robustesse fournis par le service : une ligne chacun, sans retour automatique.
      if (clavier == null)
        Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          for (final l in ['Critères : [CRITÈRES_OFFICIELS_DU_MOT_DE_PASSE]', 'Robustesse : [ÉVALUATION_OFFICIELLE]'])
            Text(l, softWrap: false, overflow: TextOverflow.visible, style: BrainetText.regular14.copyWith(height: 20 / 14, color: BrainetColors.of(context).texteSecondaire)),
        ]),
    ];
    Widget erreur(String t) => texteParametre(context, t, erreur: true);
    return switch (vue) {
      VueSecurite.accueil => PageParametre(titre: 'Sécurité', hautCorps: 8, corps: [
          const SectionParametres('Mot de passe'),
          const LigneParametre('Modifier le mot de passe', icone: BrainetIcons.cle2, precision: 'Dernière modification : [DATE_OFFICIELLE]'),
          const SectionParametres('Sessions actives'),
          const LigneParametre('Cet appareil', icone: BrainetIcons.smartphone, precision: 'iPhone · iOS\nPorto, Portugal · Actif maintenant'),
          const LigneParametre('Session Web', icone: BrainetIcons.ecran, precision: 'Navigateur · [PLATEFORME]\nLocalisation approximative : [RÉGION] · [DERNIÈRE_ACTIVITÉ]', lignesPrecision: 3),
          const LigneParametre('Déconnecter cette session', icone: BrainetIcons.deconnexion, danger: true),
          const LigneParametre('Déconnecter tous les autres appareils', icone: BrainetIcons.deconnexion, danger: true),
          const SectionParametres('Protection du compte'),
          LigneParametre('Alertes de connexion', precision: 'Être informé des nouvelles connexions', interrupteur: alertes),
          const LigneParametre('Appareils reconnus', icone: BrainetIcons.bouclierCoche),
        ]),
      VueSecurite.sessions => const PageParametre(titre: 'Sécurité', corps: sessions),
      VueSecurite.deconnecterAppareil => const PageParametre(
          titre: 'Sécurité',
          corps: sessions,
          dialogue: DialogueParametre(titre: 'Déconnecter cet appareil ?', texte: 'Cette session devra se reconnecter pour accéder à votre compte.', action: 'Déconnecter cet appareil'),
        ),
      VueSecurite.deconnecterTous => const PageParametre(
          titre: 'Sécurité',
          corps: sessions,
          hautDialogue: 312,
          dialogue: DialogueParametre(titre: 'Déconnecter tous les autres appareils ?', texte: 'Cet appareil restera connecté.', action: 'Déconnecter les autres appareils'),
        ),
      VueSecurite.appareils => PageParametre(titre: 'Sécurité', corps: [
          const LigneParametre('iPhone · iOS', precision: 'Cet appareil · Porto, Portugal', recherche: true),
          const LigneParametre('Navigateur · [PLATEFORME]', precision: '[RÉGION] · [DERNIÈRE_ACTIVITÉ]', recherche: true),
          texteParametre(context, 'La double authentification n’est pas présentée comme active sans confirmation du service.'),
        ]),
      VueSecurite.succes => PageParametre(titre: 'Sécurité', corps: [titreParametre(context, 'Votre mot de passe a été modifié'), const BoutonParametre('Retour à la sécurité')]),
      VueSecurite.sessionExpiree => PageParametre(titre: 'Sécurité', corps: [
          titreParametre(context, 'Votre session a expiré'),
          texteParametre(context, 'Reconnectez-vous avant de modifier votre mot de passe.'),
          const BoutonParametre('Se reconnecter'),
        ]),
      VueSecurite.motDePasseSuite => const PageParametre(titre: 'Sécurité', corps: []),
      _ => PageParametre(titre: 'Sécurité', clavier: clavier, corps: [
          ...champs,
          ...switch (vue) {
            VueSecurite.actuelIncorrect => [erreur('Le mot de passe actuel est incorrect.'), const BoutonParametre('Réessayer')],
            VueSecurite.criteres => [erreur('Le nouveau mot de passe ne satisfait pas les critères requis.'), const BoutonParametre('Réessayer')],
            VueSecurite.confirmations => [erreur('Les deux nouveaux mots de passe sont différents.'), const BoutonParametre('Réessayer')],
            VueSecurite.echec => [erreur('Le mot de passe n’a pas pu être modifié. Vos champs sont conservés.'), const BoutonParametre('Réessayer')],
            VueSecurite.enregistrement => [const BoutonParametre('Enregistrement…', actif: false)],
            _ => [BoutonParametre('Enregistrer', actif: saisie)],
          },
        ]),
    };
  }
}
