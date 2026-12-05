// Kit social du Figma (01 — Design System › Yann/Social/…) : en-tête du fil,
// Moments, publication (auteur, texte introductif, média, actions sociales,
// informations), squelette, états vide / erreur, menus flottants, panneaux,
// confirmations, barre de navigation inférieure. Mesures relevées dans 03A.
import 'dart:math' as math;

import 'package:flutter/gestures.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_blurhash/flutter_blurhash.dart';

import '../core/systeme.dart';

import 'icons.dart';
import 'lecteur_fil.dart';
export 'lecteur_fil.dart' show VideoFil;
import 'pictos.dart';
import 'tokens.dart';

const symboleYann = 'assets/Logo abstrait blanc sur fond transparent.png';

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
class AvatarYann extends StatelessWidget {
  const AvatarYann({super.key, required this.taille, this.image, this.initiales = '', this.styleInitiales, this.bord, this.epaisseurBord = 1});
  final double taille;
  final ImageProvider? image;
  final String initiales;
  final TextStyle? styleInitiales;
  final Color? bord;
  final double epaisseurBord;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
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
          ? Text(initiales, maxLines: 1, style: (styleInitiales ?? YannText.medium13).copyWith(color: c.texte))
          : null,
    );
  }
}

// ——————————————————————————— En-tête du fil ———————————————————————————

/// « Yann/Social/En-tête du fil » (56) : Créer · logo (menu Yann) · Notifications, Paramètres, Informations.
class EnTeteFil extends StatelessWidget {
  const EnTeteFil({super.key, this.onCreer, this.onYann, this.onNotifications, this.onParametres, this.onInformations});
  final VoidCallback? onCreer, onYann, onNotifications, onParametres, onInformations;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return SizedBox(
      height: YannSize.enTete,
      child: Stack(
        children: [
          Positioned(left: 4, top: 9, child: Touche(libelle: 'Créer', onTap: onCreer, taille: 38, child: const Pictogramme(picPlus, taille: Size(17, 17)))),
          Positioned(
            left: 0,
            right: 0,
            top: 6,
            child: Center(
              child: Touche(
                libelle: 'Menu Yann',
                onTap: onYann,
                taille: 44,
                child: OverflowBox(
                  maxWidth: 54,
                  maxHeight: 40,
                  child: SizedBox(
                    width: 54,
                    height: 40,
                    child: Image.asset(symboleYann, fit: BoxFit.cover, color: c.texte, colorBlendMode: BlendMode.srcIn),
                  ),
                ),
              ),
            ),
          ),
          Positioned(
            right: 0,
            top: 6,
            // Icônes un peu plus petites et serrées vers le bord : plus d'air autour du logo.
            child: Padding(
              padding: const EdgeInsets.only(top: 3),
              child: Row(children: [
                Touche(libelle: 'Notifications', onTap: onNotifications, taille: 36, child: PointNonLu(Systeme.notificationsNonLues, child: const Pictogramme(picCloche, taille: Size(19, 19)))),
                Touche(libelle: 'Paramètres', onTap: onParametres, taille: 36, child: const Pictogramme(picReglages, taille: Size(19, 19))),
                Touche(libelle: 'Informations', onTap: onInformations, taille: 36, child: const Pictogramme(picInfo, taille: Size(19, 19))),
              ]),
            ),
          ),
        ],
      ),
    );
  }
}

// ——————————————————————————— Moments ———————————————————————————

@immutable
class MomentApercu {
  const MomentApercu({required this.nom, this.image, this.initiales = '', this.vu = false, this.personnel = false, this.actif = false});
  /// Le sien : un Moment est en ligne (appui = le voir ; « + » = en ajouter un).
  final bool actif;
  final String nom;
  final ImageProvider? image;
  final String initiales;
  final bool vu;
  final bool personnel;
}

/// « Yann/Social/Moments » (100) : défilement horizontal, contours de 60.
class BarreMoments extends StatelessWidget {
  const BarreMoments({super.key, required this.moments, this.onOuvrir, this.onAjouter});
  final List<MomentApercu> moments;
  final ValueChanged<int>? onOuvrir;
  final VoidCallback? onAjouter;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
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
              // Le sien : sans Moment → création ; avec un Moment → visionneuse.
              onTap: () => m.personnel && !m.actif && onAjouter != null ? onAjouter!() : onOuvrir?.call(i),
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
                            decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: m.personnel && !m.actif ? Colors.transparent : (m.vu ? c.bordure : c.texte))),
                            child: AvatarYann(taille: 52, image: m.image, initiales: m.initiales),
                          ),
                          if (m.personnel)
                            Positioned(
                              left: 39,
                              top: 39,
                              child: GestureDetector(
                                onTap: onAjouter,
                                child: Container(
                                width: 20,
                                height: 20,
                                decoration: BoxDecoration(color: c.actionFond, shape: BoxShape.circle),
                                foregroundDecoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: c.bordure, width: 2)),
                                alignment: Alignment.center,
                                child: Text('+', style: YannText.plus16.copyWith(color: c.actionTexte, height: 1)),
                                ),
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
                      style: YannText.moment10.copyWith(color: c.texte),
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

/// #hashtags et @mentions : en gras et touchables (recherche, profil).
class Tags {
  static void Function(String hashtag)? onHashtag;
  static void Function(String pseudo)? onMention;
}

final _tag = RegExp(r'([#@][\p{L}\p{N}_.]{2,40})', unicode: true);

List<InlineSpan> spansTags(String texte, TextStyle accent) {
  final out = <InlineSpan>[];
  var i = 0;
  for (final m in _tag.allMatches(texte)) {
    if (m.start > 0 && !RegExp(r'\s|[(\[{"«]').hasMatch(texte[m.start - 1])) continue;
    if (m.start > i) out.add(TextSpan(text: texte.substring(i, m.start)));
    final t = m.group(0)!.replaceFirst(RegExp(r'\.+$'), '');
    final fin = m.start + t.length;
    final cle = t.substring(1);
    out.add(TextSpan(
      text: t,
      style: accent,
      recognizer: TapGestureRecognizer()..onTap = () => t.startsWith('#') ? Tags.onHashtag?.call(cle) : Tags.onMention?.call(cle),
    ));
    i = fin;
  }
  if (i < texte.length) out.add(TextSpan(text: texte.substring(i)));
  return out;
}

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
    this.videoUrl,
    this.lieu = '',
    this.collaborateurs = const [],
    this.blurhash,
  });

  /// Aperçu flou NTN (≈ 28 caractères) montré pendant le chargement du média.
  final String? blurhash;

  /// Communautés : texte introductif en Semi Bold, jusqu'à 3 lignes.
  final bool introGras;
  /// Adresse de la vidéo (lecture automatique, sans son, dans le fil).
  final String? videoUrl;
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
  /// Lieu indiqué à la publication.
  final String lieu;
  /// Noms des collaborateurs (« Ama et Léo »).
  final List<String> collaborateurs;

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
        videoUrl: videoUrl,
        lieu: lieu,
        collaborateurs: collaborateurs,
        blurhash: blurhash,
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
    final c = YannColors.of(context);
    final meta = YannText.meta12.copyWith(color: c.texteSecondaire);
    return SizedBox(
      height: 72,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            GestureDetector(
              onTap: onAuteur,
              child: Padding(padding: const EdgeInsets.only(top: 4), child: AvatarYann(taille: 40, image: p.avatar, initiales: p.initiales)),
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
                        Flexible(
                          child: Text(
                            p.collaborateurs.isEmpty
                                ? p.nom
                                : '${p.nom} et ${p.collaborateurs.length == 1 ? p.collaborateurs.first : '${p.collaborateurs.length} autres'}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: YannText.nom14.copyWith(color: c.texte),
                          ),
                        ),
                        if (p.officiel) ...[
                          const SizedBox(width: 6),
                          Semantics(
                            label: 'Compte officiel',
                            child: const SizedBox.square(dimension: 18, child: Center(child: Pictogramme(picBadgeOfficiel, taille: Size(17, 17)))),
                          ),
                        ],
                      ]),
                      const SizedBox(height: 4),
                      Row(children: [
                        if (p.lieu.isNotEmpty) ...[
                          Icon(Icons.place_outlined, size: 13, color: c.texteSecondaire),
                          const SizedBox(width: 2),
                          Flexible(child: Text(p.lieu, maxLines: 1, overflow: TextOverflow.ellipsis, style: meta)),
                        ] else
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

        final accent = style.copyWith(fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)]);
        if (tient(texte)) return Text.rich(TextSpan(style: style, children: spansTags(texte, accent)));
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
              ...spansTags('$coupe…', style.copyWith(fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)])),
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
    final c = YannColors.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Stack(
        children: [
          Positioned(left: 12, top: 0, bottom: 0, width: 2, child: ColoredBox(color: c.bordure)),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: TexteRepliable(
              texte,
              style: gras ? YannText.intro16.copyWith(color: c.texte, fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)]) : YannText.intro16.copyWith(color: c.texte),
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
  const MediaPublication({super.key, required this.image, this.pleineLargeur = false, this.onTap, this.blurhash});
  final ImageProvider? image;
  final bool pleineLargeur;
  final VoidCallback? onTap;
  final String? blurhash;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final rayon = pleineLargeur ? BorderRadius.zero : BorderRadius.circular(14);
    final hauteur = pleineLargeur ? 292.0 : 268.0;
    final hash = blurhash;
    final Widget contenu = hash == null || image == null
        ? Container(
            height: hauteur,
            decoration: BoxDecoration(
              color: c.surface,
              borderRadius: pleineLargeur ? null : rayon,
              image: image == null ? null : DecorationImage(image: image!, fit: BoxFit.cover),
            ),
          )
        // NTN : aperçu flou de quelques octets, puis l'image en fondu dès qu'elle arrive.
        : ClipRRect(
            borderRadius: rayon,
            child: SizedBox(
              height: hauteur,
              width: double.infinity,
              child: Stack(fit: StackFit.expand, children: [
                BlurHash(hash: hash, imageFit: BoxFit.cover),
                Image(
                  image: image!,
                  fit: BoxFit.cover,
                  gaplessPlayback: true,
                  frameBuilder: (_, enfant, image, synchrone) => synchrone
                      ? enfant
                      : AnimatedOpacity(opacity: image == null ? 0 : 1, duration: const Duration(milliseconds: 220), child: enfant),
                  errorBuilder: (_, _, _) => const SizedBox.shrink(),
                ),
              ]),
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
    final c = YannColors.of(context);
    final compteur = YannText.semi13.copyWith(color: c.texte, letterSpacing: -.1);
    Widget action(String libelle, YannPictogramme pic, int? n, VoidCallback? onTap, {bool actif = false, bool coeur = false}) =>
        _ActionSociale(libelle: libelle, pic: pic, n: n, onTap: onTap, actif: actif, coeur: coeur, compteur: compteur);
    return SizedBox(
      height: 42,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 6),
        child: Row(children: [
          ..._gap(0, [
            action(p.aime ? 'Je n’aime plus' : 'J’aime', p.aime ? picIgJaimeActif : picIgJaime, p.jaime, onJaime, actif: p.aime, coeur: true),
            action('Commenter', picIgCommenter, p.commentaires, onCommenter),
            action(p.republie ? 'Annuler la republication' : 'Republier', p.republie ? picIgRepublierActif : picIgRepublier, p.republications, onRepublier, actif: p.republie),
            action('Partager', picIgPartager, null, onPartager),
          ]),
          const Spacer(),
          action(p.enregistre ? 'Retirer des favoris' : 'Enregistrer', p.enregistre ? picIgEnregistrerActif : picIgEnregistrer, null, onEnregistrer, actif: p.enregistre),
        ]),
      ),
    );
  }
}

/// Bouton d'action : mêmes pictogrammes, tracés un peu plus grands et nets,
/// rebond à l'appui, « pop » du cœur quand on aime, compteur qui glisse.
class _ActionSociale extends StatefulWidget {
  const _ActionSociale({required this.libelle, required this.pic, required this.n, required this.onTap, required this.actif, required this.coeur, required this.compteur});
  final String libelle;
  final YannPictogramme pic;
  final int? n;
  final VoidCallback? onTap;
  final bool actif, coeur;
  final TextStyle compteur;
  @override
  State<_ActionSociale> createState() => _ActionSocialeState();
}

class _ActionSocialeState extends State<_ActionSociale> with SingleTickerProviderStateMixin {
  late final AnimationController _a = AnimationController(vsync: this, duration: const Duration(milliseconds: 420));
  late final Animation<double> _echelle = TweenSequence<double>([
    TweenSequenceItem(tween: Tween<double>(begin: 1, end: .78).chain(CurveTween(curve: Curves.easeOut)), weight: 25),
    TweenSequenceItem(tween: Tween<double>(begin: .78, end: 1.22).chain(CurveTween(curve: Curves.easeOut)), weight: 35),
    TweenSequenceItem(tween: Tween<double>(begin: 1.22, end: 1).chain(CurveTween(curve: Curves.elasticOut)), weight: 40),
  ]).animate(_a);

  @override
  void didUpdateWidget(_ActionSociale old) {
    super.didUpdateWidget(old);
    if (!old.actif && widget.actif) _a.forward(from: 0);
  }

  @override
  void dispose() {
    _a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final n = widget.n;
    return Semantics(
      button: true,
      label: n == null ? widget.libelle : '${widget.libelle}, $n',
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: (_) => _a.animateTo(.25, duration: const Duration(milliseconds: 90)),
        onTapCancel: () => _a.reverse(),
        onTap: () {
          if (!(widget.coeur && !widget.actif)) _a.forward(from: .25);
          widget.onTap?.call();
        },
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          SizedBox.square(
            dimension: 40,
            child: Center(
              child: ScaleTransition(
                scale: _echelle,
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 160),
                  transitionBuilder: (enfant, a) => ScaleTransition(scale: a, child: enfant),
                  child: Pictogramme(widget.pic, key: ValueKey(widget.pic), taille: const Size(22, 22)),
                ),
              ),
            ),
          ),
          if (n != null)
            AnimatedSwitcher(
              duration: const Duration(milliseconds: 200),
              transitionBuilder: (enfant, a) => FadeTransition(
                opacity: a,
                child: SlideTransition(position: Tween(begin: const Offset(0, .4), end: Offset.zero).animate(a), child: enfant),
              ),
              child: Padding(
                key: ValueKey(n),
                padding: const EdgeInsets.only(right: 6),
                child: Text(formatCompteur(n), style: widget.compteur),
              ),
            ),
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
    final c = YannColors.of(context);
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
              style: YannText.meta12.copyWith(color: c.texteSecondaire),
            ),
          ),
          const SizedBox(height: 6),
          GestureDetector(
            onTap: onTraduire,
            child: Text(
              [p.dateLongue, if (p.traduisible) 'Voir la traduction'].where((e) => e.isNotEmpty).join(' · '),
              style: YannText.info11.copyWith(color: c.texteSecondaire),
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
    final c = YannColors.of(context);
    final paragraphes = texte.split(RegExp(r'\n\s*\n')).map((e) => e.trim()).where((e) => e.isNotEmpty).toList();
    final mots = '$titre $texte'.split(RegExp(r'\s+')).where((m) => m.isNotEmpty).length;
    final minutes = (mots / 200).ceil().clamp(1, 60);
    final long = paragraphes.length > 2 || texte.length > 420;
    final visibles = paragraphes.take(2).toList();
    final corps = YannText.texte16.copyWith(color: c.texte);
    // Mémo : carte de lecture (pastille, titre éditorial, filet, texte aéré).
    return Semantics(
      container: true,
      label: titre.isEmpty ? 'Mémo' : 'Mémo : $titre',
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onPlus,
        child: Container(
          margin: const EdgeInsets.fromLTRB(16, 4, 16, 16),
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 18),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(20), border: Border.all(color: c.bordure)),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(color: c.texte, borderRadius: BorderRadius.circular(999)),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    YannIcon(YannIcons.lignesTexte, taille: 12, couleur: c.fond),
                    const SizedBox(width: 4),
                    Text('MÉMO', style: YannText.semi11.copyWith(color: c.fond, letterSpacing: 0.8)),
                  ]),
                ),
                const SizedBox(width: 8),
                Text('$minutes min de lecture', style: YannText.meta12.copyWith(color: c.texteSecondaire)),
              ]),
              if (titre.isNotEmpty) ...[
                const SizedBox(height: 14),
                Text(titre, style: YannText.titre23.copyWith(color: c.texte)),
                const SizedBox(height: 12),
                Align(alignment: Alignment.centerLeft, child: Container(width: 32, height: 2, color: c.texte)),
              ],
              for (final (i, para) in visibles.indexed) ...[
                SizedBox(height: i == 0 ? 14 : 10),
                TexteRepliable(para, style: corps, couleurPlus: c.texteSecondaire, lignes: i == 0 ? 5 : 3, onPlus: onPlus),
              ],
              if (long) ...[
                const SizedBox(height: 14),
                Row(children: [
                  Text('Lire le mémo', style: YannText.semi13.copyWith(color: c.texte)),
                  const SizedBox(width: 4),
                  Icon(Icons.arrow_forward_rounded, size: 16, color: c.texte),
                ]),
              ],
            ],
          ),
        ),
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
    final c = YannColors.of(context);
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
                  decoration: BoxDecoration(color: YannColors.mediaNoir, borderRadius: BorderRadius.circular(8)),
                  child: Text('${index + 1}/$n', style: YannText.petit12.copyWith(color: YannColors.mediaBlanc)),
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
  const MediaVideo({super.key, this.couverture, this.etat = EtatVideo.lecture, this.sonActif = false, this.onTap, this.onSon, this.url, this.id});
  /// Vidéo réelle : lue automatiquement sans son quand elle est visible (façon Instagram).
  final String? url, id;
  final ImageProvider? couverture;
  final EtatVideo etat;
  final bool sonActif;
  final VoidCallback? onTap, onSon;
  @override
  Widget build(BuildContext context) {
    if (url != null && etat == EtatVideo.lecture) {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: ClipRRect(borderRadius: BorderRadius.circular(14), child: VideoFil(url: url!, id: id ?? url!, couverture: couverture, onOuvrir: onTap)),
      );
    }
    Widget rond(Widget enfant) => Container(
          width: 44,
          height: 44,
          decoration: const BoxDecoration(color: YannColors.mediaNoir, shape: BoxShape.circle),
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
            color: YannColors.mediaSecondaire,
            borderRadius: BorderRadius.circular(14),
            image: etat == EtatVideo.lecture && couverture != null ? DecorationImage(image: couverture!, fit: BoxFit.cover) : null,
          ),
          child: Stack(children: [
            Center(
              child: Semantics(
                liveRegion: message != null,
                label: message ?? 'Mettre en pause',
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  if (etat != EtatVideo.lecture) rond(Pictogramme(
                    switch (etat) {
                      EtatVideo.lecture => picPause,
                      EtatVideo.chargement => picChargementVideo,
                      EtatVideo.indisponible => picVideoIndisponible,
                    },
                    couleur: YannColors.mediaBlanc,
                  )),
                  if (message != null) ...[
                    const SizedBox(height: 8),
                    Text(message, textAlign: TextAlign.center, style: YannText.regular13.copyWith(color: YannColors.mediaBlanc)),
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
                      ? YannIcon(YannIcons.volume, taille: 23, couleur: YannColors.mediaBlanc)
                      : const Pictogramme(picSonCoupe, couleur: YannColors.mediaBlanc)),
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

  /// Comme le web : carte 16:10 bord à bord (dégradé ou couverture), compteur 1/N,
  /// « COMBINÉ · N PARTIES », titre et bouton blanc « Faites défiler → ».
  @override
  Widget build(BuildContext context) {
    final n = int.tryParse(RegExp(r'(\d+)').firstMatch(p.surtitre)?.group(1) ?? '') ?? 0;
    return Semantics(
      button: true,
      label: 'Lire le Combiné ${p.titre}',
      excludeSemantics: true,
      child: GestureDetector(
        onTap: onOuvrir,
        child: AspectRatio(
          aspectRatio: 16 / 10,
          child: Stack(fit: StackFit.expand, children: [
            const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment(-.6, -1), end: Alignment(.6, 1), colors: [Color(0xFF1B2A44), Color(0xFF3A1D3A)]))),
            if (p.media != null) Image(image: p.media!, fit: BoxFit.cover, gaplessPlayback: true),
            Positioned(
              top: 10,
              right: 10,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                decoration: BoxDecoration(color: const Color(0x99000000), borderRadius: BorderRadius.circular(99)),
                child: Text('1/${n + 1}', style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600)),
              ),
            ),
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              child: Container(
                padding: const EdgeInsets.fromLTRB(20, 60, 20, 18),
                decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.transparent, Color(0xC7000000)])),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                  Text('COMBINÉ · $n PARTIES', style: const TextStyle(color: Color(0xCCFFFFFF), fontSize: 11, letterSpacing: 1.3)),
                  const SizedBox(height: 4),
                  Text(p.titre, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 22, height: 28 / 22, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 10),
                  Container(
                    height: 34,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(17)),
                    child: const Text('Faites défiler →', style: TextStyle(color: Color(0xFF111111), fontSize: 13, fontWeight: FontWeight.w600)),
                  ),
                ]),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}

/// « Légende et informations » (formats texte et Combiné) : 13 et 10, marge 16.
class LegendeInformations extends StatelessWidget {
  const LegendeInformations({super.key, required this.p, this.onCommentaires});
  final PublicationVue p;
  final VoidCallback? onCommentaires;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 2, 16, 12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (p.legende.isNotEmpty) ...[
          Text.rich(
            TextSpan(children: [
              TextSpan(text: p.pseudo, style: YannText.semi13.copyWith(color: c.texte)),
              TextSpan(text: ' ${p.legende}'),
            ]),
            style: YannText.regular13.copyWith(color: c.texte),
          ),
          const SizedBox(height: 6),
        ],
        GestureDetector(
          onTap: onCommentaires,
          child: Text(
            p.commentaires == 0 ? 'Aucun commentaire' : (p.commentaires == 1 ? 'Voir le commentaire' : 'Voir les ${p.commentaires} commentaires'),
            style: YannText.regular13.copyWith(color: c.texteSecondaire),
          ),
        ),
        const SizedBox(height: 6),
        Text(
          [p.dateLongue, if (p.traduisible) 'Voir la traduction'].where((e) => e.isNotEmpty).join(' · '),
          style: YannText.moment10.copyWith(color: c.texteSecondaire),
        ),
      ]),
    );
  }
}

/// « Yann/Social/Publication » — photo, texte, carrousel, vidéo, Combiné.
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
    final c = YannColors.of(context);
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
            MediaPublication(image: p.media, pleineLargeur: p.mediaPleineLargeur, onTap: onMedia, blurhash: p.blurhash),
          FormatPublication.carrousel => MediaCarrousel(images: p.medias.isEmpty && p.media != null ? [p.media!] : p.medias, onTap: onMedia),
          FormatPublication.video => MediaVideo(couverture: p.media, etat: p.etatVideo, sonActif: p.sonActif, onTap: onMedia, onSon: onSon, url: p.videoUrl, id: p.id),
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
  const MenuOptionsPublication({super.key, this.enregistree = false, this.mien = false, this.onEnregistrer, this.onPartager, this.onCopier, this.onMasquer, this.onSignaler, this.onModifier, this.onSupprimer});
  final bool enregistree;
  /// Ma publication : Modifier, Masquer, Supprimer (pas de Signaler).
  final bool mien;
  final VoidCallback? onEnregistrer, onPartager, onCopier, onMasquer, onSignaler, onModifier, onSupprimer;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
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
                  Expanded(child: Text(libelle, style: YannText.regular15.copyWith(color: couleur ?? c.texte))),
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
        ligne('Partager', YannIcon(YannIcons.envoyer, taille: 20, couleur: c.texte), onPartager),
        ligne('Copier le lien', YannIcon(YannIcons.lien, taille: 20, couleur: c.texte), onCopier),
        Container(height: 1, color: c.bordure),
        if (mien) ligne('Modifier la légende', Icon(Icons.edit_outlined, size: 20, color: c.texte), onModifier),
        ligne(mien ? 'Masquer de mon fil' : 'Masquer cette publication', YannIcon(YannIcons.oeilBarre, taille: 20, couleur: c.texte), onMasquer),
        if (mien)
          ligne('Supprimer', Icon(Icons.delete_outline_rounded, size: 20, color: c.danger), onSupprimer, couleur: c.danger)
        else
          ligne('Signaler', YannIcon(YannIcons.drapeau, taille: 20, couleur: c.danger), onSignaler, couleur: c.danger),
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
    final c = YannColors.of(context);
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
  final YannIconData icone;
  final String titre;
  final String? texte, alerte, action;
  final VoidCallback? onAction;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(child: YannIcon(icone, taille: 36, couleur: c.texte)),
          const SizedBox(height: 16),
          Semantics(header: true, child: Text(titre, textAlign: TextAlign.center, style: YannText.titre20.copyWith(color: c.texte))),
          if (texte != null) ...[
            const SizedBox(height: 16),
            Text(texte!, textAlign: TextAlign.center, style: YannText.menu14.copyWith(color: c.texteSecondaire)),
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
    final c = YannColors.of(context);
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
          child: Text(libelle, style: YannText.semi15.copyWith(color: secondaire ? c.texte : c.actionTexte)),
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
    final c = YannColors.of(context);
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
        child: Row(children: [
          YannIcon(erreur ? YannIcons.alerte : YannIcons.info, taille: 18, couleur: c.texte),
          const SizedBox(width: 12),
          Expanded(child: Text(texte, style: YannText.regular13.copyWith(color: c.texteSecondaire))),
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
  final YannIconData? icone;
  final YannPictogramme? picto;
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
    final c = YannColors.of(context);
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
                        child: e.picto != null ? Pictogramme(e.picto!) : YannIcon(e.icone!, taille: 20, couleur: c.texte),
                      ),
                      const SizedBox(width: 12),
                      Expanded(child: Text(e.libelle, style: YannText.menu14.copyWith(color: c.texte))),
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
    final c = YannColors.of(context);
    return SizedBox(
      height: 44,
      child: Row(children: [
        Expanded(child: Semantics(header: true, child: Text(titre, style: YannText.semi15.copyWith(color: c.texte)))),
        const SizedBox(width: 8),
        Touche(libelle: 'Fermer', onTap: onFermer, child: YannIcon(YannIcons.fermer, taille: 20, couleur: c.texte)),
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
    final c = YannColors.of(context);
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
    final c = YannColors.of(context);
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
            Expanded(child: Text(libelle, style: YannText.medium13.copyWith(color: c.texte))),
            const SizedBox(width: 12),
            YannIcon(YannIcons.chevronDroite, taille: 16, epaisseur: 1.17, couleur: c.texteSecondaire),
          ]),
        ),
      ),
    );
  }
}

// ——————————————————————————— Navigation inférieure ———————————————————————————

enum Destination { accueil, explorer, reels, messages, profil }

/// « Yann/Social/Navigation inférieure » (52 + zone de sécurité, filet en haut).
class NavigationInferieure extends StatelessWidget {
  const NavigationInferieure({super.key, required this.active, required this.onChoisir, this.initiales = '', this.avatar});
  final Destination active;
  final ValueChanged<Destination> onChoisir;
  final String initiales;
  final ImageProvider? avatar;

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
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
                style: (actif ? YannText.onglet11Actif : YannText.onglet11).copyWith(color: actif ? c.texte : c.texteSecondaire),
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
            onglet(Destination.messages, 'Messages', PointNonLu(Systeme.messagesNonLus, child: Pictogramme(active == Destination.messages ? picMessagesActif : picMessages))),
            onglet(
              Destination.profil,
              'Profil',
              Padding(
                padding: const EdgeInsets.only(bottom: 0),
                child: AvatarYann(
                  taille: 24,
                  image: avatar,
                  initiales: initiales,
                  styleInitiales: YannText.initiales10,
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


/// Petit point rouge (comme Instagram / Facebook) posé sur une icône quand il y a du non-lu, sans chiffre.
class PointNonLu extends StatelessWidget {
  const PointNonLu(this.nombre, {super.key, required this.child});
  final ValueListenable<int> nombre;
  final Widget child;
  @override
  Widget build(BuildContext context) => ValueListenableBuilder<int>(
        valueListenable: nombre,
        builder: (context, n, enfant) => Stack(clipBehavior: Clip.none, children: [
          enfant!,
          if (n > 0)
            Positioned(
              top: -2,
              right: -3,
              child: Semantics(
                label: '$n non lu${n > 1 ? 's' : ''}',
                child: Container(
                  width: 9,
                  height: 9,
                  decoration: BoxDecoration(
                    color: const Color(0xFFFF3040),
                    shape: BoxShape.circle,
                    border: Border.all(color: YannColors.of(context).fond, width: 1.5),
                  ),
                ),
              ),
            ),
        ]),
        child: child,
      );
}
