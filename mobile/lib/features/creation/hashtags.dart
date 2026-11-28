// 07A — section 65 : « Ajouter des hashtags » (suggestions, recherche,
// aucun résultat, nouveau hashtag, limite, chargement, caractères incompatibles).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'creation_screen.dart';
import 'galerie.dart' show NoticeCreation;

enum EtatHashtags { suggestions, recherche, aucun, nouveau, limite, chargement }

class HashtagsScreen extends StatefulWidget {
  const HashtagsScreen({
    super.key,
    this.suggestions = const ['photographie', 'lomé', 'création', 'voyage', 'brainet'],
    this.selection = const ['photographie', 'voyage'],
    this.coches = const ['photographie'],
    this.recents = const ['photographie', 'voyage'],
    this.requete = '',
    this.etat = EtatHashtags.suggestions,
    this.clavier,
    this.maximum = 30,
    this.onTerminer,
  });
  final List<String> suggestions, selection, recents;
  /// Suggestions marquées d'une coche (déjà ajoutées depuis la liste).
  final List<String> coches;
  final String requete;
  final EtatHashtags etat;
  final Widget? clavier;
  final int maximum;
  final ValueChanged<List<String>>? onTerminer;
  @override
  State<HashtagsScreen> createState() => _HashtagsScreenState();
}

class _HashtagsScreenState extends State<HashtagsScreen> {
  late final requete = TextEditingController(text: widget.requete);
  final focus = FocusNode();
  late List<String> selection = widget.selection;
  late List<String> coches = widget.coches;
  late EtatHashtags etat = widget.etat;
  late List<String> liste = widget.suggestions;

  static final _valide = RegExp(r'^[\p{L}\p{N}_]+$', unicode: true);

  @override
  void initState() {
    super.initState();
    focus.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    requete.dispose();
    focus.dispose();
    super.dispose();
  }

  String get _saisi => requete.text.trim().replaceFirst(RegExp(r'^#'), '');
  bool get _incompatible => requete.text.trim().isNotEmpty && !_valide.hasMatch(_saisi);

  void _ajouter(String h) => setState(() {
        if (coches.contains(h)) {
          coches = [...coches]..remove(h);
          selection = [...selection]..remove(h);
          if (etat == EtatHashtags.limite) etat = EtatHashtags.suggestions;
        } else if (selection.length >= widget.maximum) {
          etat = EtatHashtags.limite;
        } else {
          coches = [...coches, h];
          if (!selection.contains(h)) selection = [...selection, h];
        }
      });

  void _saisie(String v) {
    final q = v.trim().replaceFirst(RegExp(r'^#'), '').toLowerCase();
    setState(() {
      if (q.isEmpty) {
        etat = EtatHashtags.suggestions;
        liste = widget.suggestions;
      } else if (widget.suggestions.any((s) => s.toLowerCase().contains(q))) {
        etat = EtatHashtags.recherche;
        liste = widget.suggestions.where((s) => s.toLowerCase().contains(q)).toList();
      } else {
        etat = EtatHashtags.aucun;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final info = BrainetText.regular13h189.copyWith(color: c.texteSecondaire);
    final actif = widget.clavier != null || focus.hasFocus || _incompatible;
    final style = BrainetText.regular15.copyWith(color: c.texte);
    Widget ligne(String h) => LigneOption(
          icone: BrainetIcons.diese,
          libelle: '#$h',
          fin: BrainetIcon(coches.contains(h) ? BrainetIcons.coche : BrainetIcons.plus, taille: 20, couleur: c.texte),
          onTap: () => _ajouter(h),
        );
    final corps = <Widget>[
      Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('Rechercher ou créer un hashtag', style: BrainetText.medium13.copyWith(color: c.texteSecondaire)),
        const SizedBox(height: 8),
        Container(
          constraints: const BoxConstraints(minHeight: 52),
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
          foregroundDecoration: BoxDecoration(border: Border.all(color: actif ? c.texte : c.bordure), borderRadius: BorderRadius.circular(8)),
          child: TextField(
            controller: requete,
            focusNode: focus,
            onChanged: _saisie,
            showCursor: widget.clavier == null,
            cursorColor: c.texte,
            style: style,
            decoration: const InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none),
          ),
        ),
        if (_incompatible) ...[
          const SizedBox(height: 8),
          Text('Un hashtag ne doit pas contenir d’espace ou de caractères incompatibles.', style: BrainetText.regular12.copyWith(height: 1.45, color: c.texte)),
        ],
      ]),
      Semantics(header: true, child: Text('Hashtags sélectionnés', style: BrainetText.semi13.copyWith(height: 1.45, color: c.texte))),
      Wrap(spacing: 8, runSpacing: 8, children: [
        for (final h in selection)
          PastilleCreation('#$h ×', onTap: () => setState(() {
                selection = [...selection]..remove(h);
                coches = [...coches]..remove(h);
              })),
      ]),
      if (etat == EtatHashtags.aucun) ...[
        const NoticeCreation('Aucun hashtag correspondant', 'Vous pouvez créer un hashtag sans espace.'),
        LigneOption(icone: BrainetIcons.plus, libelle: 'Créer #$_saisi', onTap: () => setState(() => etat = EtatHashtags.nouveau)),
      ] else if (etat == EtatHashtags.nouveau) ...[
        LigneOption(
          icone: BrainetIcons.plus,
          libelle: 'Créer #$_saisi',
          precision: 'Nouveau hashtag',
          fin: BrainetIcon(BrainetIcons.coche, taille: 20, couleur: c.texte),
          onTap: () => _ajouter(_saisi),
        ),
        Text('Ce hashtag sera ajouté à votre sélection après confirmation.', style: info),
      ] else if (etat == EtatHashtags.chargement) ...[
        const NoticeCreation('Chargement des suggestions…', 'Vos hashtags sélectionnés sont conservés.'),
      ] else ...[
        if (etat == EtatHashtags.limite) const NoticeCreation('Limite de hashtags atteinte', 'Retirez un hashtag pour en ajouter un autre.'),
        Text(etat == EtatHashtags.recherche ? 'Suggestions pour votre recherche' : 'Suggestions liées à votre texte', style: info),
        for (final h in liste) ligne(h),
        if (etat != EtatHashtags.recherche) Text('Récents · ${widget.recents.map((h) => '#$h').join(' · ')}', style: info),
      ],
    ];
    return SafeArea(
      bottom: widget.clavier == null,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCreation(
          'Ajouter des hashtags',
          retour: true,
          action: 'Terminer',
          actionActive: !_incompatible,
          onAction: () {
            widget.onTerminer?.call(selection);
            Navigator.maybePop(context, selection);
          },
        ),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
            for (final (i, x) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), x],
          ]),
        ),
        ?widget.clavier,
      ]),
    );
  }
}
