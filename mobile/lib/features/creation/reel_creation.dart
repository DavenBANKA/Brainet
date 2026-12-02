// 07A — section 70 : « Nouveau Reel » — étape 1 · Aperçu du Reel (vertical,
// horizontal à cadrer, durées, son, sous-titres, préparation, erreur,
// brouillon, outils) et étape 2 · Légende et partage (clavier, confirmation).
import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'creation_screen.dart';
import '../profil/personnes.dart' show PersonneVue;
import 'collaborateurs.dart';
import 'galerie.dart' show NoticeCreation;
import 'hashtags.dart';
import 'lieux.dart';
import 'mentions.dart';
import 'publier.dart' show RetoucheVideo;

enum EtatReelCreation { normal, tropCourte, tropLongue, sousTitres, preparation, erreur, brouillon }

/// Bouton de lecture : 48, noir 70 %, triangle 20.
class _Lecture extends StatelessWidget {
  const _Lecture();
  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: 'Lire la vidéo',
        child: Container(
          width: 48,
          height: 48,
          alignment: Alignment.center,
          decoration: BoxDecoration(color: YannColors.mediaNoir.withValues(alpha: 0.7), shape: BoxShape.circle),
          child: const YannIcon(YannIcons.lecture, taille: 20, couleur: YannColors.mediaBlanc),
        ),
      );
}

Widget _etape(BuildContext context, String t) => Container(
      height: 24,
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
      child: Text(t, style: YannText.regular11h16.copyWith(color: YannColors.of(context).texteSecondaire)),
    );

class ReelApercuScreen extends StatefulWidget {
  const ReelApercuScreen({super.key, required this.image, this.horizontal = false, this.etat = EtatReelCreation.normal, this.son = true, this.outils = false, this.onSuivant, this.retouche, this.duree});
  /// Vidéo réelle : couverture, son et découpage appliqués à la publication.
  final RetoucheVideo? retouche;
  final Duration? duree;
  final ImageProvider image;
  /// Vidéo horizontale : cadre vertical à placer.
  final bool horizontal;
  final EtatReelCreation etat;
  final bool son, outils;
  final VoidCallback? onSuivant;
  @override
  State<ReelApercuScreen> createState() => _ReelApercuScreenState();
}

class _ReelApercuScreenState extends State<ReelApercuScreen> {
  late bool son = widget.son;

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    var e = widget.etat;
    // Durée réellement gardée après découpage (3 s à 90 s).
    final r = widget.retouche, d = widget.duree;
    if (r != null && d != null && (e == EtatReelCreation.normal || e == EtatReelCreation.tropCourte || e == EtatReelCreation.tropLongue)) {
      final total = d.inMilliseconds / 1000;
      final garde = (r.fin ?? total) - (r.debut ?? 0);
      e = garde < 3 ? EtatReelCreation.tropCourte : (garde > 90 ? EtatReelCreation.tropLongue : EtatReelCreation.normal);
    }
    final bloque = e == EtatReelCreation.tropCourte || e == EtatReelCreation.tropLongue || e == EtatReelCreation.preparation || e == EtatReelCreation.erreur;
    final hauteur = widget.outils ? 384.0 : 432.0;
    final apercu = Container(
      height: hauteur,
      color: YannColors.mediaNoir,
      child: widget.horizontal
          ? Stack(children: [
              SizedBox(height: 202, width: double.infinity, child: Image(image: widget.image, fit: BoxFit.cover)),
              const Positioned(left: 0, right: 0, top: 77, child: Center(child: _Lecture())),
              Positioned.fill(
                child: Center(
                  child: Container(
                    width: hauteur * 9 / 16,
                    height: hauteur,
                    decoration: BoxDecoration(border: Border.all(color: YannColors.mediaBlanc)),
                  ),
                ),
              ),
            ])
          : Center(
              child: SizedBox(
                width: hauteur * 9 / 16,
                height: hauteur,
                child: Stack(fit: StackFit.expand, children: [
                  Image(image: widget.image, fit: BoxFit.cover),
                  const Center(child: _Lecture()),
                ]),
              ),
            ),
    );
    Widget interrupteur(bool v) => YannIcon(v ? YannIcons.interrupteurActif : YannIcons.interrupteur, taille: 20, couleur: c.texte);
    final corps = <Widget>[
      apercu,
      if (widget.retouche == null) ...[
        const BarreProgression(115 / 358),
        Text('0:06 / 0:18 · Lecture en pause', style: YannText.regular11h16.copyWith(color: c.texteSecondaire)),
      ] else if (widget.duree != null)
        Text('Durée de la vidéo : ${widget.duree!.inMinutes}:${(widget.duree!.inSeconds % 60).toString().padLeft(2, '0')}', style: YannText.regular11h16.copyWith(color: c.texteSecondaire)),
      if (widget.outils)
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (final o in const ['Ajouter un son', 'Texte', 'Sous-titres', 'Vitesse', 'Couper', 'Volume', 'Voix off', 'Filtres légers']) PastilleCreation(o),
        ])
      else ...[
        ...switch (e) {
          EtatReelCreation.tropCourte => [const NoticeCreation('Cette vidéo est trop courte', 'Choisissez une vidéo correspondant aux durées autorisées. Votre légende est conservée.')],
          EtatReelCreation.tropLongue => [const NoticeCreation('Cette vidéo est trop longue', 'Un Reel dure 90 secondes au plus : découpez la vidéo ci-dessous ou choisissez-en une autre.')],
          EtatReelCreation.sousTitres => [const NoticeCreation('Génération des sous-titres…', 'La vidéo originale est conservée.')],
          EtatReelCreation.preparation => [const NoticeCreation('Préparation de votre Reel…')],
          EtatReelCreation.erreur => [const NoticeCreation('Impossible de préparer le Reel', 'Votre vidéo et votre texte sont conservés.')],
          EtatReelCreation.brouillon => [const NoticeCreation('Brouillon enregistré', 'Dernière sauvegarde il y a quelques secondes')],
          EtatReelCreation.normal => const <Widget>[],
        },
        if (widget.retouche != null)
          RetouchesVideo(retouche: widget.retouche!, duree: widget.duree, onChange: () => setState(() {}))
        else ...[
          const LigneOption(icone: YannIcons.image, libelle: 'Choisir la couverture'),
          LigneOption(
            icone: son ? YannIcons.volume : YannIcons.volumeCoupe,
            libelle: son ? 'Son original' : 'Son désactivé',
            fin: interrupteur(son),
            onTap: () => setState(() => son = !son),
          ),
        ],
        if (widget.horizontal) Text('Ajustez le cadrage avant de continuer. L’original reste conservé.', style: YannText.regular12.copyWith(height: 1.45, color: c.texteSecondaire)),
      ],
    ];
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCreation('Nouveau Reel', action: 'Suivant', actionActive: !bloque, onAction: widget.onSuivant),
        _etape(context, '1 · Aperçu du Reel'),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
            for (final (i, x) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), x],
          ]),
        ),
      ]),
    );
  }
}

class ReelLegendeScreen extends StatefulWidget {
  const ReelLegendeScreen({
    super.key,
    this.miniature,
    this.legende = '',
    this.couverture,
    this.confirmation = false,
    this.clavier,
    this.avatar,
    this.nom,
    this.pseudo,
    this.onPublier,
  });
  final ImageProvider? miniature;
  final String legende;
  final String? couverture;
  final bool confirmation;
  final Widget? clavier;
  final ImageProvider? avatar;
  final String? nom, pseudo;
  final Future<void> Function(String legende, String? lieu, List<PersonneVue> collaborateurs)? onPublier;
  @override
  State<ReelLegendeScreen> createState() => _ReelLegendeScreenState();
}

class _ReelLegendeScreenState extends State<ReelLegendeScreen> {
  late final legende = TextEditingController(text: widget.legende);
  final focus = FocusNode();
  late bool confirmation = widget.confirmation;
  bool commentaires = true, fil = true, profil = true;
  LieuVue? lieu;
  List<PersonneVue> collaborateurs = const [];

  void _ajouter(String t) {
    final v = legende.text.trim();
    setState(() => legende.text = v.isEmpty ? t : '$v $t');
  }

  Future<void> _mentionner() async {
    final l = await Navigator.of(context).push<List<PersonneVue>>(MaterialPageRoute(builder: (_) => const Scaffold(body: MentionsScreen())));
    if (mounted && l != null && l.isNotEmpty) _ajouter(l.map((p) => '@${p.pseudo}').join(' '));
  }

  Future<void> _hashtags() async {
    final l = await Navigator.of(context).push<List<String>>(MaterialPageRoute(builder: (_) => const Scaffold(body: HashtagsScreen(selection: [], coches: [], enDirect: true))));
    if (mounted && l != null && l.isNotEmpty) _ajouter(l.map((h) => '#$h').join(' '));
  }

  Future<void> _lieu() async {
    final l = await Navigator.of(context).push<LieuVue>(MaterialPageRoute(builder: (_) => const Scaffold(body: LieuxScreen())));
    if (mounted && l != null) setState(() => lieu = l);
  }

  Future<void> _collaborateurs() async {
    final l = await Navigator.of(context).push<List<PersonneVue>>(MaterialPageRoute(builder: (_) => Scaffold(body: CollaborateursScreen(selection: [for (final p in collaborateurs) p.id], recents: collaborateurs))));
    if (mounted && l != null) setState(() => collaborateurs = l);
  }

  @override
  void initState() {
    super.initState();
    focus.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    legende.dispose();
    focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final s = SessionScope.of(context);
    final nom = widget.nom ?? s.name;
    final pseudo = widget.pseudo ?? s.username;
    final meta = YannText.meta12.copyWith(color: c.texteSecondaire);
    final actif = widget.clavier != null || focus.hasFocus;
    final style = YannText.regular15.copyWith(color: c.texte);
    Widget interrupteur(bool v) => YannIcon(v ? YannIcons.interrupteurActif : YannIcons.interrupteur, taille: 20, couleur: c.texte);
    final corps = <Widget>[
      Container(
        height: 64,
        padding: const EdgeInsets.only(left: 16),
        child: Row(children: [
          AvatarYann(taille: 40, image: widget.avatar, initiales: initialesDe(nom), styleInitiales: YannText.medium13),
          const SizedBox(width: 12),
          Expanded(
            child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.nom14.copyWith(color: c.texte)),
              const SizedBox(height: 4),
              SizedBox(height: 18, child: Row(children: [Text('@$pseudo', style: meta), const SizedBox(width: 6), Text('·', style: meta)])),
            ]),
          ),
        ]),
      ),
      Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SizedBox(
          width: 80,
          height: 112,
          child: Stack(fit: StackFit.expand, children: [
            if (widget.miniature != null) Image(image: widget.miniature!, fit: BoxFit.cover) else ColoredBox(color: c.surface),
            const Center(child: _Lecture()),
          ]),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text('Légende', style: YannText.medium13.copyWith(color: c.texteSecondaire)),
            const SizedBox(height: 8),
            Container(
              height: actif ? 156 : 88,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
              foregroundDecoration: BoxDecoration(border: Border.all(color: actif ? c.texte : c.bordure), borderRadius: BorderRadius.circular(8)),
              child: TextField(
                controller: legende,
                focusNode: focus,
                maxLines: null,
                onChanged: (_) => setState(() {}),
                showCursor: widget.clavier == null,
                cursorColor: c.texte,
                style: style,
                decoration: const InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none),
              ),
            ),
            const SizedBox(height: 4),
            Text('${legende.text.length} caractères', style: YannText.regular11h16.copyWith(color: c.texteSecondaire)),
          ]),
        ),
      ]),
      if (actif && !confirmation) OutilsLegende(onMention: _mentionner, onHashtag: _hashtags, onTerminer: focus.unfocus),
      if (confirmation) ...[
        const NoticeCreation('Confirmer la publication de ce Reel ?', 'Vérifiez vos droits sur la vidéo et le son, ainsi que les personnes mentionnées.'),
        ActionCreation('Confirmer et publier le Reel', principale: true, onTap: () async {
          await widget.onPublier?.call(legende.text, lieu?.nom, collaborateurs);
          if (context.mounted) Navigator.of(context).popUntil((r) => r.isFirst);
        }),
        ActionCreation('Continuer à modifier', onTap: () => setState(() => confirmation = false)),
      ] else ...[
        LigneOption(icone: YannIcons.image, libelle: 'Couverture', precision: widget.couverture ?? 'Choisie à l’étape précédente', onTap: () => Navigator.maybePop(context)),
        LigneOption(icone: YannIcons.arobase, libelle: 'Mentionner une personne', onTap: _mentionner),
        LigneOption(icone: YannIcons.diese, libelle: 'Ajouter des hashtags', onTap: _hashtags),
        LigneOption(icone: YannIcons.repere, libelle: 'Ajouter une localisation', precision: lieu?.nom, onTap: _lieu),
        LigneOption(icone: YannIcons.personnes, libelle: 'Inviter des collaborateurs', precision: collaborateurs.isEmpty ? null : collaborateurs.map((p) => '@${p.pseudo}').join(' '), onTap: _collaborateurs),
        LigneOption(icone: YannIcons.bulle, libelle: 'Autoriser les commentaires', fin: interrupteur(commentaires), onTap: () => setState(() => commentaires = !commentaires)),
        LigneOption(icone: YannIcons.envoyer, libelle: 'Partager dans le fil', fin: interrupteur(fil), onTap: () => setState(() => fil = !fil)),
        LigneOption(icone: YannIcons.profil, libelle: 'Afficher sur le profil', fin: interrupteur(profil), onTap: () => setState(() => profil = !profil)),
      ],
    ];
    return SafeArea(
      bottom: widget.clavier == null,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCreation('Nouveau Reel', action: 'Publier', actionActive: true, onAction: () {
          focus.unfocus();
          setState(() => confirmation = true);
        }),
        _etape(context, '2 · Légende et partage'),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
            for (final (i, x) in corps.indexed) ...[if (i > 0) const SizedBox(height: 4), x],
          ]),
        ),
        ?widget.clavier,
      ]),
    );
  }
}
