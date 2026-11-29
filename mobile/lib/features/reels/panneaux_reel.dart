// Section 35 — menus, explication et signalement d'un Reel (panneau bas).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';

/// Rouge des libellés destructeurs (sombre #FF6B6B, clair #B42318).
Color _rouge(BuildContext context) =>
    Theme.of(context).brightness == Brightness.dark ? BrainetColors.rougeSombre : BrainetColors.dangerPlein;

/// Panneau bas des Reels : voile 55 %, poignée, titre 17 + fermer, contenu.
class PanneauReel extends StatelessWidget {
  const PanneauReel({super.key, required this.titre, required this.hauteur, required this.enfants, this.onFermer});
  final String titre;
  final double hauteur;
  final List<Widget> enfants;
  final VoidCallback? onFermer;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final mq = MediaQuery.of(context);
    return Stack(children: [
      Positioned.fill(top: mq.padding.top, child: ColoredBox(color: BrainetColors.mediaNoir.withValues(alpha: 0.55))),
      Positioned(
        left: 0,
        right: 0,
        bottom: 0,
        height: hauteur,
        child: Material(
          type: MaterialType.transparency,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            decoration: BoxDecoration(color: c.surface, border: Border(top: BorderSide(color: c.bordure))),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              SizedBox(
                height: 24,
                child: Align(
                  alignment: const Alignment(0, -0.17),
                  child: Container(width: 36, height: 4, decoration: BoxDecoration(color: c.texteSecondaire, borderRadius: BorderRadius.circular(2))),
                ),
              ),
              const SizedBox(height: 12),
              SizedBox(
                height: 44,
                child: Row(children: [
                  Expanded(child: Semantics(header: true, child: Text(titre, style: BrainetText.titre17.copyWith(color: c.texte)))),
                  Touche(libelle: 'Fermer', onTap: onFermer, child: BrainetIcon(BrainetIcons.fermer, taille: 24, couleur: c.texte)),
                ]),
              ),
              for (final e in enfants) ...[const SizedBox(height: 12), e],
            ]),
          ),
        ),
      ),
    ]);
  }
}

/// Ligne de menu 44 : icône 22 + libellé 14/19.6 (rouge si [danger]).
class ActionMenuReel extends StatelessWidget {
  const ActionMenuReel(this.icone, this.libelle, {super.key, this.danger = false, this.hauteur = 44, this.onTap});
  final BrainetIconData icone;
  final String libelle;
  final bool danger;
  final double hauteur;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final coul = danger ? _rouge(context) : BrainetColors.of(context).texte;
    return Semantics(
      button: true,
      child: GestureDetector(
        onTap: onTap,
        child: SizedBox(
          height: hauteur,
          child: Row(children: [
            BrainetIcon(icone, taille: 22, couleur: coul),
            const SizedBox(width: 12),
            Expanded(child: Text(libelle, style: BrainetText.regular13.copyWith(fontSize: 14, height: 1.4, color: coul))),
          ]),
        ),
      ),
    );
  }
}

/// Liste de lignes sans espacement.
class MenuReel extends StatelessWidget {
  const MenuReel(this.lignes, {super.key});
  final List<Widget> lignes;
  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: lignes);
}

/// Texte de panneau (13/18.9 ou 14/20.3).
class TexteReel extends StatelessWidget {
  const TexteReel(this.texte, {super.key, this.secondaire = true, this.taille = 13, this.gras = false, this.centre = false});
  final String texte;
  final bool secondaire, gras, centre;
  final double taille;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    var st = BrainetText.regular13.copyWith(fontSize: taille, height: 1.45, color: secondaire ? c.texteSecondaire : c.texte);
    if (gras) st = st.copyWith(fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)]);
    return Text(texte, textAlign: centre ? TextAlign.center : TextAlign.start, style: st);
  }
}

/// Bouton 48 : plein (inversé), contour ou danger.
class BoutonReel extends StatelessWidget {
  const BoutonReel(this.libelle, {super.key, this.plein = true, this.danger = false, this.onTap});
  final String libelle;
  final bool plein, danger;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final fond = danger ? BrainetColors.dangerPlein : (plein ? c.actionFond : c.surface);
    final texte = danger ? BrainetColors.mediaBlanc : (plein ? c.actionTexte : c.texte);
    return Semantics(
      button: true,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          height: 48,
          decoration: BoxDecoration(color: fond, borderRadius: BorderRadius.circular(12)),
          foregroundDecoration: plein || danger ? null : BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: c.bordure)),
          alignment: Alignment.center,
          child: Text(libelle, style: BrainetText.semi15.copyWith(color: texte)),
        ),
      ),
    );
  }
}
