// 07A — section 71 : « Nouveau Moment » — éditeur immersif (photo, vidéo,
// texte, mention, lieu, préparation, erreur, brouillon, clavier, outils,
// 24 heures, lien, confirmation) et audience (ouverte, limitée, réponses,
// masquer à certaines personnes).
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart' show XFile;

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'creation_screen.dart';
import '../profil/personnes.dart' show PersonneVue;
import 'galerie.dart';
import 'lieux.dart';
import 'mentions.dart';
import 'publier.dart';

enum FormatMoment { photo, video, texte }

enum CalqueMoment { aucun, mention, lieu, preparation, erreur, brouillon, confirmation }

class MomentScreen extends StatefulWidget {
  const MomentScreen({
    super.key,
    this.format = FormatMoment.photo,
    this.fond,
    this.calque = CalqueMoment.aucun,
    this.texte = '',
    this.outils = false,
    this.lien,
    this.duree24 = false,
    this.audience = 'Tous les abonnés autorisés',
    this.clavier,
    this.onPartager,
    this.media,
  });
  final FormatMoment format;
  /// Média déjà choisi (page Créer).
  final MediaGalerie? media;
  /// Média plein écran (photo ou image de la vidéo).
  final ImageProvider? fond;
  final CalqueMoment calque;
  final String texte;
  final bool outils, duree24;
  final String? lien;
  final String audience;
  final Widget? clavier;
  final Future<void> Function()? onPartager;
  @override
  State<MomentScreen> createState() => _MomentScreenState();
}

class _MomentScreenState extends State<MomentScreen> {
  late FormatMoment format = widget.format;
  late CalqueMoment calque = widget.calque;
  late final texte = TextEditingController(text: widget.texte);
  final focus = FocusNode();
  bool lecture = false, son = true;
  late ImageProvider? fond = widget.fond;
  late MediaGalerie? media = widget.media;
  /// Ajouts réels : personnes mentionnées, lieu, légende sur la photo ou la vidéo.
  List<String> _mentions = const [];
  LieuVue? _lieu;
  bool _legende = false;

  Future<void> _mentionner() async {
    final l = await Navigator.of(context).push<List<PersonneVue>>(MaterialPageRoute(builder: (_) => const Scaffold(body: MentionsScreen())));
    if (mounted && l != null && l.isNotEmpty) setState(() => _mentions = {..._mentions, ...l.map((p) => '@${p.pseudo}')}.toList());
  }

  Future<void> _localiser() async {
    final l = await Navigator.of(context).push<LieuVue>(MaterialPageRoute(builder: (_) => const Scaffold(body: LieuxScreen(enDirect: true))));
    if (mounted && l != null) setState(() => _lieu = l);
  }

  /// Photo ou vidéo : choix dans la galerie de l'appareil.
  Future<void> _choisirMedia(FormatMoment f) async {
    if (f == FormatMoment.texte) {
      setState(() => format = f);
      return;
    }
    final nav = Navigator.of(context);
    final m = await nav.push<MediaGalerie>(MaterialPageRoute(
      builder: (ctx) => Scaffold(body: GalerieScreen(video: f == FormatMoment.video, onChoisis: (l) => Navigator.pop(ctx, l.first))),
    ));
    if (!mounted || m == null) return;
    setState(() {
      format = m.duree != null ? FormatMoment.video : FormatMoment.photo;
      media = m;
      fond = m.image;
    });
  }

  @override
  void initState() {
    super.initState();
    focus.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    texte.dispose();
    focus.dispose();
    super.dispose();
  }

  Future<void> _partager() async {
    setState(() => calque = CalqueMoment.preparation);
    try {
      if (widget.onPartager != null) {
        await widget.onPartager!();
      } else {
        final s = SessionScope.of(context);
        final fichiers = media == null || format == FormatMoment.texte ? const <XFile>[] : await GalerieScreen.fichiersDe([media!]);
        if (!mounted) return;
        final legende = [texte.text.trim(), _mentions.join(' ')].where((t) => t.isNotEmpty).join('\n');
        await publierCreation(s, format: 'moment', fichiers: fichiers, legende: legende, lieu: _lieu == null ? null : [_lieu!.nom, _lieu!.ville].where((t) => t.isNotEmpty).join(', '), retouche: format == FormatMoment.video && !son ? (RetoucheVideo()..muet = true) : null);
      }
      if (mounted) Navigator.of(context).popUntil((r) => r.isFirst);
    } catch (_) {
      if (mounted) setState(() => calque = CalqueMoment.erreur);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final clavier = widget.clavier != null || focus.hasFocus;
    Widget bandeau(Widget enfant, {EdgeInsets marge = const EdgeInsets.all(8)}) => Container(
          padding: marge,
          decoration: BoxDecoration(color: c.surface),
          child: enfant,
        );
    Widget bulle(String t) => Container(
          width: 180,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
          child: Text(t, style: YannText.regular13h189.copyWith(color: c.texte)),
        );
    final edition = switch (calque) {
      CalqueMoment.mention => bulle('@leo.vagabond'),
      CalqueMoment.lieu => bulle('Ribeira · Porto'),
      CalqueMoment.preparation => const NoticeCreation('Préparation de votre Moment…', 'Votre création est conservée.'),
      CalqueMoment.brouillon => const NoticeCreation('Brouillon enregistré', 'Dernière sauvegarde il y a quelques secondes'),
      CalqueMoment.erreur => Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisSize: MainAxisSize.min, children: [
          const NoticeCreation('Le Moment n’a pas pu être préparé', 'Votre média et vos modifications sont conservés.'),
          const SizedBox(height: 16),
          ActionCreation('Réessayer', principale: true, onTap: _partager),
        ]),
      CalqueMoment.confirmation => Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisSize: MainAxisSize.min, children: [
            Text('Partager ce Moment ?', style: YannText.semi13.copyWith(height: 1.45, color: c.texte)),
            const SizedBox(height: 12),
            Text('Vérifiez vos droits sur le média et les personnes mentionnées.', style: YannText.regular13h189.copyWith(color: c.texte)),
            const SizedBox(height: 12),
            ActionCreation('Confirmer le partage', principale: true, onTap: _partager),
            const SizedBox(height: 12),
            ActionCreation('Continuer à modifier', onTap: () => setState(() => calque = CalqueMoment.aucun)),
          ]),
        ),
      CalqueMoment.aucun => switch (format) {
          FormatMoment.video => bandeau(Wrap(spacing: 8, children: [
              PastilleCreation(lecture ? 'Lecture en cours' : 'Lecture en pause', onTap: () => setState(() => lecture = !lecture)),
              PastilleCreation(son ? 'Son activé' : 'Son coupé', onTap: () => setState(() => son = !son)),
            ])),
          FormatMoment.texte => Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisSize: MainAxisSize.min, children: [
              Text('Texte du Moment', style: YannText.medium13.copyWith(color: c.texteSecondaire)),
              const SizedBox(height: 8),
              Container(
                height: 156,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
                foregroundDecoration: BoxDecoration(border: Border.all(color: clavier ? c.texte : c.bordure), borderRadius: BorderRadius.circular(8)),
                child: TextField(
                  controller: texte,
                  focusNode: focus,
                  maxLines: null,
                  showCursor: widget.clavier == null,
                  cursorColor: c.texte,
                  style: YannText.regular15.copyWith(color: c.texte),
                  decoration: const InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none),
                ),
              ),
              const SizedBox(height: 16),
              const Wrap(spacing: 8, children: [PastilleCreation('Alignement'), PastilleCreation('Taille'), PastilleCreation('Fond sobre')]),
            ]),
          FormatMoment.photo => const SizedBox.shrink(),
        },
    };
    // Mentions, lieu et légende ajoutés (réels), posés sur le média.
    final ajouts = <Widget>[
      for (final m in _mentions) GestureDetector(onLongPress: () => setState(() => _mentions = [..._mentions]..remove(m)), child: bulle(m)),
      if (_lieu != null) GestureDetector(onTap: _localiser, onLongPress: () => setState(() => _lieu = null), child: bulle('📍 ${_lieu!.nom}${_lieu!.ville.isEmpty ? '' : ' · ${_lieu!.ville}'}')),
      if (_legende && format != FormatMoment.texte)
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: c.surface.withValues(alpha: .92), borderRadius: BorderRadius.circular(8)),
          child: TextField(
            controller: texte,
            focusNode: focus,
            maxLines: 3,
            minLines: 1,
            cursorColor: c.texte,
            style: YannText.regular15.copyWith(color: c.texte),
            decoration: const InputDecoration(isCollapsed: true, hintText: 'Ajouter une légende…', filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none),
          ),
        ),
    ];
    final alignement = calque == CalqueMoment.mention || calque == CalqueMoment.lieu ? Alignment.centerLeft : Alignment.center;
    final colonne = <Widget>[
      bandeau(Wrap(spacing: 8, children: [
        for (final (f, l) in const [(FormatMoment.photo, 'Photo'), (FormatMoment.video, 'Vidéo'), (FormatMoment.texte, 'Texte')])
          PastilleCreation(l, active: format == f, onTap: () => _choisirMedia(f)),
      ])),
      if (widget.outils)
        bandeau(Wrap(spacing: 8, runSpacing: 8, children: [
          for (final o in const ['Texte', 'Dessin', 'Sticker', 'Mention', 'Localisation', 'Annuler', 'Rétablir']) PastilleCreation(o),
        ])),
      if (calque == CalqueMoment.aucun && widget.clavier == null)
        bandeau(Wrap(spacing: 8, runSpacing: 8, children: [
          PastilleCreation('@ Mention', onTap: _mentionner),
          PastilleCreation(_lieu == null ? '📍 Lieu' : '📍 ${_lieu!.nom}', active: _lieu != null, onTap: _localiser),
          if (format != FormatMoment.texte) PastilleCreation('Aa Légende', active: _legende, onTap: () => setState(() => _legende = !_legende)),
        ])),
      if (ajouts.isNotEmpty && calque == CalqueMoment.aucun)
        Align(alignment: Alignment.centerLeft, child: Wrap(spacing: 8, runSpacing: 8, children: ajouts)),
      if (widget.lien != null) bandeau(Text('${widget.lien} · Ouvrir le lien', style: YannText.regular13h189.copyWith(color: c.texte)), marge: const EdgeInsets.all(12)),
      Expanded(
        child: Align(
          alignment: alignement,
          child: SizedBox(width: alignement == Alignment.center ? double.infinity : null, child: edition),
        ),
      ),
      if (!clavier)
        Container(
          padding: const EdgeInsets.all(12),
          color: c.surface,
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text(widget.duree24 ? 'Visible pendant 24 heures' : 'Moment temporaire', style: YannText.regular12.copyWith(height: 1.45, color: c.texteSecondaire)),
            const SizedBox(height: 8),
            LigneOption(
              icone: YannIcons.personnes,
              libelle: 'Audience',
              precision: widget.audience,
              onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Scaffold(body: AudienceMomentScreen()))),
            ),
            const SizedBox(height: 8),
            ActionCreation('Votre Moment', principale: true, onTap: () => setState(() => calque = CalqueMoment.confirmation)),
          ]),
        ),
    ];
    final fond = format == FormatMoment.texte ? null : this.fond;
    return GardeAbandon(
      modifie: texte.text.trim().isNotEmpty || media != null,
      brouillon: () => {'format': 'moment', 'content': texte.text},
      child: SafeArea(
      bottom: widget.clavier == null,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        const EnTeteCreation('Nouveau Moment'),
        Expanded(
          child: Container(
            color: c.surface,
            child: Stack(fit: StackFit.expand, children: [
              if (fond != null) Image(image: fond, fit: BoxFit.cover),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  for (final (i, x) in colonne.indexed) ...[if (i > 0) const SizedBox(height: 16), x],
                ]),
              ),
            ]),
          ),
        ),
        ?widget.clavier,
      ]),
    ),
    );
  }
}

/// « Qui peut voir votre Moment ? »
class AudienceMomentScreen extends StatefulWidget {
  const AudienceMomentScreen({super.key, this.limitee = false, this.reponses = true, this.masques = const [], this.recherche});
  final bool limitee, reponses;
  final List<String> masques;
  /// Recherche « Rechercher une personne à masquer » ouverte (paramètres développés).
  final String? recherche;
  @override
  State<AudienceMomentScreen> createState() => _AudienceMomentScreenState();
}

class _AudienceMomentScreenState extends State<AudienceMomentScreen> {
  late bool limitee = widget.limitee;
  late bool reponses = widget.reponses;
  bool partage = true;
  late final recherche = TextEditingController(text: widget.recherche ?? '');

  @override
  void dispose() {
    recherche.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    Widget interrupteur(bool v) => YannIcon(v ? YannIcons.interrupteurActif : YannIcons.interrupteur, taille: 20, couleur: c.texte);
    Widget choix(bool v) => YannIcon(v ? YannIcons.coche : YannIcons.cercle, taille: 20, couleur: c.texte);
    final corps = <Widget>[
      Semantics(header: true, child: Text('Qui peut voir votre Moment ?', style: YannText.titre20.copyWith(color: c.texte))),
      Text('Votre Moment est temporaire.', style: YannText.regular13h189.copyWith(color: c.texteSecondaire)),
      LigneOption(icone: YannIcons.personnes, libelle: 'Tous les abonnés autorisés', precision: 'Audience par défaut', fin: choix(!limitee), onTap: () => setState(() => limitee = false)),
      if (limitee) LigneOption(icone: YannIcons.personnes, libelle: 'Amis proches', precision: 'Audience choisie', fin: choix(true)),
      LigneOption(
        icone: YannIcons.oeilBarre,
        libelle: 'Masquer à certaines personnes',
        precision: widget.masques.isEmpty ? null : widget.masques.map((m) => '$m · Retirer').join(', '),
      ),
      if (widget.recherche != null)
        Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text('Rechercher une personne à masquer', style: YannText.medium13.copyWith(color: c.texteSecondaire)),
          const SizedBox(height: 8),
          Container(
            constraints: const BoxConstraints(minHeight: 52),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
            foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
            child: TextField(
              controller: recherche,
              cursorColor: c.texte,
              style: YannText.regular15.copyWith(color: c.texte),
              decoration: const InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none),
            ),
          ),
        ]),
      LigneOption(icone: YannIcons.bulle, libelle: 'Autoriser les réponses', fin: interrupteur(reponses), onTap: () => setState(() => reponses = !reponses)),
      LigneOption(icone: YannIcons.envoyer, libelle: 'Autoriser le partage', fin: interrupteur(partage), onTap: () => setState(() => partage = !partage)),
      const NoticeCreation('Audience choisie, pas encore publiée', 'Confirmez vos paramètres puis partagez votre Moment.'),
      ActionCreation('Confirmer l’audience', principale: true, onTap: () => Navigator.maybePop(context)),
      ActionCreation('Retour au Moment', onTap: () => Navigator.maybePop(context)),
    ];
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        const EnTeteCreation('Nouveau Moment'),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
            for (final (i, x) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), x],
          ]),
        ),
      ]),
    );
  }
}
