// 08B — section 106 : favoris vidéo (Reels, vidéos de publications et de Combinés).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'favoris.dart' show FavoriMedia;
import 'parametres_screen.dart';

/// Vidéo enregistrée (grille principale).
class VideoFavorite {
  const VideoFavorite(this.image, this.type, this.auteur);
  final ImageProvider? image;
  final String type, auteur;
}

enum VueFavorisVideo { principale, grille, liste, indisponible, aucunReel, chargement, erreur }

/// 106 — Favoris vidéo.
class FavorisVideoScreen extends StatelessWidget {
  const FavorisVideoScreen({super.key, this.vue = VueFavorisVideo.principale, this.videos = const [], this.grille = const [], this.liste, this.filtre = 'Tout · Reels · Publications vidéo'});
  final VueFavorisVideo vue;
  final List<VideoFavorite> videos;
  /// Grille détaillée : (couverture, titre sur deux ou trois lignes).
  final List<(ImageProvider?, String)> grille;
  final FavoriMedia? liste;
  final String filtre;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget favori(double r) => Container(
          width: 44,
          height: 44,
          alignment: Alignment.center,
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(r)),
          child: BrainetIcon(BrainetIcons.favoriCoche, taille: 24, couleur: c.texte),
        );
    switch (vue) {
      case VueFavorisVideo.principale:
        Widget onglet(String t, bool actif) => Container(
              height: 44,
              padding: const EdgeInsets.symmetric(horizontal: 8),
              alignment: Alignment.center,
              foregroundDecoration: actif ? BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))) : null,
              child: Text(t, style: (actif ? BrainetText.semi12Auto : BrainetText.regular12).copyWith(color: actif ? c.texte : c.texteSecondaire)),
            );
        Widget carte(VideoFavorite v) => SizedBox(
              height: 172,
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                SizedBox(
                  height: 128,
                  child: Stack(fit: StackFit.expand, children: [
                    if (v.image != null) Image(image: v.image!, fit: BoxFit.cover) else ColoredBox(color: c.surface),
                    Positioned(top: 4, right: 4, child: favori(4)),
                    Positioned(left: 8, bottom: 8, child: Text('[DURÉE]', style: BrainetText.regular11.copyWith(color: BrainetColors.mediaBlanc))),
                  ]),
                ),
                const SizedBox(height: 8),
                Text(v.type, maxLines: 1, style: BrainetText.semi12Auto.copyWith(color: c.texte)),
                const SizedBox(height: 8),
                Text(v.auteur, maxLines: 1, style: BrainetText.regular11.copyWith(color: c.texteSecondaire)),
              ]),
            );
        return PageParametre(titre: 'Favoris vidéo', hautCorps: 8, corps: [
          const RechercheSimple('Rechercher une vidéo'),
          SizedBox(
            height: 96,
            child: Wrap(spacing: 4, runSpacing: 4, children: [
              for (final (i, f) in ['Toutes les vidéos', 'Reels', 'Vidéos de publications', 'Vidéos de Combinés'].indexed) onglet(f, i == 0),
            ]),
          ),
          Column(children: [
            for (var r = 0; r < videos.length; r += 2) ...[
              if (r > 0) const SizedBox(height: 12),
              Row(children: [
                Expanded(child: carte(videos[r])),
                const SizedBox(width: 12),
                Expanded(child: r + 1 < videos.length ? carte(videos[r + 1]) : const SizedBox()),
              ]),
            ],
          ]),
          const LigneParametre('Vidéo indisponible', icone: BrainetIcons.videoBarree, precision: 'Contenu privé ou supprimé'),
        ]);
      case VueFavorisVideo.grille:
        Widget carte((ImageProvider?, String) g) => Container(
              color: c.fond,
              padding: const EdgeInsets.all(8),
              child: Container(
                padding: const EdgeInsets.only(top: 8, bottom: 8),
                foregroundDecoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  SizedBox(
                    height: 132,
                    child: Stack(fit: StackFit.expand, children: [
                      if (g.$1 != null) Image(image: g.$1!, fit: BoxFit.cover) else ColoredBox(color: c.surface),
                      Positioned(top: 8, right: 8, child: favori(8)),
                    ]),
                  ),
                  const SizedBox(height: 8),
                  Text(g.$2, style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte)),
                  const SizedBox(height: 8),
                  Text('Favori actif · …', style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte)),
                ]),
              ),
            );
        return PageParametre(titre: 'Favoris vidéo', corps: [
          LigneParametre(filtre, recherche: true),
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            for (final (i, g) in grille.indexed) ...[if (i > 0) const SizedBox(width: 16), Expanded(child: carte(g))],
          ]),
        ]);
      case VueFavorisVideo.liste:
        final l = liste!;
        return PageParametre(titre: 'Favoris vidéo', corps: [
          LigneParametre(filtre, recherche: true),
          Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            SizedBox(height: 150, child: l.image == null ? ColoredBox(color: c.surface) : Image(image: l.image!, fit: BoxFit.cover)),
            const SizedBox(height: 8),
            texteParametre(context, l.titre, secondaire: false),
            const SizedBox(height: 8),
            texteParametre(context, l.meta),
          ]),
        ]);
      case VueFavorisVideo.indisponible:
        return PageParametre(titre: 'Favoris vidéo', corps: [
          LigneParametre(filtre, recherche: true),
          titreParametre(context, 'Ce contenu n’est plus disponible'),
          const BoutonParametre('Retirer des favoris'),
        ]);
      case VueFavorisVideo.aucunReel:
        return PageParametre(titre: 'Favoris vidéo', corps: [
          const LigneParametre('Reels · Sélectionné', recherche: true),
          titreParametre(context, 'Aucun Reel enregistré'),
          texteParametre(context, 'Vos Reels favoris apparaîtront ici.'),
        ]);
      case VueFavorisVideo.chargement:
        return PageParametre(titre: 'Favoris vidéo', corps: squeletteParametres(context, 12, court: 240, rayon: 0));
      case VueFavorisVideo.erreur:
        return PageParametre(titre: 'Favoris vidéo', corps: [titreParametre(context, 'Les vidéos favorites n’ont pas pu être chargées'), const BoutonParametre('Réessayer')]);
    }
  }
}
