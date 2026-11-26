// Page Figma « 04 — Reels » : lecteur immersif (toujours sombre), section 32.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/pictos.dart';
import '../../ui/social_kit.dart';
import '../../ui/theme.dart';
import '../../ui/tokens.dart';

enum SuiviReel { abonne, suivre, aucun }

class ReelVue {
  const ReelVue({
    required this.nom,
    required this.pseudo,
    required this.legende,
    this.legendeComplete,
    this.avatar,
    this.initiales = '',
    this.couverture,
    this.suivi = SuiviReel.abonne,
    this.prive = false,
    this.officiel = false,
    this.jaime = 980,
    this.commentaires = 48,
    this.republications = 12,
    this.aime = false,
    this.republie = false,
    this.enregistre = false,
    this.date = '3 octobre',
  });
  final String nom, pseudo, legende, initiales, date;
  final String? legendeComplete;
  final ImageProvider? avatar, couverture;
  final SuiviReel suivi;
  final bool prive, officiel, aime, republie, enregistre;
  final int jaime, commentaires, republications;
}

/// En-tête des Reels (100, noir) : titre, son, caméra, choix du flux.
class EnTeteReels extends StatelessWidget {
  const EnTeteReels({super.key, this.son = false, this.flux = 0, this.onSon, this.onCamera, this.onFlux});
  final bool son;
  final int flux;
  final VoidCallback? onSon, onCamera;
  final ValueChanged<int>? onFlux;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget onglet(String t, int i) => Semantics(
          button: true,
          selected: i == flux,
          child: GestureDetector(
            onTap: () => onFlux?.call(i),
            child: Container(
              height: 44,
              alignment: Alignment.center,
              decoration: i == flux ? BoxDecoration(border: Border(bottom: BorderSide(color: c.texte, width: 2))) : null,
              child: Text(
                t,
                style: (i == flux ? BrainetText.semi15.copyWith(fontSize: 13) : BrainetText.regular13).copyWith(color: i == flux ? c.texte : c.texteSecondaire),
              ),
            ),
          ),
        );
    return Container(
      height: 100,
      color: BrainetColors.mediaNoir,
      child: Column(children: [
        SizedBox(
          height: 48,
          child: Stack(children: [
            Positioned.fill(
              child: Center(child: Semantics(header: true, child: Text('Reels', style: BrainetText.titre20.copyWith(height: 1.21, color: c.texte)))),
            ),
            Positioned(
              right: 12,
              top: 2,
              child: Row(children: [
                Touche(libelle: son ? 'Couper le son' : 'Activer le son', onTap: onSon, child: BrainetIcon(son ? BrainetIcons.volume : BrainetIcons.volumeCoupe, taille: 24, couleur: c.texte)),
                Touche(libelle: 'Créer un Reel', onTap: onCamera, child: BrainetIcon(BrainetIcons.appareilPhoto, taille: 24, couleur: c.texte)),
              ]),
            ),
          ]),
        ),
        SizedBox(
          height: 48,
          child: Padding(
            padding: const EdgeInsets.only(top: 2),
            child: Row(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
              onglet('Pour vous', 0),
              const SizedBox(width: 22),
              onglet('Abonnements', 1),
            ]),
          ),
        ),
      ]),
    );
  }
}

/// Bouton d'action vertical du lecteur (44 + compteur 11/500).
class ActionReel extends StatelessWidget {
  const ActionReel(this.pic, {super.key, required this.libelle, this.compteur, this.onTap, this.hauteur = 56});
  final BrainetPictogramme pic;
  final String libelle;
  final int? compteur;
  final VoidCallback? onTap;
  final double hauteur;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      label: compteur == null ? libelle : '$libelle, $compteur',
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: SizedBox(
          width: 80,
          height: hauteur,
          child: Row(children: [
            SizedBox.square(dimension: 44, child: Center(child: Pictogramme(pic))),
            if (compteur != null) ...[
              const SizedBox(width: 4),
              Text(formatCompteur(compteur!), style: BrainetText.medium13.copyWith(fontSize: 11, color: c.texte)),
            ],
          ]),
        ),
      ),
    );
  }
}

/// Lecteur Reels : couverture, dégradés de lisibilité, auteur, légende, actions.
class LecteurReel extends StatelessWidget {
  const LecteurReel({super.key, required this.r, this.pause = false, this.developpe = false, this.mien = false});
  final ReelVue r;
  final bool pause, developpe, mien;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final noir = BrainetColors.mediaNoir;
    final sec = BrainetText.semi12Auto.copyWith(height: 14.5 / 12, color: c.texte);
    final legende = developpe ? (r.legendeComplete ?? r.legende) : r.legende;
    return ColoredBox(
      color: noir,
      child: Stack(children: [
        if (r.couverture != null) Positioned.fill(child: Image(image: r.couverture!, fit: BoxFit.cover, alignment: Alignment.bottomCenter)),
        // Lisibilité des commandes (droite) et des informations (bas).
        Positioned(
          right: 0,
          top: 0,
          bottom: 0,
          width: 100,
          child: Opacity(
            opacity: 0.52,
            child: DecoratedBox(
              decoration: BoxDecoration(gradient: LinearGradient(colors: [noir.withValues(alpha: 0), noir, noir], stops: const [0, 0.2, 1])),
            ),
          ),
        ),
        Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          height: developpe ? 358 : 268,
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [noir.withValues(alpha: 0), noir.withValues(alpha: 0.66), noir],
                stops: const [0, 0.35, 1],
              ),
            ),
          ),
        ),
        if (pause)
          Positioned(
            left: 171,
            top: 208,
            child: Container(
              width: 48,
              height: 48,
              decoration: BoxDecoration(color: noir.withValues(alpha: 0.75), shape: BoxShape.circle),
              alignment: Alignment.center,
              child: BrainetIcon(BrainetIcons.lecture, taille: 24, couleur: c.texte),
            ),
          ),
        // Auteur et légende.
        Positioned(
          left: 16,
          width: 268,
          bottom: 14,
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
            SizedBox(
              height: 56,
              child: Row(children: [
                AvatarBrainet(taille: 40, image: r.avatar, initiales: r.initiales),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Expanded(child: Text(r.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.nom14.copyWith(fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)], color: c.texte))),
                      if (r.officiel) ...[
                        const SizedBox(width: 6),
                        Semantics(label: 'Compte officiel', child: const SizedBox.square(dimension: 18, child: Center(child: Pictogramme(picBadgeOfficiel, taille: Size(14, 14))))),
                      ],
                    ]),
                    const SizedBox(height: 4),
                    Row(children: [
                      Text(r.pseudo, style: BrainetText.regular13.copyWith(fontSize: 12, height: 1.5, color: c.texteSecondaire)),
                      const SizedBox(width: 6),
                      Text('·', style: BrainetText.regular13.copyWith(fontSize: 12, height: 1.5, color: c.texteSecondaire)),
                    ]),
                  ]),
                ),
              ]),
            ),
            if (!mien && r.suivi != SuiviReel.aucun) ...[
              const SizedBox(height: 6),
              SizedBox(
                height: 44,
                child: Row(children: [
                  if (r.prive) ...[BrainetIcon(BrainetIcons.cadenasSimple, taille: 14, couleur: c.texte), const SizedBox(width: 6)],
                  Text(r.suivi == SuiviReel.abonne ? 'Abonné' : 'Suivre', style: sec),
                ]),
              ),
            ],
            const SizedBox(height: 6),
            Text(legende, style: BrainetText.regular13h189.copyWith(color: c.texte)),
            const SizedBox(height: 6),
            Text(developpe ? 'moins' : 'plus', style: sec),
            const SizedBox(height: 6),
            SizedBox(
              height: 26,
              child: Row(children: [
                BrainetIcon(BrainetIcons.musique, taille: 14, couleur: c.texte),
                const SizedBox(width: 6),
                Text('Son original · ${r.nom}', style: BrainetText.regular11.copyWith(color: c.texte)),
              ]),
            ),
            const SizedBox(height: 6),
            Text(r.date, style: BrainetText.regular10.copyWith(color: c.texteSecondaire)),
          ]),
        ),
        // Actions.
        Positioned(
          left: 298,
          top: 160,
          width: 80,
          child: Column(children: [
            SizedBox(
              width: 44,
              height: 44,
              child: Stack(clipBehavior: Clip.none, alignment: Alignment.center, children: [
                AvatarBrainet(taille: 34, image: mien ? null : r.avatar, initiales: mien || r.avatar == null ? r.initiales : '', styleInitiales: BrainetText.regular11),
                if (!mien && r.suivi == SuiviReel.suivre)
                  Positioned(
                    left: 14,
                    top: 31,
                    child: Container(
                      width: 16,
                      height: 16,
                      decoration: BoxDecoration(color: c.texte, shape: BoxShape.circle),
                      alignment: Alignment.center,
                      child: Text('+', style: BrainetText.semi15.copyWith(fontSize: 13, height: 16 / 13, color: c.fond)),
                    ),
                  ),
              ]),
            ).alignerAGauche(18),
            const SizedBox(height: 4),
            ActionReel(r.aime ? picJaimeActif : picJaime, libelle: 'J’aime', compteur: r.jaime),
            const SizedBox(height: 4),
            ActionReel(picCommenter, libelle: 'Commenter', compteur: r.commentaires),
            const SizedBox(height: 4),
            ActionReel(r.republie ? picRepublierActif : picRepublier, libelle: 'Republier', compteur: r.republications),
            const SizedBox(height: 4),
            const ActionReel(picPartager, libelle: 'Partager'),
            const SizedBox(height: 4),
            ActionReel(r.enregistre ? picFavoriActif : picFavori, libelle: 'Enregistrer', hauteur: 44),
            const SizedBox(height: 4),
            Touche(libelle: 'Options du Reel', child: BrainetIcon(BrainetIcons.options, taille: 24, couleur: c.texte)).alignerAGauche(18),
          ]),
        ),
      ]),
    );
  }
}

extension _Aligner on Widget {
  Widget alignerAGauche(double gauche) => Align(alignment: Alignment.centerLeft, child: Padding(padding: EdgeInsets.only(left: gauche), child: this));
}

/// Toast « Confirmation » (surface, rayon 8) sous l'en-tête.
class ConfirmationReel extends StatelessWidget {
  const ConfirmationReel(this.texte, {super.key, this.action, this.icone});
  final String texte;
  final String? action;
  final BrainetIconData? icone;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      constraints: BoxConstraints(minHeight: action == null ? 32 : 56),
      padding: EdgeInsets.fromLTRB(14, 6, action == null ? 14 : 14, 6),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
      child: Row(children: [
        if (icone != null) ...[BrainetIcon(icone!, taille: 16, couleur: c.texte), const SizedBox(width: 8)],
        Expanded(child: Text(texte, style: BrainetText.regular13.copyWith(fontSize: 14, height: 1.45, color: c.texte))),
        if (action != null)
          SizedBox(width: 66, height: 44, child: Center(child: Text(action!, style: BrainetText.semi15.copyWith(fontSize: 14, height: 1.45, color: c.texte)))),
      ]),
    );
  }
}

/// Écran Reels : force le thème sombre ; [surcouche] garde le thème de l'appelant.
class ReelsScreen extends StatelessWidget {
  const ReelsScreen({super.key, required this.lecteur, this.son = false, this.toast, this.surcouche, this.themeSurcouche});
  final Widget lecteur;
  final bool son;
  final Widget? toast, surcouche;

  /// Thème des toasts et dialogues (celui de l'application).
  final ThemeData? themeSurcouche;

  @override
  Widget build(BuildContext context) {
    final theme = themeSurcouche ?? Theme.of(context);
    final haut = MediaQuery.paddingOf(context).top;
    return Stack(children: [
      Theme(
        data: brainetTheme(Brightness.dark),
        child: ColoredBox(
          color: BrainetColors.mediaNoir,
          child: Column(children: [
            SizedBox(height: haut),
            EnTeteReels(son: son),
            Expanded(child: lecteur),
          ]),
        ),
      ),
      if (toast != null) Positioned(left: 16, right: 16, top: haut + 106, child: Theme(data: theme, child: toast!)),
      if (surcouche != null) Positioned.fill(child: Theme(data: theme, child: surcouche!)),
    ]);
  }
}

/// Dialogue centré sur lecteur atténué (« Republier »).
class DialogueReel extends StatelessWidget {
  const DialogueReel({super.key, required this.titre, required this.texte, required this.principal, this.secondaire = 'Annuler'});
  final String titre, texte, principal, secondaire;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return ColoredBox(
      color: BrainetColors.mediaNoir.withValues(alpha: 0.55),
      child: Center(
        child: Container(
          width: 342,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
          foregroundDecoration: BoxDecoration(borderRadius: BorderRadius.circular(8), border: Border.all(color: c.bordure)),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Semantics(header: true, child: Text(titre, style: BrainetText.titre17.copyWith(height: 24.7 / 17, color: c.texte))),
            const SizedBox(height: 14),
            Text(texte, style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire)),
            const SizedBox(height: 14),
            Semantics(
              button: true,
              child: Container(
                height: 48,
                decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
                foregroundDecoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: c.bordure)),
                alignment: Alignment.center,
                child: Text(secondaire, style: BrainetText.semi15.copyWith(color: c.texte)),
              ),
            ),
            const SizedBox(height: 14),
            Semantics(
              button: true,
              child: Container(
                height: 48,
                decoration: BoxDecoration(color: c.actionFond, borderRadius: BorderRadius.circular(12)),
                alignment: Alignment.center,
                child: Text(principal, style: BrainetText.semi15.copyWith(color: c.actionTexte)),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}
