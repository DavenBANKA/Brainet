// 08B — section 123 : déconnexion (confirmation, brouillons, en cours, échec).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import '../auth/auth_entree.dart';
import 'parametres_screen.dart';

enum VueDeconnexion { principale, detail, brouillons, enCours, connexion, echec }

const _reconnexion = 'Vous devrez vous reconnecter pour accéder à votre compte.';

/// 123 — Déconnexion.
class DeconnexionScreen extends StatelessWidget {
  const DeconnexionScreen({super.key, this.vue = VueDeconnexion.principale, this.onAnnuler, this.onConfirmer});
  final VueDeconnexion vue;
  final VoidCallback? onAnnuler, onConfirmer;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget t(String s) => texteParametre(context, s);
    Widget cadre(List<Widget> enfants) => Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            for (final (i, w) in enfants.indexed) ...[if (i > 0) const SizedBox(height: 8), w],
          ]),
        );
    const session = [
      LigneParametre('Camille Martin · @camille.martin', recherche: true),
    ];
    switch (vue) {
      case VueDeconnexion.principale:
        final page = PageParametre(titre: 'Paramètres', hautCorps: 8, corps: const [
          BlocCompte(nom: 'Camille Martin', pseudo: 'camille.martin'),
          LigneParametre('Déconnexion', icone: BrainetIcons.deconnexion, danger: true),
          LigneParametre('Retour aux paramètres'),
        ]);
        Widget action(String libelle, {bool danger = false}) => GestureDetector(
              onTap: danger ? onConfirmer : onAnnuler,
              child: Container(
              height: 52,
              alignment: Alignment.center,
              decoration: BoxDecoration(color: danger ? BrainetEtat.dangerFonce : c.fond, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
              child: Text(libelle, style: (danger ? BrainetText.semi13 : BrainetText.semi15).copyWith(color: danger ? BrainetColors.mediaBlanc : c.texte)),
            ),
            );
        return Stack(children: [
          Positioned.fill(child: page),
          // Le voile du Figma laisse la barre système visible.
          Positioned(left: 0, right: 0, top: 44, bottom: 0, child: ColoredBox(color: BrainetColors.mediaNoir.withValues(alpha: 0.64))),
          Positioned(
            left: 24,
            right: 24,
            top: 260,
            child: Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
              child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Text('Se déconnecter ?', style: BrainetText.titre20h24.copyWith(color: c.texte)),
                const SizedBox(height: 16),
                Text(_reconnexion, style: BrainetText.regular14.copyWith(height: 20.3 / 14, color: c.texteSecondaire)),
                const SizedBox(height: 16),
                action('Annuler'),
                const SizedBox(height: 16),
                action('Se déconnecter', danger: true),
              ]),
            ),
          ),
        ]);
      case VueDeconnexion.detail:
        return PageParametre(
          titre: 'Paramètres',
          hautDialogue: 310,
          corps: [
            ...session,
            const LigneParametre('Compte', recherche: true),
            const LigneParametre('Préférences', recherche: true),
            const LigneParametre('Session', recherche: true),
          ],
          dialogue: cadre([
            Container(
              color: c.fond,
              height: 88,
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                SizedBox(height: 32, child: Padding(padding: const EdgeInsets.only(top: 4), child: texteParametre(context, 'Se déconnecter ?', secondaire: false))),
                const SizedBox(height: 8),
                SizedBox(height: 48, child: Padding(padding: const EdgeInsets.only(top: 4), child: texteParametre(context, _reconnexion, secondaire: false))),
              ]),
            ),
            const BoutonParametre('Annuler'),
            const BoutonParametre('Se déconnecter', confirmeDanger: true),
          ]),
        );
      case VueDeconnexion.brouillons:
        return PageParametre(
          titre: 'Paramètres',
          hautDialogue: 282,
          corps: [...session, const LigneParametre('Session', recherche: true)],
          dialogue: cadre([
            titreParametre(context, 'Se déconnecter ?'),
            t(_reconnexion),
            t('Certains brouillons enregistrés uniquement sur cet appareil pourraient ne pas être disponibles ailleurs.'),
            const BoutonParametre('Annuler'),
            const BoutonParametre('Se déconnecter', confirmeDanger: true),
          ]),
        );
      case VueDeconnexion.enCours:
        return PageParametre(titre: 'Paramètres', corps: [titreParametre(context, 'Déconnexion en cours'), const BoutonParametre('Déconnexion…', actif: false)]);
      case VueDeconnexion.connexion:
        return const ConnexionScreen();
      case VueDeconnexion.echec:
        return PageParametre(titre: 'Paramètres', corps: [
          titreParametre(context, 'La déconnexion a échoué'),
          t('Vous êtes toujours connecté à votre compte.'),
          BoutonParametre('Réessayer', onTap: onConfirmer),
          BoutonParametre('Retour aux paramètres', onTap: onAnnuler),
        ]);
    }
  }
}
