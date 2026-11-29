// 08B — section 103 : apparence (sombre, clair, système).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'parametres_screen.dart';

enum ThemeChoisi { sombre, clair, systeme }

enum VueApparence { principale, detail, transition, echec }

/// Miniature d'un thème (64 × 92) : en-tête et trois lignes.
class _Miniature extends StatelessWidget {
  const _Miniature(this.palette);
  final BrainetColors palette;
  @override
  Widget build(BuildContext context) => Container(
        width: 64,
        height: 92,
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(color: palette.fond, borderRadius: BorderRadius.circular(8)),
        foregroundDecoration: BoxDecoration(border: Border.all(color: BrainetColors.of(context).bordure), borderRadius: BorderRadius.circular(8)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(width: 32, height: 4, color: palette.texte),
          for (var i = 0; i < 3; i++) ...[
            const SizedBox(height: 8),
            Container(width: 48, height: 16, decoration: BoxDecoration(color: palette.bordure, borderRadius: BorderRadius.circular(4))),
          ],
        ]),
      );
}

/// Aperçus côte à côte des deux thèmes.
class _Apercus extends StatelessWidget {
  const _Apercus();
  @override
  Widget build(BuildContext context) {
    Widget carte(String t, Color fond, Color texte) => Expanded(
          child: Container(
            height: 100,
            color: fond,
            padding: const EdgeInsets.all(12),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              for (final (i, l) in [t, 'Brainet', 'Paramètres'].indexed) ...[
                if (i > 0) const SizedBox(height: 8),
                Text(l, style: BrainetText.regular14.copyWith(height: 20 / 14, color: texte)),
              ],
            ]),
          ),
        );
    return SizedBox(
      height: 116,
      child: Align(
        alignment: Alignment.topCenter,
        child: Row(children: [
          carte('Sombre', BrainetColors.sombre.surface, BrainetColors.sombre.texte),
          const SizedBox(width: 16),
          carte('Clair', BrainetColors.clair.surface, BrainetColors.clair.texte),
        ]),
      ),
    );
  }
}

/// 103 — Apparence.
class ApparenceScreen extends StatelessWidget {
  const ApparenceScreen({super.key, this.vue = VueApparence.principale, this.theme = ThemeChoisi.sombre, this.onEnregistrer, this.onChoisir});
  final ValueChanged<ThemeChoisi>? onChoisir;
  final VueApparence vue;
  final ThemeChoisi theme;
  final VoidCallback? onEnregistrer;

  static const _noms = {ThemeChoisi.sombre: 'Sombre', ThemeChoisi.clair: 'Clair', ThemeChoisi.systeme: 'Utiliser les réglages du système'};

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final choix = [for (final t in ThemeChoisi.values) ChoixParametre(_noms[t]!, choisi: t == theme)];
    switch (vue) {
      case VueApparence.principale:
        Widget carte(ThemeChoisi t) => GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: onChoisir == null ? null : () => onChoisir!(t),
              child: Container(
              height: 132,
              foregroundDecoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
              child: Row(children: [
                _Miniature(t == ThemeChoisi.clair ? BrainetColors.clair : BrainetColors.sombre),
                const SizedBox(width: 12),
                Expanded(child: Text(_noms[t]!, style: BrainetText.regular14.copyWith(color: c.texte))),
                BrainetIcon(t == theme ? BrainetIcons.cercleCoche : BrainetIcons.cercle, taille: 24, couleur: c.texte),
              ]),
            ),
            );
        return SafeArea(
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            const EnTeteParametres('Apparence'),
            Expanded(
              child: ListView(padding: const EdgeInsets.fromLTRB(16, 8, 16, 8), children: [
                for (final (i, w) in [
                  for (final t in ThemeChoisi.values) carte(t),
                  const InfoParametre('Le mode système suit l’apparence de votre téléphone.'),
                  const _Apercus(),
                ].indexed) ...[if (i > 0) const SizedBox(height: 8), w],
              ]),
            ),
            Container(
              color: c.fond,
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 22),
              child: GestureDetector(
                onTap: onEnregistrer,
                child: Container(
                  height: 52,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: c.actionFond, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
                  child: Text('Enregistrer', style: BrainetText.semi13.copyWith(color: c.actionTexte)),
                ),
              ),
            ),
          ]),
        );
      case VueApparence.detail:
        return PageParametre(titre: 'Apparence', corps: [
          titreParametre(context, 'Apparence'),
          ...choix,
          texteParametre(context, 'Le mode système suit l’apparence de votre téléphone.'),
          const _Apercus(),
        ]);
      case VueApparence.transition:
        return PageParametre(titre: 'Apparence', corps: [
          titreParametre(context, 'Aperçu de l’apparence'),
          ...squeletteParametres(context, 4),
          ChoixParametre(_noms[theme]!, choisi: true),
          texteParametre(context, 'Application de l’apparence…'),
        ]);
      case VueApparence.echec:
        return PageParametre(titre: 'Apparence', corps: [
          const InfoParametre('L’apparence n’a pas pu être enregistrée.', principal: true),
          ...choix,
          const BoutonParametre('Réessayer'),
        ]);
    }
  }
}
