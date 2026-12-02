// 07A — section 69 : « Nouveau Mémo » (texte court, long, citation, clavier,
// limite, brouillon, aperçu dans le fil, vide, erreur, chargement,
// mise en forme, confirmation avant publication).
import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'creation_screen.dart';
import '../profil/personnes.dart' show PersonneVue;
import 'assistance.dart';
import 'collaborateurs.dart';
import 'galerie.dart' show NoticeCreation;
import 'hashtags.dart';
import 'lieux.dart';
import 'mentions.dart';
import 'publier.dart';

enum EtatMemo { normal, limite, brouillon, erreur, chargement, confirmation }

class MemoScreen extends StatefulWidget {
  const MemoScreen({
    super.key,
    this.texte = '',
    this.etat = EtatMemo.normal,
    this.miseEnForme = false,
    this.citation = false,
    this.options = false,
    this.apercu = false,
    this.clavier,
    this.caracteres,
    this.avatar,
    this.nom,
    this.pseudo,
    this.maximum = 382,
    this.compteurs = (0, 0, 0),
    this.onPublier,
  });
  /// Compteurs affichés dans l'aperçu (J'aime, commentaires, republications).
  final (int, int, int) compteurs;
  final String texte;
  final EtatMemo etat;
  /// Barre de mise en forme ; [citation] : style Citation actif.
  final bool miseEnForme, citation;
  /// Texte long : lignes « Aperçu dans le fil » et « Options du Mémo ».
  final bool options;
  /// Aperçu du Mémo tel qu'il paraîtra dans le fil.
  final bool apercu;
  final Widget? clavier;
  final int? caracteres;
  final ImageProvider? avatar;
  final String? nom, pseudo;
  final int maximum;
  final Future<void> Function(String texte)? onPublier;
  @override
  State<MemoScreen> createState() => _MemoScreenState();
}

class _MemoScreenState extends State<MemoScreen> {
  late final texte = TextEditingController(text: widget.texte);
  final focus = FocusNode();
  late EtatMemo etat = widget.etat;
  late bool apercu = widget.apercu;
  late bool citation = widget.citation;
  bool commentaires = true;
  LieuVue? lieu;
  List<PersonneVue> collaborateurs = const [];

  void _ajouter(String t) {
    final v = texte.text.trim();
    setState(() => texte.text = v.isEmpty ? t : '$v $t');
  }

  Future<T?> _ouvrir<T>(Widget w) => Navigator.of(context).push<T>(MaterialPageRoute(builder: (_) => Scaffold(body: w)));

  Future<void> _mentionner() async {
    final l = await _ouvrir<List<PersonneVue>>(const MentionsScreen());
    if (mounted && l != null && l.isNotEmpty) _ajouter(l.map((p) => '@${p.pseudo}').join(' '));
  }

  Future<void> _hashtags() async {
    final l = await _ouvrir<List<String>>(const HashtagsScreen(selection: [], coches: [], enDirect: true));
    if (mounted && l != null && l.isNotEmpty) _ajouter(l.map((h) => '#$h').join(' '));
  }

  Future<void> _lieu() async {
    final l = await _ouvrir<LieuVue>(const LieuxScreen(enDirect: true));
    if (mounted && l != null) setState(() => lieu = l);
  }

  Future<void> _collaborateurs() async {
    final l = await _ouvrir<List<PersonneVue>>(CollaborateursScreen(selection: [for (final p in collaborateurs) p.id], recents: collaborateurs));
    if (mounted && l != null) setState(() => collaborateurs = l);
  }

  Future<void> _assistance() async {
    final t = await _ouvrir<String>(AssistanceScreen(texte: texte.text));
    if (mounted && t != null && t.trim().isNotEmpty) setState(() => texte.text = t);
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

  Future<void> _publier() async {
    setState(() => etat = EtatMemo.chargement);
    try {
      final t = texte.text.trim();
      if (widget.onPublier != null) {
        await widget.onPublier!(t);
      } else {
        await publierCreation(SessionScope.of(context), format: 'text', legende: t, lieu: lieu?.nom, collaborateurs: collaborateurs);
      }
      if (mounted) Navigator.of(context).popUntil((r) => r.isFirst);
    } catch (_) {
      if (mounted) setState(() => etat = EtatMemo.erreur);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final s = SessionScope.of(context);
    final nom = widget.nom ?? s.name;
    final pseudo = widget.pseudo ?? s.username;
    if (apercu) return _apercu(context, nom, pseudo);
    final meta = YannText.meta12.copyWith(color: c.texteSecondaire);
    final actif = widget.clavier != null || focus.hasFocus;
    final n = widget.caracteres ?? texte.text.length;
    final limite = etat == EtatMemo.limite || n > widget.maximum;
    final publier = texte.text.trim().isNotEmpty && !limite && etat != EtatMemo.chargement;
    Widget interrupteur(bool v) => YannIcon(v ? YannIcons.interrupteurActif : YannIcons.interrupteur, taille: 20, couleur: c.texte);
    final autoriser = LigneOption(icone: YannIcons.bulle, libelle: 'Autoriser les commentaires', fin: interrupteur(commentaires), onTap: () => setState(() => commentaires = !commentaires));
    final style = YannText.regular15.copyWith(color: c.texte);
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
      Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('Partagez une idée…', style: YannText.medium13.copyWith(color: c.texteSecondaire)),
        const SizedBox(height: 8),
        Container(
          constraints: BoxConstraints(minHeight: actif ? 206 : 172),
          // Zone de saisie : 46 libres sous le texte (Figma).
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 58),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
          foregroundDecoration: BoxDecoration(border: Border.all(color: actif ? c.texte : c.bordure), borderRadius: BorderRadius.circular(8)),
          child: TextField(
            controller: texte,
            focusNode: focus,
            maxLines: null,
            onChanged: (_) => setState(() {}),
            showCursor: widget.clavier == null,
            cursorColor: c.texte,
            style: style,
            decoration: const InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none),
          ),
        ),
      ]),
      Text(limite ? 'Limite atteinte · Votre texte est conservé' : '$n caractère${n > 1 ? 's' : ''}', style: YannText.regular11h16.copyWith(color: c.texteSecondaire)),
      if (!actif) ...[
        if (widget.miseEnForme || citation)
          Wrap(spacing: 8, runSpacing: 8, children: [
            const PastilleCreation('Gras'),
            const PastilleCreation('Italique'),
            const PastilleCreation('Liste'),
            PastilleCreation('Citation', active: citation, onTap: () => setState(() => citation = !citation)),
            const PastilleCreation('Alignement'),
          ]),
        ...switch (etat) {
          EtatMemo.brouillon => [const NoticeCreation('Brouillon enregistré', 'Dernière sauvegarde il y a quelques secondes')],
          EtatMemo.erreur => [const NoticeCreation('Impossible d’enregistrer le Mémo', 'Votre texte est conservé. Réessayez sans le ressaisir.')],
          EtatMemo.chargement => [const NoticeCreation('Préparation du Mémo…', 'Vérification de votre texte.')],
          EtatMemo.confirmation => [
              const NoticeCreation('Confirmer le partage de ce Mémo ?', 'Vérifiez les personnes mentionnées avant l’envoi.'),
              ActionCreation('Confirmer et publier', principale: true, onTap: _publier),
              ActionCreation('Continuer à modifier', onTap: () => setState(() => etat = EtatMemo.normal)),
            ],
          _ => const <Widget>[],
        },
        if (etat != EtatMemo.confirmation) ...(widget.options || limite)
            ? [
                LigneOption(icone: YannIcons.oeil, libelle: 'Aperçu dans le fil', onTap: () => setState(() => apercu = true)),
                LigneOption(icone: YannIcons.reglagesHorizontaux, libelle: 'Options du Mémo', precision: 'Mentions, hashtags, lieu et collaborateurs', onTap: _hashtags),
                autoriser,
              ]
            : [
                if (actif) OutilsLegende(onMention: _mentionner, onHashtag: _hashtags, onTerminer: focus.unfocus),
                LigneOption(icone: YannIcons.arobase, libelle: 'Mentionner', onTap: _mentionner),
                LigneOption(icone: YannIcons.diese, libelle: 'Hashtags', onTap: _hashtags),
                LigneOption(icone: YannIcons.repere, libelle: 'Localisation', precision: lieu?.nom, onTap: _lieu),
                LigneOption(icone: YannIcons.personnes, libelle: 'Collaborateurs', precision: collaborateurs.isEmpty ? null : collaborateurs.map((p) => '@${p.pseudo}').join(' '), onTap: _collaborateurs),
                LigneOption(icone: YannIcons.etincelles, libelle: 'Assistance IA', onTap: _assistance),
                autoriser,
              ],
      ],
    ];
    return GardeAbandon(
      modifie: texte.text.trim().isNotEmpty && texte.text != widget.texte,
      brouillon: () => {'format': 'text', 'content': texte.text},
      child: SafeArea(
      bottom: widget.clavier == null,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCreation('Nouveau Mémo', action: 'Publier', actionActive: publier, onAction: () {
          focus.unfocus();
          setState(() => etat = EtatMemo.confirmation);
        }),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
            for (final (i, x) in corps.indexed) ...[if (i > 0) const SizedBox(height: 8), x],
          ]),
        ),
        ?widget.clavier,
      ]),
    ),
    );
  }

  Widget _apercu(BuildContext context, String nom, String pseudo) {
    final lignes = texte.text.split(RegExp(r'\n\s*\n'));
    final p = PublicationVue(
      id: 'apercu',
      nom: nom,
      pseudo: pseudo,
      date: 'À l’instant',
      format: FormatPublication.texte,
      avatar: widget.avatar,
      initiales: initialesDe(nom),
      titre: lignes.first.trim(),
      texte: lignes.skip(1).join('\n\n'),
      jaime: widget.compteurs.$1,
      commentaires: widget.compteurs.$2,
      republications: widget.compteurs.$3,
      dateLongue: '3 octobre',
    );
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCreation('Aperçu dans le fil', action: 'Retour', actionActive: true, onAction: () => setState(() => apercu = false), onFermer: () => setState(() => apercu = false)),
        Expanded(child: SingleChildScrollView(child: CartePublication(p: p))),
      ]),
    );
  }
}
