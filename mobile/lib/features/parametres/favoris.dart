// 08B — section 105 : favoris (filtres, tri, contenus enregistrés, états).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'parametres_screen.dart';

/// Contenu enregistré dans les favoris.
sealed class Favori {
  const Favori();
}

/// Publication, Reel ou Combiné : couverture, titre, métadonnées.
class FavoriMedia extends Favori {
  const FavoriMedia(this.image, this.titre, this.meta, {this.onOuvrir, this.onRetirer});
  final ImageProvider? image;
  final String titre, meta;
  final VoidCallback? onOuvrir, onRetirer;
}

/// Mémo affiché en carte (extrait 22 Semi Bold).
class FavoriMemo extends Favori {
  const FavoriMemo(this.extrait, this.auteur);
  final String extrait, auteur;
}

/// Mémo affiché en ligne (vue détaillée).
class FavoriMemoLigne extends Favori {
  const FavoriMemoLigne(this.titre, this.citation, this.meta);
  final String titre, citation, meta;
}

const filtresFavoris = ['Tout', 'Publications', 'Reels', 'Combinés', 'Mémos'];

/// 105 — Favoris. [detaillee] : vue « Lecture » (couvertures 150, textes 14/20).
class FavorisScreen extends StatelessWidget {
  const FavorisScreen({
    super.key,
    this.favoris = const [],
    this.detaillee = false,
    this.recherche,
    this.filtres = true,
    this.tri,
    this.page,
    this.chargement = false,
    this.pagination = false,
    this.erreur = false,
    this.vide = false,
    this.clavier,
    this.entete = true,
    this.onReessayer,
  });
  final VoidCallback? onReessayer;
  /// Recherche, filtres et tri en tête (premier écran de la vue principale).
  final bool entete;
  final List<Favori> favoris;
  final bool detaillee;
  /// Recherche affichée (null : absente ; '' : champ vide).
  final String? recherche;
  final bool filtres;
  /// « Plus récents », « Plus anciens » (null : pas de ligne de tri).
  final String? tri;
  final String? page;
  final bool chargement, pagination, erreur, vide;
  final Widget? clavier;

  Widget _carte(BuildContext context, Favori f) {
    final c = BrainetColors.of(context);
    switch (f) {
      case FavoriMedia(:final image, :final titre, :final meta, :final onOuvrir, :final onRetirer):
        if (detaillee) {
          return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            SizedBox(height: 150, child: image == null ? ColoredBox(color: c.surface) : Image(image: image, fit: BoxFit.cover)),
            const SizedBox(height: 8),
            Text(titre, style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte)),
            const SizedBox(height: 8),
            Text(meta, style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texteSecondaire)),
          ]);
        }
        return GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onOuvrir,
          child: Container(
          height: 194,
          padding: const EdgeInsets.only(top: 8),
          foregroundDecoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            SizedBox(
              height: 132,
              child: Stack(fit: StackFit.expand, children: [
                if (image != null) Image(image: image, fit: BoxFit.cover) else ColoredBox(color: c.surface),
                Positioned(
                  top: 8,
                  right: 8,
                  child: Semantics(
                    button: true,
                    label: 'Retirer des favoris',
                    child: GestureDetector(
                    onTap: onRetirer,
                    child: Container(
                      width: 44,
                      height: 44,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
                      child: BrainetIcon(BrainetIcons.favoriCoche, taille: 24, couleur: c.texte),
                    ),
                    ),
                  ),
                ),
              ]),
            ),
            const SizedBox(height: 8),
            SizedBox(height: 17, child: Text(titre, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.semi14Serre.copyWith(height: 16.9 / 14, color: c.texte))),
            const SizedBox(height: 8),
            Text(meta, maxLines: 1, style: BrainetText.regular11.copyWith(color: c.texteSecondaire)),
          ]),
          ),
        );
      case FavoriMemo(:final extrait, :final auteur):
        return Container(
          padding: const EdgeInsets.all(16),
          color: c.surface,
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            BrainetIcon(BrainetIcons.favoriCoche, taille: 24, couleur: c.texte),
            const SizedBox(height: 12),
            Text(extrait, style: BrainetText.titre22.copyWith(height: 27.5 / 22, color: c.texte)),
            const SizedBox(height: 12),
            Text(auteur, style: BrainetText.regular12.copyWith(color: c.texteSecondaire)),
          ]),
        );
      case FavoriMemoLigne(:final titre, :final citation, :final meta):
        return LigneParametre(titre, precision: '$citation\n$meta', recherche: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget onglet(String t, bool actif) => Container(
          height: 44,
          padding: const EdgeInsets.symmetric(horizontal: 8),
          alignment: Alignment.center,
          foregroundDecoration: actif ? BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))) : null,
          child: Text(t, style: (actif ? BrainetText.semi12Auto : BrainetText.regular12).copyWith(color: actif ? c.texte : c.texteSecondaire)),
        );
    final corps = <Widget>[
      if (!detaillee && entete) ...[
        const RechercheSimple('Rechercher dans les favoris'),
        SizedBox(
          height: 48,
          child: Align(
            alignment: Alignment.topLeft,
            child: Row(children: [
              for (final (i, f) in filtresFavoris.indexed) ...[if (i > 0) const SizedBox(width: 4), onglet(f, i == 0)],
            ]),
          ),
        ),
        // Écart du Figma entre les filtres et le tri.
        const SizedBox(height: 40),
        if (tri != null) LigneParametre('Trier', precision: tri),
      ] else if (detaillee) ...[
        if (recherche != null) ChampParametre('Rechercher dans les favoris', valeur: recherche!),
        if (filtres) LigneParametre(filtresFavoris.join(' · '), recherche: true),
        if (tri != null) LigneParametre('Tri', precision: tri, recherche: true),
      ],
      if (chargement) ...squeletteParametres(context, 12, court: 240, rayon: 0),
      if (erreur) ...[titreParametre(context, 'Vos favoris n’ont pas pu être chargés'), BoutonParametre('Réessayer', onTap: onReessayer)],
      if (vide) ...[titreParametre(context, 'Aucun favori'), texteParametre(context, 'Les publications, Reels et Combinés que vous enregistrez apparaîtront ici.')],
      for (final f in favoris) _carte(context, f),
      if (pagination) ...[...squeletteParametres(context, 3, court: 240, rayon: 0), texteParametre(context, 'Chargement des favoris suivants…')],
    ];
    return PageParametre(titre: 'Favoris', hautCorps: detaillee ? 16 : 8, page: page, clavier: clavier, corps: corps);
  }
}
