// 08B — section 107 : détail d'un favori (partie de Combiné, Mémo, retrait, indisponible).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'parametres_screen.dart';

enum VueFavoriDetail { publication, partieCombine, memo, retire, retraitAnnule, indisponible }

/// 107 — Détail d'un favori (états simples).
class FavoriDetailScreen extends StatelessWidget {
  const FavoriDetailScreen({super.key, this.vue = VueFavoriDetail.partieCombine, this.image, this.avatar});
  final VueFavoriDetail vue;
  final ImageProvider? image, avatar;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget t(String s, {bool principal = false}) => texteParametre(context, s, secondaire: !principal);
    PageParametre page(List<Widget> corps) => PageParametre(titre: 'Publication', corps: corps);
    Widget media() => SizedBox(
          height: vue == VueFavoriDetail.publication ? 268 : 150,
          child: image == null ? ColoredBox(color: c.surface) : Image(image: image!, fit: BoxFit.cover),
        );
    List<Widget> publication(String meta) => [media(), t('La lumière de Porto', principal: true), t(meta)];
    switch (vue) {
      case VueFavoriDetail.publication:
        final p = PublicationVue(
          id: 'porto',
          nom: 'Claire Martin',
          pseudo: 'claire.photo',
          date: 'Il y a 2 h',
          dateLongue: '3 octobre',
          avatar: avatar,
          media: image,
          jaime: 128,
          commentaires: 12,
          republications: 24,
          enregistre: true,
        );
        return PageParametre(titre: 'Publication', hautCorps: 8, corps: [
          // Carte de 550 : les informations dépassent et sont rognées comme dans le Figma.
          ClipRect(
            child: SizedBox(
              height: 550,
              child: OverflowBox(
                alignment: Alignment.topCenter,
                maxHeight: double.infinity,
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  AuteurPublication(p: p),
                  Padding(
                    padding: const EdgeInsets.only(bottom: 16),
                    child: Stack(children: [
                      Positioned(left: 12, top: 0, bottom: 0, width: 2, child: ColoredBox(color: c.bordure)),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 24),
                        child: Text(
                          'claire.photo Ce matin, j’ai suivi la lumière dans les ruelles de Porto. Des pavés, des façades et le temps de regarder. Une ville qui se découvre à pied, sans itinéraire précis.',
                          style: BrainetText.intro16.copyWith(color: c.texte, fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)]),
                        ),
                      ),
                    ]),
                  ),
                  ClipRRect(borderRadius: BorderRadius.circular(14), child: SizedBox(height: 268, child: media())),
                  ActionsSociales(p: p),
                  SizedBox(
                    height: 64,
                    child: OverflowBox(alignment: Alignment.topCenter, minWidth: 390, maxWidth: 390, child: InformationsPublication(p: p)),
                  ),
                ]),
              ),
            ),
          ),
          const LigneParametre('Favori actif', icone: BrainetIcons.favoriCoche, precision: 'Enregistré'),
          const LigneParametre('Options …'),
        ]);
      case VueFavoriDetail.partieCombine:
        return page([
          titreParametre(context, 'Porto, au fil des ruelles'),
          const LigneParametre('Partie 1 / 3 · Publication', recherche: true),
          ...publication('@claire.photo · Favori actif'),
          const LigneParametre('Partie suivante · Mémo : Prendre le temps', recherche: true),
        ]);
      case VueFavoriDetail.memo:
        return page([
          titreParametre(context, 'Prendre le temps'),
          const LigneParametre('Mémo · @ines.crea', recherche: true),
          t('« Regarder les ruelles avant de repartir. »'),
          const LigneParametre('Favori actif · Options …', recherche: true),
        ]);
      case VueFavoriDetail.retire:
        return Stack(children: [
          Positioned.fill(child: page(publication('@claire.photo'))),
          Positioned(
            left: 16,
            top: 730,
            child: Container(
              width: 233,
              height: 64,
              padding: const EdgeInsets.fromLTRB(9, 10, 9, 10),
              decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
              child: Row(children: [
                Expanded(child: t('Retiré des favoris', principal: true)),
                const SizedBox(width: 12),
                const SizedBox(width: 88, child: BoutonParametre('Annuler')),
              ]),
            ),
          ),
        ]);
      case VueFavoriDetail.retraitAnnule:
        return page([...publication('@claire.photo · Favori actif'), t('Le contenu a été rétabli dans vos favoris.')]);
      case VueFavoriDetail.indisponible:
        return page([titreParametre(context, 'Ce contenu n’est plus disponible'), const BoutonParametre('Retirer des favoris')]);
    }
  }
}
