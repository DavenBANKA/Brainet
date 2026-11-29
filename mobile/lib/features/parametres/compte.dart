// 08B — section 98 : informations personnelles et changement d'adresse e-mail.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import 'parametres_screen.dart';

enum EtatEmail { apercu, modification, reauthentification, lienEnvoye, succes, echec, adresseUtilisee, lienExpire }

/// 98 — Informations personnelles.
class InfosPersonnellesScreen extends StatelessWidget {
  const InfosPersonnellesScreen({
    super.key,
    this.etat = EtatEmail.apercu,
    this.verifie = true,
    this.nom = 'Camille Martin',
    this.pseudo = 'camille.martin',
    this.email = 'camille.martin@exemple.fr',
    this.clavier,
  });
  final EtatEmail etat;
  final bool verifie;
  final String nom, pseudo, email;
  final Widget? clavier;

  @override
  Widget build(BuildContext context) {
    const note = 'Certaines modifications peuvent nécessiter une nouvelle vérification.';
    final List<Widget> corps;
    switch (etat) {
      case EtatEmail.apercu:
        return PageParametre(titre: 'Informations personnelles', hautCorps: 8, corps: [
          const SectionParametres('Informations publiques'),
          LigneParametre(nom, icone: BrainetIcons.utilisateur, precision: '@$pseudo\nModifier le profil → écran 93'),
          const SectionParametres('Informations privées'),
          LigneParametre('Adresse e-mail', icone: BrainetIcons.courrierCoche, precision: '$email\n${verifie ? 'Vérifiée' : 'Non vérifiée'}'),
          const LigneParametre('Modifier l’adresse e-mail'),
          const LigneParametre('Date de naissance', icone: BrainetIcons.calendrier, precision: '[DATE_DE_NAISSANCE]\nModification soumise aux restrictions officielles'),
          const LigneParametre('Pays / région', icone: BrainetIcons.repere, precision: '[PAYS_RÉGION]'),
          const LigneParametre('Création du compte', precision: '[DATE_CRÉATION]'),
          const InfoParametre(note),
        ]);
      case EtatEmail.lienEnvoye:
        corps = [
          titreParametre(context, 'Vérifiez votre adresse e-mail'),
          texteParametre(context, 'Un lien a été envoyé à votre nouvelle adresse.'),
          const BoutonParametre('Retour aux informations personnelles'),
        ];
      case EtatEmail.succes:
        corps = [
          titreParametre(context, 'Votre adresse e-mail a été mise à jour'),
          LigneParametre(email, precision: 'Vérifiée', recherche: true),
          const BoutonParametre('Terminer'),
        ];
      default:
        corps = [
          ChampParametre('Nouvelle adresse e-mail', valeur: email),
          const ChampParametre('Mot de passe actuel', valeur: '••••••••••'),
          texteParametre(context, note),
          ...switch (etat) {
            EtatEmail.reauthentification => [
                texteParametre(context, 'Confirmez votre identité pour modifier votre e-mail.'),
                const BoutonParametre('Vérifier mon identité'),
                const BoutonParametre('Recevoir un lien de réauthentification'),
              ],
            EtatEmail.echec => [texteParametre(context, 'La modification n’a pas pu être enregistrée.', erreur: true), const BoutonParametre('Réessayer')],
            EtatEmail.adresseUtilisee => [texteParametre(context, 'Cette adresse e-mail est déjà utilisée.', erreur: true), const BoutonParametre('Réessayer')],
            EtatEmail.lienExpire => [
                texteParametre(context, 'Ce lien a expiré. Demandez un nouveau lien pour poursuivre.', erreur: true),
                const BoutonParametre('Renvoyer le lien'),
              ],
            _ => [const BoutonParametre('Enregistrer')],
          },
        ];
    }
    return PageParametre(titre: 'Informations personnelles', corps: corps, clavier: clavier);
  }
}
