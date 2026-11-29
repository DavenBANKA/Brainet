// Kit social du Figma (01 — Design System › Brainet/Social/…) : en-tête du fil,
// Moments, publication (auteur, texte introductif, média, actions sociales,
// informations), squelette, états vide / erreur, menus flottants, panneaux,
// confirmations, barre de navigation inférieure. Mesures relevées dans 03A.
import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'icons.dart';
import 'pictos.dart';
import 'tokens.dart';

const symboleBrainet = 'assets/Logo abstrait blanc sur fond transparent.png';

List<Widget> _gap(double g, Iterable<Widget?> w) {
  final l = w.whereType<Widget>().toList();
  return [for (var i = 0; i < l.length; i++) ...[if (i > 0) SizedBox(width: g, height: g), l[i]]];
}

/// Zone tactile 44 × 44 centrant un enfant.
class Touche extends StatelessWidget {
  const Touche({super.key, required this.libelle, required this.child, this.onTap, this.taille = 44});
  final String libelle;
  final Widget child;
  final VoidCallback? onTap;
  final double taille;
  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: libelle,
        excludeSemantics: true,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap,
          child: SizedBox.square(dimension: taille, child: Center(child: child)),
        ),
      );
}

/// Avatar rond : photo ou initiales, bord 1 (ou [bord]).
class AvatarBrainet extends StatelessWidget {
  const AvatarBrainet({super.key, required this.taille, this.image, this.initiales = '', this.styleInitiales, this.bord, this.epaisseurBord = 1});
  final double taille;
  final ImageProvider? image;
  final String initiales;
  final TextStyle? styleInitiales;
  final Color? bord;
  final double epaisseurBord;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      width: taille,
      height: taille,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: c.surface,
        image: image == null ? null : DecorationImage(image: image!, fit: BoxFit.cover),
      ),
      foregroundDecoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: bord ?? c.bordure, width: epaisseurBord)),
      alignment: Alignment.center,
      child: image == null
          ? Text(initiales, maxLines: 1, style: (styleInitiales ?? BrainetText.medium13).copyWith(color: c.texte))
          : null,
    );
  }
}

// ——————————————————————————— En-tête du fil ———————————————————————————

/// « Brainet/Social/En-tête du fil » (56) : Créer · logo (menu Brainet) · Notifications, Paramètres, Informations.
class EnTeteFil extends StatelessWidget {
  const EnTeteFil({super.key, this.onCreer, this.onBrainet, this.onNotifications, this.onParametres, this.onInformations});
  final VoidCallback? onCreer, onBrainet, onNotifications, onParametres, onInformations;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return SizedBox(
      height: BrainetSize.enTete,
      child: Stack(
        children: [
          Positioned(left: 0, top: 6, child: Touche(libelle: 'Créer', onTap: onCreer, child: const Pictogramme(picPlus))),
          Positioned(
            left: 0,
            right: 0,
            top: 6,
            child: Center(
              child: Touche(
                libelle: 'Menu Brainet',
                onTap: onBrainet,
                taille: 44,
                child: OverflowBox(
                  maxWidth: 54,
                  maxHeight: 40,
                  child: SizedBox(
                    width: 54,
                    height: 40,
                    child: Image.asset(symboleBrainet, fit: BoxFit.cover, color: c.texte, colorBlendMode: BlendMode.srcIn),
                  ),
                ),
              ),
            ),
          ),
          Positioned(
            right: 0,
            top: 6,
            child: Row(children: [
              Touche(libelle: 'Notifications', onTap: onNotifications, child: const Pictogramme(picCloche)),
              Touche(libelle: 'Paramètres', onTap: onParametres, child: const Pictogramme(picReglages)),
              Touche(libelle: 'Informations', onTap: onInformations, child: const Pictogramme(picInfo)),
            ]),
          ),
        ],
      ),
    );
  }
}

// ——————————————————————————— Moments ———————————————————————————

@immutable
class MomentApercu {
  const MomentApercu({required this.nom, this.image, this.initiales = '', this.vu = false, this.personnel = false});
  final String nom;
  final ImageProvider? image;
  final String initiales;
  final bool vu;
  final bool personnel;
}

/// « Brainet/Social/Moments » (100) : défilement horizontal, contours de 60.
class BarreMoments extends StatelessWidget {
  const BarreMoments({super.key, required this.moments, this.onOuvrir, this.onAjouter});
  final List<MomentApercu> moments;
  final ValueChanged<int>? onOuvrir;
  final VoidCallback? onAjouter;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return SizedBox(
      height: 100,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.fromLTRB(16, 6, 16, 0),
        itemCount: moments.length,
        separatorBuilder: (_, _) => const SizedBox(width: 16),
        itemBuilder: (context, i) {
          final m = moments[i];
          return Semantics(
            button: true,
            label: m.personnel ? 'Votre Moment' : 'Moment de ${m.nom}',
            excludeSemantics: true,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () => m.personnel && onAjouter != null ? onAjouter!() : onOuvrir?.call(i),
              child: SizedBox(
                width: 72,
                child: Column(
                  children: [
                    SizedBox.square(
                      dimension: 60,
                      child: Stack(
                        clipBehavior: Clip.none,
                        children: [
                          Container(
                            width: 60,
                            height: 60,
                            padding: const EdgeInsets.all(3),
                            decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: m.vu ? c.bordure : c.texte)),
                            child: AvatarBrainet(taille: 52, image: m.image, initiales: m.initiales),
                          ),
                          if (m.personnel)
                            Positioned(
                              left: 39,
                              top: 39,
                              child: Container(
                                width: 20,
                                height: 20,
                                decoration: BoxDecoration(color: c.actionFond, shape: BoxShape.circle),
                                foregroundDecoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: c.bordure, width: 2)),
                                alignment: Alignment.center,
                                child: Text('+', style: BrainetText.plus16.copyWith(color: c.actionTexte, height: 1)),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 5),
                    Text(
                      m.personnel ? 'Votre Moment' : m.nom,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      textAlign: TextAlign.center,
                      style: BrainetText.moment10.copyWith(color: c.texte),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

// ——————————————————————————— Publication ———————————————————————————

enum FormatPublication { photo, texte, carrousel, video, combine }

enum EtatVideo { lecture, chargement, indisponible }

/// Données affichées par une carte de publication.
@immutable
class PublicationVue {
  const PublicationVue({
    required this.id,
    required this.nom,
    required this.pseudo,
    required this.date,
    this.format = FormatPublication.photo,
    this.avatar,
    this.initiales = '',
    this.officiel = false,
    this.texte = '',
    this.titre = '',
    this.media,
    this.medias = const [],
    this.mediaPleineLargeur = false,
    this.etatVideo = EtatVideo.lecture,
    this.sonActif = false,
    this.surtitre = '',
    this.sousTitre = '',
    this.legende = '',
    this.jaime = 0,
    this.commentaires = 0,
    this.republications = 0,
    this.aime = false,
    this.republie = false,
    this.enregistre = false,
    this.dateLongue = '',
    this.traduisible = true,
    this.source,
    this.introGras = false,
  });

  /// Communautés : texte introductif en Semi Bold, jusqu'à 3 lignes.
  final bool introGras;
  final String id, nom, pseudo, date, initiales, texte, dateLongue;
  final FormatPublication format;
  final bool officiel;
  /// Format texte : titre (20 Semi Bold) ; Combiné : titre de l'aperçu.
  final String titre;
  final ImageProvider? avatar;
  final ImageProvider? media;
  /// Carrousel : toutes les images (la première est [media]).
  final List<ImageProvider> medias;
  final bool mediaPleineLargeur;
  final EtatVideo etatVideo;
  final bool sonActif;
  /// Combiné : « Combiné · 3 parties · … » et « À suivre · … ».
  final String surtitre, sousTitre;
  /// Légende sous les actions (« pseudo texte »), formats texte et Combiné.
  final String legende;
  final int jaime, commentaires, republications;
  final bool aime, republie, enregistre, traduisible;
  /// Données d'origine (API) pour ouvrir le détail.
  final Object? source;

  PublicationVue copie({bool? aime, bool? republie, bool? enregistre, int? jaime, int? republications, bool? sonActif, int? commentaires}) => PublicationVue(
        id: id,
        nom: nom,
        pseudo: pseudo,
        date: date,
        format: format,
        avatar: avatar,
        initiales: initiales,
        officiel: officiel,
        texte: texte,
        titre: titre,
        media: media,
        medias: medias,
        mediaPleineLargeur: mediaPleineLargeur,
        etatVideo: etatVideo,
        sonActif: sonActif ?? this.sonActif,
        surtitre: surtitre,
        sousTitre: sousTitre,
        legende: legende,
        jaime: jaime ?? this.jaime,
        commentaires: commentaires ?? this.commentaires,
        republications: republications ?? this.republications,
        aime: aime ?? this.aime,
        republie: republie ?? this.republie,
        enregistre: enregistre ?? this.enregistre,
        dateLongue: dateLongue,
        traduisible: traduisible,
        source: source,
        introGras: introGras,
      );
}

/// Bouton « Options de publication » : trois points de 1,6 alignés sur le nom.
/// « ··· » du Figma (boîte de 44) : trois points de 1,6 en haut de la boîte.
class TroisPoints extends StatelessWidget {
  const TroisPoints({super.key, required this.couleur});
  final Color couleur;
  @override
  Widget build(BuildContext context) => CustomPaint(painter: _TroisPoints(couleur), size: const Size.square(44));
}

class _TroisPoints extends CustomPainter {
  _TroisPoints(this.couleur);
  final Color couleur;
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()..color = couleur;
    for (final x in [10.6, 21.5, 32.4]) {
      canvas.drawCircle(Offset(x, 10.8), 0.8, p);
    }
  }

  @override
  bool shouldRepaint(_TroisPoints old) => old.couleur != couleur;
}

/// « Auteur » (72) : avatar 40 · nom 14 · pseudo · date · options.
class AuteurPublication extends StatelessWidget {
  const AuteurPublication({super.key, required this.p, this.onAuteur, this.onOptions, this.optionsOuvertes = false});
  final PublicationVue p;
  final VoidCallback? onAuteur, onOptions;
  /// Menu d'options ouvert : bouton sur fond surface (cercle de 44).
  final bool optionsOuvertes;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final meta = BrainetText.meta12.copyWith(color: c.texteSecondaire);
    return SizedBox(
      height: 72,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            GestureDetector(
              onTap: onAuteur,
              child: Padding(padding: const EdgeInsets.only(top: 4), child: AvatarBrainet(taille: 40, image: p.avatar, initiales: p.initiales)),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: onAuteur,
                child: Padding(
                  padding: const EdgeInsets.only(top: 3),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(children: [
                        Flexible(child: Text(p.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.nom14.copyWith(color: c.texte))),
                        if (p.officiel) ...[
                          const SizedBox(width: 6),
                          Semantics(
                            label: 'Compte officiel',
                            child: const SizedBox.square(dimension: 18, child: Center(child: Pictogramme(picBadgeOfficiel, taille: Size(14, 14)))),
                          ),
                        ],
                      ]),
                      const SizedBox(height: 4),
                      Row(children: [
                        Flexible(child: Text('@${p.pseudo}', maxLines: 1, overflow: TextOverflow.ellipsis, style: meta)),
                        const SizedBox(width: 6),
                        Text('·', style: meta),
                        const SizedBox(width: 6),
                        Text(p.date, style: meta),
                      ]),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 12),
            Padding(
              padding: const EdgeInsets.only(top: 2),
              child: Semantics(
                button: true,
                label: 'Options de publication',
                excludeSemantics: true,
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: onOptions,
                  child: Container(
                    width: 44,
                    height: 44,
                    decoration: optionsOuvertes ? BoxDecoration(color: c.surface, shape: BoxShape.circle) : null,
                    child: CustomPaint(painter: _TroisPoints(c.texte)),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Texte limité à [lignes] lignes, terminé par « … plus » (gris) s'il déborde.
class TexteRepliable extends StatelessWidget {
  const TexteRepliable(this.texte, {super.key, required this.style, required this.couleurPlus, this.lignes = 2, this.onPlus});
  final String texte;
  final TextStyle style;
  final Color couleurPlus;
  final int lignes;
  final VoidCallback? onPlus;
  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, box) {
        final dir = Directionality.of(context);
        final scale = MediaQuery.textScalerOf(context);
        bool tient(String s, {bool plus = false}) {
          final tp = TextPainter(
            text: TextSpan(style: style, children: [TextSpan(text: s), if (plus) const TextSpan(text: '… plus')]),
            textDirection: dir,
            textScaler: scale,
            maxLines: lignes,
          )..layout(maxWidth: box.maxWidth);
          return !tp.didExceedMaxLines;
        }

        if (tient(texte)) return Text(texte, style: style);
        var bas = 0, haut = texte.length;
        while (bas < haut) {
          final m = (bas + haut + 1) ~/ 2;
          if (tient(texte.substring(0, m).trimRight(), plus: true)) {
            bas = m;
          } else {
            haut = m - 1;
          }
        }
        var coupe = texte.substring(0, bas);
        final espace = coupe.lastIndexOf(' ');
        if (espace > 0 && bas < texte.length && texte[bas] != ' ') coupe = coupe.substring(0, espace);
        coupe = coupe.trimRight().replaceAll(RegExp(r'[\s,;:.…]+$'), '');
        return GestureDetector(
          onTap: onPlus,
          child: Text.rich(
            TextSpan(style: style, children: [
              TextSpan(text: '$coupe…'),
              TextSpan(text: ' plus', style: TextStyle(color: couleurPlus)),
            ]),
            maxLines: lignes,
          ),
        );
      });
}

/// « Texte introductif » : repère éditorial de 2 à gauche, 16/24, deux lignes.
class TexteIntroductif extends StatelessWidget {
  const TexteIntroductif(this.texte, {super.key, this.onPlus, this.gras = false});
  final String texte;
  final VoidCallback? onPlus;
  final bool gras;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Stack(
        children: [
          Positioned(left: 12, top: 0, bottom: 0, width: 2, child: ColoredBox(color: c.bordure)),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: TexteRepliable(
              texte,
              style: gras ? BrainetText.intro16.copyWith(color: c.texte, fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)]) : BrainetText.intro16.copyWith(color: c.texte),
              lignes: gras ? 3 : 2,
              couleurPlus: c.texteSecondaire,
              onPlus: onPlus,
            ),
          ),
        ],
      ),
    );
  }
}

/// Média d'une publication : encart 358 × 268 rayon 14, ou pleine largeur 390 × 292.
class MediaPublication extends StatelessWidget {
  const MediaPublication({super.key, required this.image, this.pleineLargeur = false, this.onTap});
  final ImageProvider? image;
  final bool pleineLargeur;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final contenu = Container(
      height: pleineLargeur ? 292 : 268,
      decoration: BoxDecoration(
        color: c.surface,
        borderRadius: pleineLargeur ? null : BorderRadius.circular(14),
        image: image == null ? null : DecorationImage(image: image!, fit: BoxFit.cover),
      ),
    );
    return GestureDetector(
      onTap: onTap,
      child: Padding(padding: EdgeInsets.symmetric(horizontal: pleineLargeur ? 0 : 16), child: contenu),
    );
  }
}

/// « Actions sociales » (44) : J'aime, Commenter, Republier, Partager · Enregistrer.
class ActionsSociales extends StatelessWidget {
  const ActionsSociales({super.key, required this.p, this.onJaime, this.onCommenter, this.onRepublier, this.onPartager, this.onEnregistrer});
  final PublicationVue p;
  final VoidCallback? onJaime, onCommenter, onRepublier, onPartager, onEnregistrer;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final compteur = BrainetText.medium13.copyWith(color: c.texte);
    Widget action(String libelle, BrainetPictogramme pic, int? n, VoidCallback? onTap) => Semantics(
          button: true,
          label: n == null ? libelle : '$libelle, $n',
          excludeSemantics: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onTap,
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              SizedBox.square(dimension: 44, child: Center(child: Pictogramme(pic))),
              if (n != null) ...[const SizedBox(width: 4), Text(formatCompteur(n), style: compteur)],
            ]),
          ),
        );
    return SizedBox(
      height: 44,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8),
        child: Row(children: [
          ..._gap(8, [
            action(p.aime ? 'Je n’aime plus' : 'J’aime', p.aime ? picJaimeActif : picJaime, p.jaime, onJaime),
            action('Commenter', picCommenter, p.commentaires, onCommenter),
            action(p.republie ? 'Annuler la republication' : 'Republier', p.republie ? picRepublierActif : picRepublier, p.republications, onRepublier),
            action('Partager', picPartager, null, onPartager),
          ]),
          const Spacer(),
          action(p.enregistre ? 'Retirer des favoris' : 'Enregistrer', p.enregistre ? picFavoriActif : picFavori, null, onEnregistrer),
        ]),
      ),
    );
  }
}

/// 1 234 → « 1,2 k », comme le web.
String formatCompteur(int n) {
  if (n < 1000) return '$n';
  if (n < 1000000) {
    final v = n / 1000;
    return '${v >= 100 ? v.round() : (v * 10).floor() / 10} k'.replaceAll('.', ',').replaceAll(',0 k', ' k');
  }
  final v = n / 1000000;
  return '${(v * 10).floor() / 10} M'.replaceAll('.', ',').replaceAll(',0 M', ' M');
}

/// « Informations utiles » : commentaires, date · traduction.
class InformationsPublication extends StatelessWidget {
  const InformationsPublication({super.key, required this.p, this.onCommentaires, this.onTraduire});
  final PublicationVue p;
  final VoidCallback? onCommentaires, onTraduire;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 2, 24, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          GestureDetector(
            onTap: onCommentaires,
            child: Text(
              p.commentaires == 0
                  ? 'Aucun commentaire'
                  : p.commentaires == 1
                      ? 'Voir le commentaire'
                      : 'Voir les ${p.commentaires} commentaires',
              style: BrainetText.meta12.copyWith(color: c.texteSecondaire),
            ),
          ),
          const SizedBox(height: 6),
          GestureDetector(
            onTap: onTraduire,
            child: Text(
              [p.dateLongue, if (p.traduisible) 'Voir la traduction'].where((e) => e.isNotEmpty).join(' · '),
              style: BrainetText.info11.copyWith(color: c.texteSecondaire),
            ),
          ),
        ],
      ),
    );
  }
}

/// Format texte : titre 20 Semi Bold + paragraphes 15/22,5 (trois lignes, « … plus »).
class ContenuTextuel extends StatelessWidget {
  const ContenuTextuel({super.key, required this.titre, required this.texte, this.onPlus});
  final String titre, texte;
  final VoidCallback? onPlus;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final paragraphes = texte.split(RegExp(r'\n\s*\n')).map((e) => e.trim()).where((e) => e.isNotEmpty).toList();
    final style = BrainetText.texte15.copyWith(color: c.texte);
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (titre.isNotEmpty) Text(titre, style: BrainetText.titre20.copyWith(color: c.texte)),
          for (final para in paragraphes) ...[
            const SizedBox(height: 14),
            TexteRepliable(para, style: style, couleurPlus: c.texteSecondaire, lignes: 3, onPlus: onPlus),
          ],
        ],
      ),
    );
  }
}

/// Carrousel : image 358 × 268 (rayon 14), compteur « 1/4 », points de position.
class MediaCarrousel extends StatefulWidget {
  const MediaCarrousel({super.key, required this.images, this.onTap});
  final List<ImageProvider> images;
  final VoidCallback? onTap;
  @override
  State<MediaCarrousel> createState() => _MediaCarrouselState();
}

class _MediaCarrouselState extends State<MediaCarrousel> {
  int index = 0;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final n = widget.images.length;
    return Column(children: [
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: SizedBox(
          height: 268,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(14),
            child: Stack(children: [
              PageView.builder(
                itemCount: n,
                onPageChanged: (i) => setState(() => index = i),
                itemBuilder: (_, i) => GestureDetector(
                  onTap: widget.onTap,
                  child: Container(
                    decoration: BoxDecoration(color: c.surface, image: DecorationImage(image: widget.images[i], fit: BoxFit.cover)),
                  ),
                ),
              ),
              Positioned(
                top: 12,
                right: 12,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(color: BrainetColors.mediaNoir, borderRadius: BorderRadius.circular(8)),
                  child: Text('${index + 1}/$n', style: BrainetText.petit12.copyWith(color: BrainetColors.mediaBlanc)),
                ),
              ),
            ]),
          ),
        ),
      ),
      SizedBox(
        height: 18,
        child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
          for (var i = 0; i < n; i++) ...[
            if (i > 0) const SizedBox(width: 5),
            Container(width: 5, height: 5, decoration: BoxDecoration(shape: BoxShape.circle, color: i == index ? c.texte : c.bordure)),
          ],
        ]),
      ),
    ]);
  }
}

/// Vidéo paysage 16:9 (358 × 201,4, rayon 14) : couverture, commande centrale, son.
class MediaVideo extends StatelessWidget {
  const MediaVideo({super.key, this.couverture, this.etat = EtatVideo.lecture, this.sonActif = false, this.onTap, this.onSon});
  final ImageProvider? couverture;
  final EtatVideo etat;
  final bool sonActif;
  final VoidCallback? onTap, onSon;
  @override
  Widget build(BuildContext context) {
    Widget rond(Widget enfant) => Container(
          width: 44,
          height: 44,
          decoration: const BoxDecoration(color: BrainetColors.mediaNoir, shape: BoxShape.circle),
          alignment: Alignment.center,
          child: enfant,
        );
    final message = switch (etat) {
      EtatVideo.chargement => 'Chargement de la vidéo…',
      EtatVideo.indisponible => 'Cette vidéo est indisponible.',
      EtatVideo.lecture => null,
    };
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: GestureDetector(
        onTap: etat == EtatVideo.lecture ? onTap : null,
        child: Container(
          height: 201.4,
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: BrainetColors.mediaSecondaire,
            borderRadius: BorderRadius.circular(14),
            image: etat == EtatVideo.lecture && couverture != null ? DecorationImage(image: couverture!, fit: BoxFit.cover) : null,
          ),
          child: Stack(children: [
            Center(
              child: Semantics(
                liveRegion: message != null,
                label: message ?? 'Mettre en pause',
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  rond(Pictogramme(
                    switch (etat) {
                      EtatVideo.lecture => picPause,
                      EtatVideo.chargement => picChargementVideo,
                      EtatVideo.indisponible => picVideoIndisponible,
                    },
                    couleur: BrainetColors.mediaBlanc,
                  )),
                  if (message != null) ...[
                    const SizedBox(height: 8),
                    Text(message, textAlign: TextAlign.center, style: BrainetText.regular13.copyWith(color: BrainetColors.mediaBlanc)),
                  ],
                ]),
              ),
            ),
            if (etat == EtatVideo.lecture)
              Positioned(
                right: 12,
                bottom: 12,
                child: Touche(
                  libelle: sonActif ? 'Couper le son' : 'Activer le son',
                  onTap: onSon,
                  child: rond(sonActif
                      ? BrainetIcon(BrainetIcons.volume, taille: 23, couleur: BrainetColors.mediaBlanc)
                      : const Pictogramme(picSonCoupe, couleur: BrainetColors.mediaBlanc)),
                ),
              ),
          ]),
        ),
      ),
    );
  }
}

/// Combiné : image pleine largeur 390 × 230 puis aperçu (surtitre, titre, suite, bouton).
class ApercuCombine extends StatelessWidget {
  const ApercuCombine({super.key, required this.p, this.onOuvrir});
  final PublicationVue p;
  final VoidCallback? onOuvrir;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      GestureDetector(
        onTap: onOuvrir,
        child: Container(
          height: 230,
          decoration: BoxDecoration(color: c.surface, image: p.media == null ? null : DecorationImage(image: p.media!, fit: BoxFit.cover)),
        ),
      ),
      Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          if (p.surtitre.isNotEmpty) Text(p.surtitre, style: BrainetText.onglet11.copyWith(color: c.texteSecondaire)),
          const SizedBox(height: 8),
          Text(p.titre, style: BrainetText.titre20.copyWith(color: c.texte)),
          if (p.sousTitre.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(p.sousTitre, style: BrainetText.petit12.copyWith(color: c.texteSecondaire)),
          ],
          const SizedBox(height: 8),
          BoutonPlein('Ouvrir le Combiné', onTap: onOuvrir),
        ]),
      ),
    ]);
  }
}

/// « Légende et informations » (formats texte et Combiné) : 13 et 10, marge 16.
class LegendeInformations extends StatelessWidget {
  const LegendeInformations({super.key, required this.p, this.onCommentaires});
  final PublicationVue p;
  final VoidCallback? onCommentaires;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 2, 16, 12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (p.legende.isNotEmpty) ...[
          Text.rich(
            TextSpan(children: [
              TextSpan(text: p.pseudo, style: BrainetText.semi13.copyWith(color: c.texte)),
              TextSpan(text: ' ${p.legende}'),
            ]),
            style: BrainetText.regular13.copyWith(color: c.texte),
          ),
          const SizedBox(height: 6),
        ],
        GestureDetector(
          onTap: onCommentaires,
          child: Text(
            p.commentaires == 0 ? 'Aucun commentaire' : (p.commentaires == 1 ? 'Voir le commentaire' : 'Voir les ${p.commentaires} commentaires'),
            style: BrainetText.regular13.copyWith(color: c.texteSecondaire),
          ),
        ),
        const SizedBox(height: 6),
        Text(
          [p.dateLongue, if (p.traduisible) 'Voir la traduction'].where((e) => e.isNotEmpty).join(' · '),
          style: BrainetText.moment10.copyWith(color: c.texteSecondaire),
        ),
      ]),
    );
  }
}

/// « Brainet/Social/Publication » — photo, texte, carrousel, vidéo, Combiné.
class CartePublication extends StatelessWidget {
  const CartePublication({
    super.key,
    required this.p,
    this.separateur = false,
    this.optionsOuvertes = false,
    this.onAuteur,
    this.onOptions,
    this.onOuvrir,
    this.onMedia,
    this.onSon,
    this.onJaime,
    this.onCommenter,
    this.onRepublier,
    this.onPartager,
    this.onEnregistrer,
  });
  final PublicationVue p;
  /// Filet de 1 sous la publication (liste du fil sans Moments).
  final bool separateur;
  final bool optionsOuvertes;
  final VoidCallback? onAuteur, onOptions, onOuvrir, onMedia, onSon, onJaime, onCommenter, onRepublier, onPartager, onEnregistrer;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final compact = p.format == FormatPublication.texte || p.format == FormatPublication.combine;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        AuteurPublication(p: p, onAuteur: onAuteur, onOptions: onOptions, optionsOuvertes: optionsOuvertes),
        if (p.format == FormatPublication.texte)
          ContenuTextuel(titre: p.titre, texte: p.texte, onPlus: onOuvrir)
        else if (p.format != FormatPublication.combine && p.texte.isNotEmpty)
          TexteIntroductif(p.texte, onPlus: onOuvrir, gras: p.introGras),
        switch (p.format) {
          FormatPublication.photo when p.media != null || p.mediaPleineLargeur =>
            MediaPublication(image: p.media, pleineLargeur: p.mediaPleineLargeur, onTap: onMedia),
          FormatPublication.carrousel => MediaCarrousel(images: p.medias.isEmpty && p.media != null ? [p.media!] : p.medias, onTap: onMedia),
          FormatPublication.video => MediaVideo(couverture: p.media, etat: p.etatVideo, sonActif: p.sonActif, onTap: onMedia, onSon: onSon),
          FormatPublication.combine => ApercuCombine(p: p, onOuvrir: onOuvrir),
          _ => const SizedBox.shrink(),
        },
        ActionsSociales(
          p: p,
          onJaime: onJaime,
          onCommenter: onCommenter,
          onRepublier: onRepublier,
          onPartager: onPartager,
          onEnregistrer: onEnregistrer,
        ),
        if (compact) LegendeInformations(p: p, onCommentaires: onCommenter) else InformationsPublication(p: p, onCommentaires: onCommenter),
        if (separateur) Container(height: 1, color: c.bordure),
      ],
    );
  }
}

/// Menu « Options de la publication » (280, rayon 12, lignes de 48, « Signaler » en rouge).
class MenuOptionsPublication extends StatelessWidget {
  const MenuOptionsPublication({super.key, this.enregistree = false, this.onEnregistrer, this.onPartager, this.onCopier, this.onMasquer, this.onSignaler});
  final bool enregistree;
  final VoidCallback? onEnregistrer, onPartager, onCopier, onMasquer, onSignaler;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget ligne(String libelle, Widget icone, VoidCallback? onTap, {Color? couleur}) => Semantics(
          button: true,
          label: libelle,
          excludeSemantics: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onTap,
            child: SizedBox(
              height: 48,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Row(children: [
                  SizedBox.square(dimension: 20, child: icone),
                  const SizedBox(width: 12),
                  Expanded(child: Text(libelle, style: BrainetText.regular15.copyWith(color: couleur ?? c.texte))),
                ]),
              ),
            ),
          ),
        );
    return Container(
      width: 280,
      padding: const EdgeInsets.only(top: 8, bottom: 8),
      decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        ligne(enregistree ? 'Retirer des favoris' : 'Enregistrer', Pictogramme(enregistree ? picFavoriActif : picFavori), onEnregistrer),
        ligne('Partager', BrainetIcon(BrainetIcons.envoyer, taille: 20, couleur: c.texte), onPartager),
        ligne('Copier le lien', BrainetIcon(BrainetIcons.lien, taille: 20, couleur: c.texte), onCopier),
        Container(height: 1, color: c.bordure),
        ligne('Masquer cette publication', BrainetIcon(BrainetIcons.oeilBarre, taille: 20, couleur: c.texte), onMasquer),
        ligne('Signaler', BrainetIcon(BrainetIcons.drapeau, taille: 20, couleur: c.danger), onSignaler, couleur: c.danger),
      ]),
    );
  }
}

// ——————————————————————————— Squelette, vide, erreur ———————————————————————————

/// « Chargement du fil ».
class SqueletteFil extends StatelessWidget {
  const SqueletteFil({super.key});
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget barre(double l, double h) => Container(width: l, height: h, color: c.surface);
    return Semantics(
      label: 'Chargement du fil',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(width: 36, height: 36, decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle)),
              const SizedBox(width: 12),
              Column(crossAxisAlignment: CrossAxisAlignment.start, children: [barre(120, 12), const SizedBox(height: 8), barre(82, 8)]),
            ]),
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.only(left: 16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [barre(220, 12), const SizedBox(height: 8), barre(340, 10)]),
          ),
          const SizedBox(height: 28),
          Container(height: 292, color: c.surface),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 32, 0, 16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              barre(220, 12),
              const SizedBox(height: 12),
              barre(340, 10),
              const SizedBox(height: 12),
              barre(280, 10),
            ]),
          ),
        ],
      ),
    );
  }
}

/// « État de contenu » : icône 36, titre 20, texte ou alerte, bouton.
class EtatContenu extends StatelessWidget {
  const EtatContenu({super.key, required this.icone, required this.titre, this.texte, this.alerte, this.action, this.onAction});
  final BrainetIconData icone;
  final String titre;
  final String? texte, alerte, action;
  final VoidCallback? onAction;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(child: BrainetIcon(icone, taille: 36, couleur: c.texte)),
          const SizedBox(height: 16),
          Semantics(header: true, child: Text(titre, textAlign: TextAlign.center, style: BrainetText.titre20.copyWith(color: c.texte))),
          if (texte != null) ...[
            const SizedBox(height: 16),
            Text(texte!, textAlign: TextAlign.center, style: BrainetText.menu14.copyWith(color: c.texteSecondaire)),
          ],
          if (alerte != null) ...[const SizedBox(height: 16), Confirmation(alerte!, erreur: true)],
          if (action != null) ...[const SizedBox(height: 16), BoutonPlein(action!, onTap: onAction)],
        ],
      ),
    );
  }
}

/// Bouton plein (52, rayon 12) ; [secondaire] : fond surface, bord.
class BoutonPlein extends StatelessWidget {
  const BoutonPlein(this.libelle, {super.key, this.onTap, this.secondaire = false});
  final String libelle;
  final VoidCallback? onTap;
  final bool secondaire;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      label: libelle,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          height: 52,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: secondaire ? c.surface : c.actionFond,
            border: Border.all(color: secondaire ? c.bordure : c.actionFond),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Text(libelle, style: BrainetText.semi15.copyWith(color: secondaire ? c.texte : c.actionTexte)),
        ),
      ),
    );
  }
}

/// « Confirmation » / « Erreur » : cadre surface, icône 18, texte 13 gris.
class Confirmation extends StatelessWidget {
  const Confirmation(this.texte, {super.key, this.erreur = false});
  final String texte;
  final bool erreur;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
        child: Row(children: [
          BrainetIcon(erreur ? BrainetIcons.alerte : BrainetIcons.info, taille: 18, couleur: c.texte),
          const SizedBox(width: 12),
          Expanded(child: Text(texte, style: BrainetText.regular13.copyWith(color: c.texteSecondaire))),
        ]),
      ),
    );
  }
}

// ——————————————————————————— Menus et panneaux ———————————————————————————

@immutable
class ElementMenu {
  const ElementMenu(this.libelle, {this.icone, this.picto, this.onTap});
  final String libelle;
  final BrainetIconData? icone;
  final BrainetPictogramme? picto;
  final VoidCallback? onTap;
}

/// Menu flottant du Figma (surface, bord, rayon 8, marge 8, lignes de 44).
class MenuFlottant extends StatelessWidget {
  const MenuFlottant({super.key, required this.largeur, required this.elements, this.retraitTexte = 10});
  final double largeur;
  final List<ElementMenu> elements;
  final double retraitTexte;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      width: largeur,
      padding: const EdgeInsets.all(8),
      decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final e in elements)
            Semantics(
              button: true,
              label: e.libelle,
              excludeSemantics: true,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: e.onTap,
                child: SizedBox(
                  height: 44,
                  child: Padding(
                    padding: EdgeInsets.only(left: retraitTexte),
                    child: Row(children: [
                      SizedBox.square(
                        dimension: 20,
                        child: e.picto != null ? Pictogramme(e.picto!) : BrainetIcon(e.icone!, taille: 20, couleur: c.texte),
                      ),
                      const SizedBox(width: 12),
                      Expanded(child: Text(e.libelle, style: BrainetText.menu14.copyWith(color: c.texte))),
                    ]),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// En-tête d'un panneau : titre 15 Semi Bold + Fermer (x 20).
class EnTetePanneau extends StatelessWidget {
  const EnTetePanneau(this.titre, {super.key, this.onFermer});
  final String titre;
  final VoidCallback? onFermer;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return SizedBox(
      height: 44,
      child: Row(children: [
        Expanded(child: Semantics(header: true, child: Text(titre, style: BrainetText.semi15.copyWith(color: c.texte)))),
        const SizedBox(width: 8),
        Touche(libelle: 'Fermer', onTap: onFermer, child: BrainetIcon(BrainetIcons.fermer, taille: 20, couleur: c.texte)),
      ]),
    );
  }
}

/// Panneau flottant (surface, bord, rayon 8, marge 16, espacement 12).
class Panneau extends StatelessWidget {
  const Panneau({super.key, required this.enfants, this.largeur});
  final List<Widget> enfants;
  final double? largeur;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      width: largeur,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [for (var i = 0; i < enfants.length; i++) ...[if (i > 0) const SizedBox(height: 12), enfants[i]]],
      ),
    );
  }
}

/// « Lien utile » : ligne de 44 avec filet en haut, libellé 13 Medium, chevron 16.
class LienUtile extends StatelessWidget {
  const LienUtile(this.libelle, {super.key, this.onTap});
  final String libelle;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      link: true,
      label: libelle,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          height: 44,
          decoration: BoxDecoration(border: Border(top: BorderSide(color: c.bordure))),
          child: Row(children: [
            Expanded(child: Text(libelle, style: BrainetText.medium13.copyWith(color: c.texte))),
            const SizedBox(width: 12),
            BrainetIcon(BrainetIcons.chevronDroite, taille: 16, epaisseur: 1.17, couleur: c.texteSecondaire),
          ]),
        ),
      ),
    );
  }
}

// ——————————————————————————— Navigation inférieure ———————————————————————————

enum Destination { accueil, explorer, reels, messages, profil }

/// « Brainet/Social/Navigation inférieure » (52 + zone de sécurité, filet en haut).
class NavigationInferieure extends StatelessWidget {
  const NavigationInferieure({super.key, required this.active, required this.onChoisir, this.initiales = '', this.avatar});
  final Destination active;
  final ValueChanged<Destination> onChoisir;
  final String initiales;
  final ImageProvider? avatar;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final bas = MediaQuery.paddingOf(context).bottom;
    Widget onglet(Destination d, String libelle, Widget icone) {
      final actif = d == active;
      return Expanded(
        child: Semantics(
          button: true,
          selected: actif,
          label: libelle,
          excludeSemantics: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () => onChoisir(d),
            child: Column(children: [
              const SizedBox(height: 6),
              SizedBox(height: 22, child: Center(child: icone)),
              const SizedBox(height: 3),
              Text(
                libelle,
                maxLines: 1,
                softWrap: false,
                overflow: TextOverflow.visible,
                style: (actif ? BrainetText.onglet11Actif : BrainetText.onglet11).copyWith(color: actif ? c.texte : c.texteSecondaire),
              ),
            ]),
          ),
        ),
      );
    }

    return Container(
      height: 52 + bas,
      color: c.fond,
      // Filet « intérieur » de Figma : dessiné par-dessus, sans décaler le contenu.
      foregroundDecoration: BoxDecoration(border: Border(top: BorderSide(color: c.bordure))),
      child: Align(
        alignment: Alignment.topCenter,
        child: SizedBox(
          height: 52,
          child: Row(children: [
            onglet(Destination.accueil, 'Accueil', Pictogramme(active == Destination.accueil ? picAccueilActif : picAccueil)),
            onglet(Destination.explorer, 'Explorer', Pictogramme(active == Destination.explorer ? picExplorerActif : picExplorer)),
            onglet(Destination.reels, 'Reels', Pictogramme(active == Destination.reels ? picReelsActif : picReels)),
            onglet(Destination.messages, 'Messages', Pictogramme(active == Destination.messages ? picMessagesActif : picMessages)),
            onglet(
              Destination.profil,
              'Profil',
              Padding(
                padding: const EdgeInsets.only(bottom: 0),
                child: AvatarBrainet(
                  taille: 24,
                  image: avatar,
                  initiales: initiales,
                  styleInitiales: BrainetText.initiales10,
                  bord: c.texte,
                  epaisseurBord: active == Destination.profil ? 2 : 1.6,
                ),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}

/// Initiales d'un nom (« Camille Martin » → « CM »).
String initialesDe(String nom) => nom
    .trim()
    .split(RegExp(r'\s+'))
    .where((e) => e.isNotEmpty)
    .take(2)
    .map((e) => e.characters.first.toUpperCase())
    .join();

/// Limite utilitaire.
double borne(double v, double a, double b) => math.min(b, math.max(a, v));
