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
  const EnTeteReels({super.key, this.son = false, this.flux = 0, this.onSon, this.onCamera, this.onFlux, this.live = false});
  final bool son;
  /// Troisième onglet « Live » (lives en cours) ; absent des captures Figma.
  final bool live;
  final int flux;
  final VoidCallback? onSon, onCamera;
  final ValueChanged<int>? onFlux;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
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
                style: (i == flux ? YannText.semi15.copyWith(fontSize: 13) : YannText.regular13).copyWith(color: i == flux ? c.texte : c.texteSecondaire),
              ),
            ),
          ),
        );
    return Container(
      height: 100,
      color: YannColors.mediaNoir,
      child: Column(children: [
        SizedBox(
          height: 48,
          child: Stack(children: [
            Positioned.fill(
              child: Center(child: Semantics(header: true, child: Text('Reels', style: YannText.titre20.copyWith(height: 1.21, color: c.texte)))),
            ),
            Positioned(
              right: 12,
              top: 2,
              child: Row(children: [
                Touche(libelle: son ? 'Couper le son' : 'Activer le son', onTap: onSon, child: YannIcon(son ? YannIcons.volume : YannIcons.volumeCoupe, taille: 24, couleur: c.texte)),
                Touche(libelle: 'Créer un Reel', onTap: onCamera, child: YannIcon(YannIcons.appareilPhoto, taille: 24, couleur: c.texte)),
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
              if (live) ...[
                const SizedBox(width: 22),
                Semantics(
                  button: true,
                  label: 'Live',
                  child: GestureDetector(
                    onTap: () => onFlux?.call(2),
                    child: SizedBox(
                      height: 44,
                      child: Row(children: [
                        Container(width: 7, height: 7, decoration: const BoxDecoration(color: Color(0xFFFE2C55), shape: BoxShape.circle)),
                        const SizedBox(width: 6),
                        Text('Live', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
                      ]),
                    ),
                  ),
                ),
              ],
            ]),
          ),
        ),
      ]),
    );
  }
}

/// Bouton d'action du lecteur, façon TikTok : pictogramme centré (44) et
/// compteur centré dessous (12 Semi Bold, ombre de lisibilité).
/// Écart volontaire au Figma 04 (compteur à droite), demandé par Daven le 28/11.
class ActionReel extends StatelessWidget {
  const ActionReel(this.pic, {super.key, required this.libelle, this.compteur, this.onTap});
  final YannPictogramme pic;
  final String libelle;
  final int? compteur;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      button: true,
      label: compteur == null ? libelle : '$libelle, $compteur',
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: SizedBox(
          width: 64,
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            SizedBox.square(dimension: 44, child: Center(child: Pictogramme(pic))),
            if (compteur != null)
              Text(
                formatCompteur(compteur!),
                maxLines: 1,
                textAlign: TextAlign.center,
                style: YannText.semi12Auto.copyWith(
                  color: c.texte,
                  shadows: [Shadow(color: YannColors.mediaNoir.withValues(alpha: 0.45), blurRadius: 4)],
                ),
              ),
          ]),
        ),
      ),
    );
  }
}

/// Lecteur Reels : couverture, dégradés de lisibilité, auteur, légende, actions.
class LecteurReel extends StatelessWidget {
  const LecteurReel({
    super.key,
    required this.r,
    this.pause = false,
    this.developpe = false,
    this.mien = false,
    this.tampon = false,
    this.actionsAttenuees = false,
    this.fond,
    this.onTouche,
    this.onAuteur,
    this.onSuivre,
    this.onPlus,
    this.onJaime,
    this.onCommenter,
    this.onRepublier,
    this.onEnregistrer,
    this.onPartager,
    this.onOptions,
  });
  final ReelVue r;

  /// Vidéo en lecture (sous les dégradés) à la place de la couverture.
  final Widget? fond;
  final VoidCallback? onTouche, onAuteur, onSuivre, onPlus, onJaime, onCommenter, onRepublier, onEnregistrer, onPartager, onOptions;
  final bool pause, developpe, mien;

  /// Mise en mémoire tampon : indicateur de chargement au centre.
  final bool tampon;

  /// Hors connexion : actions à 38 %.
  final bool actionsAttenuees;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final noir = YannColors.mediaNoir;
    final sec = YannText.semi12Auto.copyWith(height: 14.5 / 12, color: c.texte);
    final legende = developpe ? (r.legendeComplete ?? r.legende) : r.legende;
    return ColoredBox(
      color: noir,
      child: Stack(children: [
        if (fond != null)
          Positioned.fill(child: fond!)
        else if (r.couverture != null)
          Positioned.fill(child: Image(image: r.couverture!, fit: BoxFit.cover, alignment: Alignment.bottomCenter)),
        if (onTouche != null) Positioned.fill(child: GestureDetector(behavior: HitTestBehavior.translucent, onTap: onTouche)),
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
        if (tampon) const Positioned(left: 179, top: 222, child: SizedBox.square(dimension: 32, child: _Roue())),
        // Pause : un seul bouton, centré, verre fumé et triangle blanc (apparition douce).
        Positioned.fill(
          child: IgnorePointer(
            child: Center(
              child: AnimatedScale(
                scale: pause ? 1 : 1.35,
                duration: const Duration(milliseconds: 180),
                curve: Curves.easeOutBack,
                child: AnimatedOpacity(
                  opacity: pause ? 1 : 0,
                  duration: const Duration(milliseconds: 160),
                  child: Container(
                    width: 76,
                    height: 76,
                    decoration: BoxDecoration(
                      color: noir.withValues(alpha: 0.38),
                      shape: BoxShape.circle,
                      border: Border.all(color: Colors.white.withValues(alpha: 0.22)),
                    ),
                    alignment: Alignment.center,
                    child: const Padding(
                      padding: EdgeInsets.only(left: 5),
                      child: Icon(Icons.play_arrow_rounded, size: 50, color: Colors.white),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
        // Auteur et légende.
        Positioned(
          left: 16,
          width: 268,
          bottom: 14,
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
            GestureDetector(
              onTap: onAuteur,
              child: SizedBox(
              height: 56,
              child: Row(children: [
                AvatarYann(taille: 40, image: r.avatar, initiales: r.initiales),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Expanded(child: Text(r.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.nom14.copyWith(fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)], color: c.texte))),
                      if (r.officiel) ...[
                        const SizedBox(width: 6),
                        Semantics(label: 'Compte officiel', child: const SizedBox.square(dimension: 18, child: Center(child: Pictogramme(picBadgeOfficiel, taille: Size(17, 17))))),
                      ],
                    ]),
                    const SizedBox(height: 4),
                    Row(children: [
                      Flexible(child: Text(r.pseudo, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.regular13.copyWith(fontSize: 12, height: 1.5, color: c.texteSecondaire))),
                      const SizedBox(width: 6),
                      Text('·', style: YannText.regular13.copyWith(fontSize: 12, height: 1.5, color: c.texteSecondaire)),
                    ]),
                  ]),
                ),
              ]),
            ),
            ),
            if (!mien && r.suivi != SuiviReel.aucun) ...[
              const SizedBox(height: 6),
              GestureDetector(
                onTap: r.suivi == SuiviReel.suivre ? onSuivre : null,
                child: SizedBox(
                height: 44,
                child: Row(children: [
                  if (r.prive) ...[YannIcon(YannIcons.cadenasSimple, taille: 14, couleur: c.texte), const SizedBox(width: 6)],
                  Text(r.suivi == SuiviReel.abonne ? 'Abonné' : 'Suivre', style: sec),
                ]),
              ),
              ),
            ],
            const SizedBox(height: 6),
            Text(legende, style: YannText.regular13h189.copyWith(color: c.texte)),
            const SizedBox(height: 6),
            GestureDetector(onTap: onPlus, child: Text(developpe ? 'moins' : 'plus', style: sec)),
            const SizedBox(height: 6),
            SizedBox(
              height: 26,
              child: Row(children: [
                YannIcon(YannIcons.musique, taille: 14, couleur: c.texte),
                const SizedBox(width: 6),
                Flexible(child: Text('Son original · ${r.nom}', maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.regular11.copyWith(color: c.texte))),
              ]),
            ),
            const SizedBox(height: 6),
            Text(r.date, style: YannText.regular10.copyWith(color: c.texteSecondaire)),
          ]),
        ),
        // Actions : colonne centrée façon TikTok (icône puis compteur dessous).
        Positioned(
          right: 6,
          bottom: 14,
          width: 64,
          child: Opacity(opacity: actionsAttenuees ? 0.38 : 1, child: Column(children: [
            GestureDetector(
              onTap: !mien && r.suivi == SuiviReel.suivre ? onSuivre : onAuteur,
              child: SizedBox(
              width: 48,
              height: 52,
              child: Stack(clipBehavior: Clip.none, alignment: Alignment.topCenter, children: [
                AvatarYann(taille: 44, image: mien ? null : r.avatar, initiales: mien || r.avatar == null ? r.initiales : '', styleInitiales: YannText.regular11),
                if (!mien && r.suivi == SuiviReel.suivre)
                  Positioned(
                    top: 36,
                    child: Container(
                      width: 16,
                      height: 16,
                      decoration: BoxDecoration(color: c.texte, shape: BoxShape.circle),
                      alignment: Alignment.center,
                      child: Text('+', style: YannText.semi15.copyWith(fontSize: 13, height: 16 / 13, color: c.fond)),
                    ),
                  ),
              ]),
            ),
            ),
            const SizedBox(height: 12),
            ActionReel(r.aime ? picJaimeActif : picJaime, libelle: 'J’aime', compteur: r.jaime, onTap: onJaime),
            const SizedBox(height: 12),
            ActionReel(picCommenter, libelle: 'Commenter', compteur: r.commentaires, onTap: onCommenter),
            const SizedBox(height: 12),
            ActionReel(r.republie ? picRepublierActif : picRepublier, libelle: 'Republier', compteur: r.republications, onTap: onRepublier),
            const SizedBox(height: 12),
            ActionReel(r.enregistre ? picFavoriActif : picFavori, libelle: 'Enregistrer', onTap: onEnregistrer),
            const SizedBox(height: 12),
            ActionReel(picPartager, libelle: 'Partager', onTap: onPartager),
            const SizedBox(height: 8),
            Touche(libelle: 'Options du Reel', onTap: onOptions, child: YannIcon(YannIcons.options, taille: 24, couleur: c.texte)),
          ])),
        ),
      ]),
    );
  }
}

/// Toast « Confirmation » (surface, rayon 8) sous l'en-tête.
class ConfirmationReel extends StatelessWidget {
  const ConfirmationReel(this.texte, {super.key, this.action, this.icone});
  final String texte;
  final String? action;
  final YannIconData? icone;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Container(
      constraints: BoxConstraints(minHeight: action == null ? 32 : 56),
      padding: EdgeInsets.fromLTRB(14, 6, action == null ? 14 : 14, 6),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
      child: Row(children: [
        if (icone != null) ...[YannIcon(icone!, taille: 16, couleur: c.texte), const SizedBox(width: 8)],
        Expanded(child: Text(texte, style: YannText.regular13.copyWith(fontSize: 14, height: 1.45, color: c.texte))),
        if (action != null)
          SizedBox(width: 66, height: 44, child: Center(child: Text(action!, style: YannText.semi15.copyWith(fontSize: 14, height: 1.45, color: c.texte)))),
      ]),
    );
  }
}

/// Écran Reels : force le thème sombre ; [surcouche] garde le thème de l'appelant.
class ReelsScreen extends StatelessWidget {
  const ReelsScreen({super.key, required this.lecteur, this.son = false, this.toast, this.surcouche, this.themeSurcouche, this.bannieres = const [], this.flux = 0, this.onSon, this.onCamera, this.onFlux, this.live = false});
  final Widget lecteur;
  final bool live;
  final bool son;
  final int flux;
  final VoidCallback? onSon, onCamera;
  final ValueChanged<int>? onFlux;
  final Widget? toast, surcouche;

  /// Bannières empilées à partir de y = 156 (écart 33).
  final List<Widget> bannieres;

  /// Thème des toasts et dialogues (celui de l'application).
  final ThemeData? themeSurcouche;

  @override
  Widget build(BuildContext context) {
    final theme = themeSurcouche ?? Theme.of(context);
    final haut = MediaQuery.paddingOf(context).top;
    return Stack(children: [
      Theme(
        data: yannTheme(Brightness.dark),
        child: ColoredBox(
          color: YannColors.mediaNoir,
          child: Column(children: [
            SizedBox(height: haut),
            EnTeteReels(son: son, flux: flux, onSon: onSon, onCamera: onCamera, onFlux: onFlux, live: live),
            Expanded(child: lecteur),
          ]),
        ),
      ),
      if (toast != null) Positioned(left: 16, right: 16, top: haut + 106, child: Theme(data: theme, child: toast!)),
      if (bannieres.isNotEmpty)
        Positioned(
          left: 16,
          right: 16,
          top: haut + 112,
          child: Theme(data: theme, child: Column(children: [for (var i = 0; i < bannieres.length; i++) ...[if (i > 0) const SizedBox(height: 33), bannieres[i]]])),
        ),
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
    final c = YannColors.of(context);
    return Material(
      type: MaterialType.transparency,
      child: ColoredBox(
      color: YannColors.mediaNoir.withValues(alpha: 0.55),
      child: Align(
        alignment: Alignment.topCenter,
        child: Container(
          margin: const EdgeInsets.only(top: 248),
          width: 342,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
          foregroundDecoration: BoxDecoration(borderRadius: BorderRadius.circular(8), border: Border.all(color: c.bordure)),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Semantics(header: true, child: Text(titre, style: YannText.titre17.copyWith(height: 24.7 / 17, color: c.texte))),
            const SizedBox(height: 14),
            Text(texte, style: YannText.regular13h189.copyWith(color: c.texteSecondaire)),
            const SizedBox(height: 14),
            Semantics(
              button: true,
              child: Container(
                height: 48,
                decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
                foregroundDecoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: c.bordure)),
                alignment: Alignment.center,
                child: Text(secondaire, style: YannText.semi15.copyWith(color: c.texte)),
              ),
            ),
            const SizedBox(height: 14),
            Semantics(
              button: true,
              child: Container(
                height: 48,
                decoration: BoxDecoration(color: c.actionFond, borderRadius: BorderRadius.circular(12)),
                alignment: Alignment.center,
                child: Text(principal, style: YannText.semi15.copyWith(color: c.actionTexte)),
              ),
            ),
          ]),
        ),
      ),
      ),
    );
  }
}

class _Roue extends StatelessWidget {
  const _Roue();
  @override
  Widget build(BuildContext context) => Semantics(
        label: 'Chargement',
        child: Align(alignment: Alignment.topLeft, child: YannIcon(YannIcons.chargement, taille: 28, couleur: YannColors.of(context).texte)),
      );
}

/// Chargement initial : roue + squelette atténué.
class ChargementReel extends StatelessWidget {
  const ChargementReel({super.key});
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    Widget barre(double l, double h, double r) => Container(width: l, height: h, decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(r)));
    return ColoredBox(
      color: YannColors.mediaNoir,
      child: Stack(children: [
        const Positioned(left: 179, top: 222, child: SizedBox.square(dimension: 32, child: _Roue())),
        Positioned(
          left: 16,
          top: 494,
          width: 358,
          child: Opacity(
            opacity: 0.45,
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              barre(40, 40, 20),
              const SizedBox(width: 14),
              Column(crossAxisAlignment: CrossAxisAlignment.start, children: [barre(118, 10, 3), const SizedBox(height: 12), barre(200, 10, 3)]),
              const Spacer(),
              Column(children: [barre(24, 24, 12), const SizedBox(height: 12), barre(24, 24, 12), const SizedBox(height: 12), barre(24, 24, 12)]),
              const SizedBox(width: 36),
            ]),
          ),
        ),
      ]),
    );
  }
}

/// État plein lecteur : icône 36, titre 22, texte 14, actions 48.
class EtatReel extends StatelessWidget {
  const EtatReel({super.key, required this.icone, required this.titre, this.texte, this.principal, this.secondaire, this.onPrincipal, this.onSecondaire});
  final YannIconData icone;
  final String titre;
  final String? texte, principal, secondaire;
  final VoidCallback? onPrincipal, onSecondaire;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    Widget bouton(String t, bool plein) => Semantics(
          button: true,
          child: GestureDetector(
            onTap: plein ? onPrincipal : onSecondaire,
            child: Container(
            height: 48,
            decoration: BoxDecoration(color: plein ? c.actionFond : c.surface, borderRadius: BorderRadius.circular(12)),
            foregroundDecoration: plein ? null : BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: c.bordure)),
            alignment: Alignment.center,
            child: Text(t, style: YannText.semi15.copyWith(color: plein ? c.actionTexte : c.texte)),
          ),
          ),
        );
    return ColoredBox(
      color: YannColors.mediaNoir,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(28, 136, 28, 0),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Center(child: YannIcon(icone, taille: 36, couleur: c.texte)),
          const SizedBox(height: 20),
          Semantics(header: true, child: Text(titre, textAlign: TextAlign.center, style: YannText.titre22.copyWith(height: 31.9 / 22, color: c.texte))),
          if (texte != null) ...[
            const SizedBox(height: 20),
            Text(texte!, textAlign: TextAlign.center, style: YannText.regular13.copyWith(fontSize: 14, height: 1.45, color: c.texteSecondaire)),
          ],
          if (principal != null) ...[const SizedBox(height: 32), bouton(principal!, true)],
          if (secondaire != null) ...[const SizedBox(height: 12), bouton(secondaire!, false)],
        ]),
      ),
    );
  }
}

/// Bannière (surface, rayon 8) : icône facultative + texte 13.
class BanniereReel extends StatelessWidget {
  const BanniereReel(this.texte, {super.key, this.icone});
  final String texte;
  final YannIconData? icone;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Container(
      padding: EdgeInsets.fromLTRB(icone == null ? 14 : 12, icone == null ? 14 : 12, 12, icone == null ? 14 : 12),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
      child: Row(children: [
        if (icone != null) ...[YannIcon(icone!, taille: 18, couleur: c.texte), const SizedBox(width: 8)],
        Expanded(child: Text(texte, style: YannText.regular13h189.copyWith(color: c.texte))),
      ]),
    );
  }
}
