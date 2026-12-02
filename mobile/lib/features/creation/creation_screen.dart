// 07A — section 60 : « Créer » (principal, raccourcis Publication, Combiné,
// brouillons, reprise après fermeture inattendue).
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import '../compose.dart' show ComposerScreen;
import 'parcours_combine.dart';
import '../profil/personnes.dart' show PersonneVue;
import 'galerie.dart';
import 'hashtags.dart';
import 'mentions.dart';
import 'memo.dart';
import 'moment.dart';
import 'publier.dart';
import 'reel_creation.dart';

/// En-tête de création : fermer (60), titre centré 15 Semi Bold, action (80), filet bas.
class EnTeteCreation extends StatelessWidget {
  const EnTeteCreation(this.titre, {super.key, this.action, this.actionActive = false, this.onAction, this.onFermer, this.retour = false});
  final String titre;
  /// Flèche de retour (étapes 2 et suivantes) au lieu de la croix.
  final bool retour;
  final String? action;
  final bool actionActive;
  final VoidCallback? onAction, onFermer;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Container(
      height: 56,
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
      child: Row(children: [
        if (retour)
          Padding(
            padding: const EdgeInsets.only(left: 8, right: 8),
            child: Touche(libelle: 'Retour', onTap: onFermer ?? () => Navigator.maybePop(context), child: YannIcon(YannIcons.retour, taille: 22, couleur: c.texte)),
          )
        else
          Touche(
            libelle: 'Fermer',
            onTap: onFermer ?? () => Navigator.maybePop(context),
            taille: 44,
            child: YannIcon(YannIcons.fermer, taille: 20, couleur: c.texte),
          ).largeur(60),
        Expanded(child: Semantics(header: true, child: Text(titre, textAlign: TextAlign.center, maxLines: 1, style: YannText.semi15.copyWith(color: c.texte)))),
        SizedBox(
          width: 80,
          height: 44,
          child: action == null
              ? null
              : Semantics(
                  button: true,
                  enabled: actionActive,
                  label: action,
                  excludeSemantics: true,
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: actionActive ? onAction : null,
                    child: Center(child: Opacity(opacity: actionActive ? 1 : 0.35, child: Text(action!, style: YannText.semi13.copyWith(color: c.texte)))),
                  ),
                ),
        ),
      ]),
    );
  }
}

extension on Widget {
  Widget largeur(double l) => SizedBox(width: l, child: Center(child: this));
}

/// Ligne d'option : icône 20, libellé 14 et précision 12 (interligne 145 %), chevron ; filet bas.
class LigneOption extends StatelessWidget {
  const LigneOption({super.key, required this.icone, required this.libelle, this.precision, this.onTap, this.fin});
  /// Élément de fin (interrupteur, coche) ; par défaut, chevron.
  final Widget? fin;
  final YannIconData icone;
  final String libelle;
  final String? precision;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      button: true,
      label: precision == null ? libelle : '$libelle. $precision',
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          constraints: const BoxConstraints(minHeight: 48),
          padding: const EdgeInsets.symmetric(vertical: 2),
          decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
          child: Row(children: [
            YannIcon(icone, taille: 20, couleur: c.texte),
            const SizedBox(width: 12),
            Expanded(
              child: Text.rich(
                TextSpan(children: [
                  TextSpan(text: libelle, style: YannText.menu14.copyWith(color: c.texte)),
                  if (precision != null) TextSpan(text: '\n$precision', style: YannText.menu14.copyWith(fontSize: 12, color: c.texteSecondaire)),
                ]),
              ),
            ),
            const SizedBox(width: 12),
            fin ?? YannIcon(YannIcons.chevronDroite, taille: 20, epaisseur: 1.4583, couleur: c.texteSecondaire),
          ]),
        ),
      ),
    );
  }
}

/// Action pleine (principale) ou encadrée (secondaire) : 48, rayon 8, libellé 15 Semi Bold.
class ActionCreation extends StatelessWidget {
  const ActionCreation(this.libelle, {super.key, this.principale = false, this.onTap});
  final String libelle;
  final bool principale;
  final VoidCallback? onTap;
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
          height: 48,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: principale ? c.actionFond : c.surface,
            border: Border.all(color: principale ? c.actionFond : c.bordure),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Text(libelle, style: YannText.semi15.copyWith(color: principale ? c.actionTexte : c.texte)),
        ),
      ),
    );
  }
}

/// Brouillon de création.
class BrouillonVue {
  const BrouillonVue({required this.id, required this.titre, this.type = 'Publication', this.icone = YannIcons.fichier, this.resume = '', this.extrait = '', this.image, this.conservation = ''});
  final String id, titre, type, resume, extrait, conservation;
  final YannIconData icone;
  final ImageProvider? image;
}

enum VueCreation { principal, raccourcis, combine, brouillons, reprise }

class CreationScreen extends StatefulWidget {
  const CreationScreen({super.key, this.vue = VueCreation.principal, this.brouillons, this.avatar, this.nom, this.pseudo});
  final VueCreation vue;
  /// Brouillons fournis (captures) ; null : lus dans la session.
  final List<BrouillonVue>? brouillons;
  final ImageProvider? avatar;
  final String? nom, pseudo;
  @override
  State<CreationScreen> createState() => _CreationScreenState();
}

class _CreationScreenState extends State<CreationScreen> {
  late VueCreation vue = widget.vue;
  late List<BrouillonVue> brouillons = widget.brouillons ?? const [];
  final _bruts = <String, Map<String, dynamic>>{};

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (widget.brouillons == null) _lireBrouillons();
  }

  Future<void> _lireBrouillons() async {
    final d = await SessionScope.of(context).readDraft('creations') ?? const <String, dynamic>{};
    if (!mounted) return;
    final liste = <BrouillonVue>[];
    for (final raw in d.values.whereType<Map>()) {
      final m = Map<String, dynamic>.from(raw);
      final id = '${m['draftId'] ?? liste.length}';
      _bruts[id] = m;
      final format = '${m['format'] ?? 'post'}';
      final texte = '${m['content'] ?? ''}'.trim();
      liste.add(BrouillonVue(
        id: id,
        titre: texte.isEmpty ? 'Sans titre' : texte.split('\n').first,
        type: switch (format) { 'reel' => 'Reel', 'moment' => 'Moment', 'album' => 'Combiné', _ => 'Publication' },
        icone: switch (format) { 'reel' => YannIcons.clap, 'moment' => YannIcons.cercle, 'album' => YannIcons.calques, _ => YannIcons.fichier },
        extrait: texte,
      ));
    }
    setState(() => brouillons = liste);
  }

  /// Reprise d'un brouillon dans l'éditeur adapté (Mémo, Moment, sinon compositeur complet).
  void _composer(String format, {Map<String, dynamic>? brouillon}) => Navigator.of(context).push(MaterialPageRoute(
        builder: (_) => switch (format) {
          'text' => Scaffold(body: MemoScreen(texte: '${brouillon?['content'] ?? ''}')),
          'moment' => Scaffold(body: MomentScreen(format: FormatMoment.texte, texte: '${brouillon?['content'] ?? ''}')),
          _ => ComposerScreen(format: format, draft: brouillon),
        },
      ));

  /// Reel : vidéo de la galerie → aperçu (durée contrôlée) → légende → publication.
  void _reel() {
    final nav = Navigator.of(context);
    final s = SessionScope.of(context);
    nav.push(MaterialPageRoute(
      builder: (_) => Scaffold(
        body: GalerieScreen(
          video: true,
          onChoisis: (l) {
            final m = l.first;
            final d = m.asset?.videoDuration ?? const Duration(seconds: 15);
            nav.push(MaterialPageRoute(
              builder: (_) => Scaffold(
                body: ReelApercuScreen(
                  image: m.image,
                  etat: d.inSeconds < 3 ? EtatReelCreation.tropCourte : (d.inSeconds > 90 ? EtatReelCreation.tropLongue : EtatReelCreation.normal),
                  onSuivant: () => nav.push(MaterialPageRoute(
                    builder: (_) => Scaffold(
                      body: ReelLegendeScreen(
                        miniature: m.image,
                        onPublier: (legende, lieu, collab) async => publierCreation(s, format: 'reel', fichiers: await GalerieScreen.fichiersDe([m]), legende: legende, lieu: lieu, collaborateurs: collab),
                      ),
                    ),
                  )),
                ),
              ),
            ));
          },
        ),
      ),
    ));
  }

  @override
  Widget build(BuildContext context) {
    final titre = switch (vue) {
      VueCreation.principal || VueCreation.raccourcis => 'Créer',
      VueCreation.combine => 'Créateur de Combiné',
      VueCreation.brouillons => 'Brouillons',
      VueCreation.reprise => 'Reprendre la création',
    };
    final sousVue = vue == VueCreation.combine || vue == VueCreation.brouillons;
    return PopScope(
      canPop: !sousVue,
      onPopInvokedWithResult: (fait, _) {
        if (!fait) setState(() => vue = VueCreation.principal);
      },
      child: SafeArea(
        bottom: false,
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          EnTeteCreation(titre, onFermer: sousVue ? () => setState(() => vue = VueCreation.principal) : null),
          Expanded(
            child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: switch (vue) {
              VueCreation.principal || VueCreation.raccourcis => _principal(context),
              VueCreation.combine => _combine(context),
              VueCreation.brouillons || VueCreation.reprise => _brouillons(context),
            }),
          ),
        ]),
      ),
    );
  }

  List<Widget> _espaces(List<Widget> w) => [for (final (i, x) in w.indexed) ...[if (i > 0) const SizedBox(height: 16), x]];

  Widget _info(BuildContext context, String t) => Text(t, style: YannText.regular13h189.copyWith(color: YannColors.of(context).texteSecondaire));

  List<Widget> _principal(BuildContext context) => _espaces([
        _info(context, 'Quel contenu souhaitez-vous partager ?'),
        LigneOption(
          icone: YannIcons.image,
          libelle: 'Publication',
          precision: 'Partagez du texte, des photos ou des vidéos.',
          onTap: () => setState(() => vue = vue == VueCreation.raccourcis ? VueCreation.principal : VueCreation.raccourcis),
        ),
        if (vue == VueCreation.raccourcis) ...[
          ActionCreation('Ajouter un média', onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Scaffold(body: GalerieScreen())))),
          ActionCreation('Écrire un texte ou Mémo', onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Scaffold(body: MemoScreen())))),
        ],
        LigneOption(icone: YannIcons.rectangleVertical, libelle: 'Reel', precision: 'Créez une vidéo courte et immersive.', onTap: _reel),
        LigneOption(icone: YannIcons.cercle, libelle: 'Moment', precision: 'Partagez un contenu temporaire avec vos abonnés.', onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Scaffold(body: MomentScreen(format: FormatMoment.texte))))),
        LigneOption(icone: YannIcons.calques, libelle: 'Combiné', precision: 'Assemblez plusieurs Posts et Mémos dans un seul contenu.', onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ParcoursCombine()))),
        LigneOption(icone: YannIcons.fichier, libelle: 'Brouillons', precision: 'Reprendre une création', onTap: () => setState(() => vue = VueCreation.brouillons)),
      ]);

  List<Widget> _combine(BuildContext context) {
    final c = YannColors.of(context);
    final s = SessionScope.of(context);
    final nom = widget.nom ?? s.name;
    final pseudo = widget.pseudo ?? s.username;
    final meta = YannText.meta12.copyWith(color: c.texteSecondaire);
    return _espaces([
      // Identité : cadre de 64, contenu de 42 centré (déborde de 1 px, Figma).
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
      Text('Une histoire, plusieurs parties.', style: YannText.titre24.copyWith(height: 1.45, color: c.texte)),
      _info(context, 'Assemblez des Posts et des Mémos dans un même contenu.'),
      const LigneOption(icone: YannIcons.image, libelle: 'Post', precision: 'Photos ou vidéos, avec une légende'),
      const LigneOption(icone: YannIcons.fichier, libelle: 'Mémo', precision: 'Un texte, avec un titre facultatif'),
      _info(context, 'Cette destination présente l’entrée du parcours. Le créateur complet sera conçu séparément.'),
      ActionCreation('Retour aux formats', onTap: () => setState(() => vue = VueCreation.principal)),
    ]);
  }

  List<Widget> _brouillons(BuildContext context) {
    final c = YannColors.of(context);
    if (brouillons.isEmpty) {
      return [_info(context, 'Vos créations non publiées'), const SizedBox(height: 16), _info(context, 'Aucun brouillon pour le moment.')];
    }
    final b = brouillons.first;
    final reprise = vue == VueCreation.reprise;
    return _espaces([
      _info(context, 'Vos créations non publiées'),
      if (b.image != null) SizedBox(height: 240, child: Image(image: b.image!, fit: BoxFit.cover)),
      Text(b.titre, style: YannText.semi13.copyWith(height: 1.45, color: c.texte)),
      Text('${b.resume}\n${reprise ? 'Votre légende et vos médias ont été retrouvés.' : b.extrait}', maxLines: 2, overflow: TextOverflow.ellipsis, style: YannText.regular13h189.copyWith(color: c.texte)),
      Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
        foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Brouillon enregistré', style: YannText.semi13.copyWith(height: 1.45, color: c.texte)),
          const SizedBox(height: 4),
          Text('Dernière sauvegarde il y a quelques secondes', style: YannText.regular12.copyWith(height: 1.45, color: c.texteSecondaire)),
        ]),
      ),
      ActionCreation(reprise ? 'Reprendre la création' : 'Reprendre ce brouillon', principale: true, onTap: () => _composer(_bruts[b.id]?['format'] ?? 'post', brouillon: _bruts[b.id])),
      for (final x in brouillons.skip(1))
        LigneOption(icone: x.icone, libelle: '${x.type} · ${x.titre}', precision: x.conservation.isEmpty ? null : x.conservation, onTap: () => _composer(_bruts[x.id]?['format'] ?? 'post', brouillon: _bruts[x.id])),
    ]);
  }
}

/// Pastille de choix : 44, rayon 24, bord, libellé 13 ; active : fond plein.
class PastilleCreation extends StatelessWidget {
  const PastilleCreation(this.libelle, {super.key, this.active = false, this.onTap});
  final String libelle;
  final bool active;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      button: true,
      selected: active,
      label: libelle,
      excludeSemantics: true,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          height: 44,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          decoration: BoxDecoration(color: active ? c.actionFond : c.surface, borderRadius: BorderRadius.circular(24)),
          foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(24)),
          child: Column(mainAxisAlignment: MainAxisAlignment.center, mainAxisSize: MainAxisSize.min, children: [
            Text(libelle, style: YannText.regular13.copyWith(color: active ? c.actionTexte : c.texte)),
          ]),
        ),
      ),
    );
  }
}

/// Barre de progression : 4, piste bordure (rayon 2), remplissage texte.
class BarreProgression extends StatelessWidget {
  const BarreProgression(this.valeur, {super.key});
  final double valeur;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      value: '${(valeur * 100).round()} %',
      child: Container(
        height: 4,
        decoration: BoxDecoration(color: c.bordure, borderRadius: BorderRadius.circular(2)),
        alignment: Alignment.centerLeft,
        child: FractionallySizedBox(widthFactor: valeur.clamp(0, 1), child: Container(color: c.texte)),
      ),
    );
  }
}

/// Barre au-dessus du clavier pendant la saisie d'une légende : « @ Mentionner », « # Hashtag », « OK ».
class OutilsLegende extends StatelessWidget {
  const OutilsLegende({super.key, required this.onMention, required this.onHashtag, required this.onTerminer});
  final VoidCallback onMention, onHashtag, onTerminer;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    Widget puce(String t, VoidCallback f) => Semantics(
          button: true,
          label: t,
          excludeSemantics: true,
          child: GestureDetector(
            onTap: f,
            child: Container(
              height: 34,
              padding: const EdgeInsets.symmetric(horizontal: 14),
              alignment: Alignment.center,
              decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(17), border: Border.all(color: c.bordure)),
              child: Text(t, style: YannText.semi13.copyWith(color: c.texte)),
            ),
          ),
        );
    return Row(children: [
      puce('@ Mentionner', onMention),
      const SizedBox(width: 8),
      puce('# Hashtag', onHashtag),
      const Spacer(),
      puce('OK', onTerminer),
    ]);
  }
}


/// Retouches d'une vidéo avant publication : couverture (galerie), son, passage gardé (début / fin).
class RetouchesVideo extends StatefulWidget {
  const RetouchesVideo({super.key, required this.retouche, this.duree, this.onChange});
  final RetoucheVideo retouche;
  final Duration? duree;
  final VoidCallback? onChange;
  @override
  State<RetouchesVideo> createState() => _RetouchesVideoState();
}

class _RetouchesVideoState extends State<RetouchesVideo> {
  RetoucheVideo get r => widget.retouche;

  static String _mmss(double s) {
    final t = s.round();
    return '${t ~/ 60}:${(t % 60).toString().padLeft(2, '0')}';
  }

  void _maj(VoidCallback f) {
    setState(f);
    widget.onChange?.call();
  }

  Future<void> _couverture() async {
    final x = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1440, imageQuality: 88);
    if (x == null) return;
    final b = await x.readAsBytes();
    _maj(() {
      r.couverture = b;
      r.couvertureNom = x.name;
    });
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final total = (widget.duree?.inMilliseconds ?? 0) / 1000;
    final debut = (r.debut ?? 0).clamp(0, total > 0 ? total : 0).toDouble();
    final fin = (r.fin ?? total).clamp(debut, total > 0 ? total : 0).toDouble();
    Widget interrupteur(bool v) => YannIcon(v ? YannIcons.interrupteurActif : YannIcons.interrupteur, taille: 20, couleur: c.texte);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      LigneOption(
        icone: YannIcons.image,
        libelle: 'Couverture',
        precision: r.couverture == null ? 'Image de la vidéo · Toucher pour en choisir une' : 'Image choisie dans la galerie',
        fin: r.couverture == null
            ? null
            : ClipRRect(borderRadius: BorderRadius.circular(4), child: Image.memory(r.couverture!, width: 36, height: 48, fit: BoxFit.cover)),
        onTap: _couverture,
      ),
      LigneOption(
        icone: r.muet ? YannIcons.volumeCoupe : YannIcons.volume,
        libelle: r.muet ? 'Son désactivé' : 'Son activé',
        fin: interrupteur(!r.muet),
        onTap: () => _maj(() => r.muet = !r.muet),
      ),
      if (total > 1) ...[
        const SizedBox(height: 12),
        Text('Découper la vidéo', style: YannText.semi13.copyWith(color: c.texte)),
        RangeSlider(
          values: RangeValues(debut, fin),
          min: 0,
          max: total,
          divisions: (total * 2).round().clamp(1, 1200),
          labels: RangeLabels(_mmss(debut), _mmss(fin)),
          activeColor: c.texte,
          inactiveColor: c.bordure,
          onChanged: (v) => _maj(() {
            r.debut = v.start <= 0.05 ? null : v.start;
            r.fin = v.end >= total - 0.05 ? null : v.end;
          }),
        ),
        Row(children: [
          PastilleCreation('Début ${_mmss(debut)}'),
          const SizedBox(width: 8),
          PastilleCreation('Fin ${_mmss(fin)}'),
          const Spacer(),
          Text('Durée ${_mmss(fin - debut)}', style: YannText.regular13h189.copyWith(color: c.texteSecondaire)),
        ]),
      ],
    ]);
  }
}


/// « Mentions et hashtags » d'une création : ouvre le choix puis ajoute le texte au champ.
Future<void> ajouterMentionsHashtags(BuildContext context, TextEditingController champ) async {
  final c = YannColors.of(context);
  final choix = await showModalBottomSheet<String>(
    context: context,
    backgroundColor: c.surface,
    builder: (ctx) => SafeArea(
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        LigneOption(icone: YannIcons.arobase, libelle: 'Mentionner une personne', onTap: () => Navigator.pop(ctx, 'm')),
        LigneOption(icone: YannIcons.diese, libelle: 'Ajouter des hashtags', onTap: () => Navigator.pop(ctx, 'h')),
      ]),
    ),
  );
  if (choix == null || !context.mounted) return;
  String ajout = '';
  if (choix == 'm') {
    final l = await Navigator.of(context).push<List<PersonneVue>>(MaterialPageRoute(builder: (_) => const Scaffold(body: MentionsScreen())));
    if (l != null) ajout = l.map((p) => '@${p.pseudo}').join(' ');
  } else {
    final l = await Navigator.of(context).push<List<String>>(MaterialPageRoute(builder: (_) => const Scaffold(body: HashtagsScreen(selection: [], coches: [], enDirect: true))));
    if (l != null) ajout = l.map((h) => '#$h').join(' ');
  }
  if (ajout.isEmpty) return;
  final v = champ.text.trim();
  champ.text = v.isEmpty ? ajout : '$v $ajout';
}

/// Mentions et hashtags présents dans un texte (aperçu d'une option).
String? tagsDe(String texte) {
  final t = RegExp(r'[@#][\p{L}\p{N}_.]+', unicode: true).allMatches(texte).map((m) => m.group(0)!).toSet().take(4).join(' ');
  return t.isEmpty ? null : t;
}
