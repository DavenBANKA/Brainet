// 08A — section 95 « Accès Paramètres » : aperçu des paramètres, chargement, erreur.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/pictos.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';

enum EtatParametres { charge, chargement, erreur }

/// Entrée de l'aperçu des paramètres (libellé, icône, destination).
class EntreeParametres {
  const EntreeParametres(this.icone, this.libelle, {this.danger = false, this.onTap});
  final YannIconData icone;
  final String libelle;
  final bool danger;
  final VoidCallback? onTap;
}

/// « Paramètres » ouvert depuis le profil : groupes séparés par des filets, version en pied.
class ApercuParametres extends StatelessWidget {
  const ApercuParametres({super.key, this.etat = EtatParametres.charge, this.groupes, this.onReessayer, this.version = ''});
  final EtatParametres etat;
  final List<List<EntreeParametres>>? groupes;
  final VoidCallback? onReessayer;
  final String version;

  static List<List<EntreeParametres>> groupesParDefaut({VoidCallback? onDeconnexion, void Function(String)? ouvrir}) => [
        [
          EntreeParametres(YannIcons.utilisateur, 'Compte', onTap: () => ouvrir?.call('compte')),
          EntreeParametres(YannIcons.cadenas, 'Confidentialité', onTap: () => ouvrir?.call('confidentialite')),
          EntreeParametres(YannIcons.utilisateurRetire, 'Comptes bloqués', onTap: () => ouvrir?.call('bloques')),
          EntreeParametres(YannIcons.bouclier, 'Sécurité', onTap: () => ouvrir?.call('securite')),
        ],
        [
          EntreeParametres(YannIcons.cloche, 'Notifications', onTap: () => ouvrir?.call('notifications')),
          EntreeParametres(YannIcons.contraste, 'Apparence', onTap: () => ouvrir?.call('apparence')),
          EntreeParametres(YannIcons.langues, 'Langue', onTap: () => ouvrir?.call('langue')),
        ],
        [
          EntreeParametres(YannIcons.etoile, 'Favoris', onTap: () => ouvrir?.call('favoris')),
          EntreeParametres(YannIcons.badgeCoche, 'Badge Yann', onTap: () => ouvrir?.call('badge')),
          EntreeParametres(YannIcons.cadeau, 'Parrainage', onTap: () => ouvrir?.call('parrainage')),
        ],
        [
          EntreeParametres(YannIcons.aide, 'Aide', onTap: () => ouvrir?.call('aide')),
          EntreeParametres(YannIcons.info, 'À propos', onTap: () => ouvrir?.call('a-propos')),
          EntreeParametres(YannIcons.deconnexion, 'Déconnexion', danger: true, onTap: onDeconnexion),
        ],
      ];

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final g = groupes ?? groupesParDefaut();
    return ColoredBox(
      color: c.fond,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(height: MediaQuery.paddingOf(context).top),
        SizedBox(
          height: 56,
          child: Row(children: [
            const SizedBox(width: 8),
            Touche(libelle: 'Retour', onTap: () => Navigator.maybePop(context), child: YannIcon(YannIcons.retour, taille: 22, couleur: c.texte)),
            const SizedBox(width: 4),
            Expanded(child: Semantics(header: true, child: Text('Paramètres', style: YannText.titre17.copyWith(height: 20.6 / 17, color: c.texte)))),
          ]),
        ),
        Expanded(
          // Zone de contenu 100 → 810 (au-dessus de l'indicateur d'accueil) : états centrés dedans.
          child: Padding(
            padding: EdgeInsets.only(bottom: etat == EtatParametres.charge ? 0 : MediaQuery.paddingOf(context).bottom),
            child: switch (etat) {
            EtatParametres.chargement => Center(
                child: Semantics(
                  liveRegion: true,
                  label: 'Chargement en cours',
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 24),
                    child: Column(mainAxisSize: MainAxisSize.min, children: [
                      const SizedBox.square(dimension: 48, child: Pictogramme(picChargementVideo, taille: Size(48, 48))),
                      const SizedBox(height: 16),
                      Text('Chargement en cours…', style: YannText.semi15.copyWith(color: c.texte)),
                      const SizedBox(height: 8),
                      Text('Récupération de vos paramètres', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
                      const SizedBox(height: 16),
                      for (final (i, l) in const [342.0, 342.0, 342.0, 310.0, 342.0, 290.0].indexed) ...[
                        if (i > 0) const SizedBox(height: 8),
                        Align(
                          alignment: Alignment.centerLeft,
                          child: Container(width: l, height: 44, decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8))),
                        ),
                      ],
                    ]),
                  ),
                ),
              ),
            EtatParametres.erreur => Center(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 24),
                  child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    Center(
                      child: Container(
                        width: 64,
                        height: 64,
                        decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle),
                        alignment: Alignment.center,
                        child: YannIcon(YannIcons.oeilBarre, taille: 28, couleur: c.danger),
                      ),
                    ),
                    const SizedBox(height: 24),
                    Semantics(liveRegion: true, child: Text('Impossible de charger', textAlign: TextAlign.center, style: YannText.titre17.copyWith(height: 20.6 / 17, color: c.texte))),
                    const SizedBox(height: 8),
                    Text(
                      'Une erreur est survenue lors du chargement de vos paramètres. Vérifiez votre connexion et réessayez.',
                      textAlign: TextAlign.center,
                      style: YannText.regular15.copyWith(fontSize: 14, height: 20 / 14, color: c.texteSecondaire),
                    ),
                    const SizedBox(height: 24),
                    BoutonPlein('Réessayer', onTap: onReessayer),
                    const SizedBox(height: 12),
                    BoutonPlein('Retour au profil', secondaire: true, onTap: () => Navigator.maybePop(context)),
                  ]),
                ),
              ),
            EtatParametres.charge => ListView(padding: const EdgeInsets.all(16), children: [
                Text('Votre compte et vos préférences', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
                for (var gi = 0; gi < g.length; gi++) ...[
                  for (var i = 0; i < g[gi].length; i++) ...[
                    const SizedBox(height: 8),
                    _Ligne(g[gi][i]),
                  ],
                  if (gi < g.length - 1) ...[const SizedBox(height: 8), Container(height: 1, color: c.bordure)],
                ],
                const SizedBox(height: 8),
                Text(version.isEmpty ? 'Yann · Version de l’application' : 'Yann · Version $version', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
              ]),
          },
          ),
        ),
      ]),
    );
  }
}

class _Ligne extends StatelessWidget {
  const _Ligne(this.e);
  final EntreeParametres e;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final couleur = e.danger ? c.danger : c.texte;
    return Semantics(
      button: true,
      label: e.libelle,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: e.onTap,
        child: SizedBox(
          height: 44,
          child: Row(children: [
            SizedBox.square(dimension: 24, child: Center(child: YannIcon(e.icone, taille: 22, couleur: couleur))),
            const SizedBox(width: 12),
            Expanded(child: Text(e.libelle, style: YannText.menu15.copyWith(color: couleur))),
          ]),
        ),
      ),
    );
  }
}
