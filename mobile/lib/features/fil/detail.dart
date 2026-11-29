// 03A — section 17 : détail de publication (photo, Combiné, indisponible).
import 'lecture_combine.dart';
import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'commentaires.dart';
import 'fil_screen.dart' show publicationDepuisApi;

/// Partie d'un Combiné telle qu'affichée dans le détail.
class PartieCombine {
  const PartieCombine({required this.type, this.titre = '', this.texte = '', this.image, this.compacte = false});
  /// « Post », « Mémo », « Vidéo ».
  final String type;
  final String titre, texte;
  final ImageProvider? image;
  /// Ligne compacte (vignette 72 × 64) plutôt qu'image pleine largeur.
  final bool compacte;
}

/// Parties d'un Combiné depuis `extra.parts` (même lecture que le site).
List<PartieCombine> partiesDepuisApi(Object? source, String Function(String) absolue) {
  if (source is! Map) return const [];
  var x = source['extra'];
  try {
    if (x is String) x = jsonDecode(x);
  } catch (_) {
    return const [];
  }
  if (x is! Map || x['parts'] is! List) return const [];
  var images = 0;
  return [
    for (final p in (x['parts'] as List).whereType<Map>())
      if (p['kind'] == 'text')
        (() {
          final t = '${p['text'] ?? ''}'.trim();
          final i = t.indexOf('\n');
          return PartieCombine(type: 'Mémo', titre: i > 0 ? t.substring(0, i).trim() : '', texte: i > 0 ? t.substring(i + 1).trim() : t);
        })()
      else
        PartieCombine(
          type: p['kind'] == 'video' ? 'Vidéo' : 'Post',
          titre: '${p['text'] ?? ''}'.trim(),
          image: p['url'] is String ? NetworkImage(absolue(p['url'] as String)) : null,
          compacte: images++ > 0,
        ),
  ];
}

class ApercuCommentaire {
  const ApercuCommentaire(this.pseudo, this.texte, {this.initiales = '', this.avatar});
  final String pseudo, texte, initiales;
  final ImageProvider? avatar;
}

/// Écran « Publication » / « Combiné » : en-tête 56, publication, commentaires.
class DetailPublication extends StatefulWidget {
  const DetailPublication({
    super.key,
    required this.id,
    this.p,
    this.parties,
    this.apercu,
    this.indisponible = false,
    this.lieu = '',
  });
  final String id;
  final PublicationVue? p;
  final List<PartieCombine>? parties;
  /// Captures : deux premiers commentaires imposés (sinon chargés).
  final List<ApercuCommentaire>? apercu;
  final bool indisponible;
  final String lieu;

  static Future<void> ouvrir(BuildContext context, PublicationVue p, {Destination actif = Destination.accueil}) {
    final s = SessionScope.of(context);
    return Navigator.of(context).push(MaterialPageRoute(
      builder: (context) => Scaffold(
        body: DetailPublication(id: p.id, p: p, parties: partiesDepuisApi(p.source, s.api.mediaUrl)),
        bottomNavigationBar: NavigationInferieure(
          active: actif,
          initiales: initialesDe(s.name),
          onChoisir: (_) => Navigator.of(context).popUntil((r) => r.isFirst),
        ),
      ),
    ));
  }

  @override
  State<DetailPublication> createState() => _DetailPublicationState();
}

class _DetailPublicationState extends State<DetailPublication> {
  late PublicationVue? p = widget.p;
  late List<PartieCombine> parties = widget.parties ?? const [];
  late List<ApercuCommentaire> apercu = widget.apercu ?? const [];
  late bool indisponible = widget.indisponible;

  @override
  void initState() {
    super.initState();
    if (!indisponible && widget.apercu == null) WidgetsBinding.instance.addPostFrameCallback((_) => unawaited(_charger()));
  }

  Session get _s => SessionScope.of(context);

  Future<void> _charger() async {
    try {
      final r = await _s.api.get('/api/social/posts/${widget.id}', _s.identity);
      if (r is Map) {
        final n = publicationDepuisApi(Map<String, dynamic>.from(r), _s.api.mediaUrl);
        if (mounted && n != null) {
          setState(() {
            p = n;
            parties = partiesDepuisApi(r, _s.api.mediaUrl);
          });
        }
      }
    } catch (_) {
      if (mounted && p == null) setState(() => indisponible = true);
    }
    try {
      final r = await _s.api.get('/api/social/posts/${widget.id}/comments', _s.identity);
      final l = [for (final c in (r is List ? r : const [])) commentaireDepuisApi(c, _s.api.mediaUrl)].whereType<CommentaireVue>().where((c) => c.parent == null);
      if (mounted) setState(() => apercu = [for (final c in l.take(2)) ApercuCommentaire(c.pseudo, c.texte, initiales: c.initiales, avatar: c.avatar)]);
    } catch (_) {}
  }

  void _maj(PublicationVue n) => setState(() => p = n);

  Future<void> _jaime() async {
    final q = p!;
    _maj(q.copie(aime: !q.aime, jaime: q.jaime + (q.aime ? -1 : 1)));
    try {
      await _s.api.post('/api/social/posts/${q.id}/like', _s.identity);
    } catch (_) {
      if (mounted) _maj(q);
    }
  }

  Future<void> _enregistrer() async {
    final q = p!;
    _maj(q.copie(enregistre: !q.enregistre));
    try {
      await _s.api.post('/api/favorites/toggle', {..._s.identity, 'itemType': 'post', 'itemId': q.id});
    } catch (_) {
      if (mounted) _maj(q);
    }
  }

  void _commentaires() => PanneauCommentaires.ouvrir(context, postId: widget.id, total: p?.commentaires);

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final q = p;
    final combine = q?.format == FormatPublication.combine;
    return ColoredBox(
      color: c.fond,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(height: MediaQuery.paddingOf(context).top),
        SizedBox(
          height: 56,
          child: Row(children: [
            const SizedBox(width: 16),
            Touche(
              libelle: 'Retour',
              onTap: () => Navigator.maybePop(context),
              child: BrainetIcon(BrainetIcons.retour, taille: 22, epaisseur: 1.7, couleur: c.texte),
            ),
            Expanded(child: Semantics(header: true, child: Text(combine ? 'Combiné' : 'Publication', style: BrainetText.semi15.copyWith(color: c.texte)))),
            Touche(libelle: 'Options', child: TroisPoints(couleur: c.texte)),
          ]),
        ),
        Expanded(
          child: indisponible || q == null
              ? (indisponible
                  ? Align(
                      alignment: Alignment.topCenter,
                      child: SizedBox(
                        height: 600,
                        child: Center(
                          child: EtatContenu(icone: BrainetIcons.fichierBarre, titre: 'Publication indisponible', texte: 'Elle a été supprimée ou vous n’y avez plus accès.'),
                        ),
                      ),
                    )
                  : const SizedBox.shrink())
              : ListView(padding: EdgeInsets.zero, children: [
                  AuteurPublication(p: q),
                  if (combine) ..._combine(c, q) else ..._photo(c, q),
                ]),
        ),
      ]),
    );
  }

  ActionsSociales _actions(PublicationVue q) => ActionsSociales(p: q, onJaime: _jaime, onCommenter: _commentaires, onEnregistrer: _enregistrer);

  List<Widget> _photo(BrainetColors c, PublicationVue q) => [
        if (q.media != null)
          Container(height: 210, decoration: BoxDecoration(color: c.surface, image: DecorationImage(image: q.media!, fit: BoxFit.cover))),
        _actions(q),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 2, 16, 12),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text('${q.jaime} J’aime', style: BrainetText.medium13.copyWith(color: c.texte)),
            if (q.texte.isNotEmpty) ...[
              const SizedBox(height: 6),
              Text.rich(
                TextSpan(children: [TextSpan(text: q.pseudo, style: BrainetText.semi13), TextSpan(text: ' ${q.texte}')]),
                style: BrainetText.regular13.copyWith(color: c.texte),
              ),
            ],
            const SizedBox(height: 6),
            GestureDetector(
              onTap: _commentaires,
              child: Text(q.commentaires == 0 ? 'Aucun commentaire' : 'Voir les ${q.commentaires} commentaires', style: BrainetText.regular13.copyWith(color: c.texteSecondaire)),
            ),
            const SizedBox(height: 6),
            Text([q.dateLongue, if (q.traduisible) 'Voir la traduction'].where((e) => e.isNotEmpty).join(' · '), style: BrainetText.moment10.copyWith(color: c.texteSecondaire)),
          ]),
        ),
        if (apercu.isNotEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              for (final a in apercu) ...[
                SizedBox(
                  height: 42,
                  child: Row(children: [
                    AvatarBrainet(taille: 28, image: a.avatar, initiales: a.initiales, styleInitiales: BrainetText.initiales10),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('@${a.pseudo}', maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.onglet11Actif.copyWith(color: c.texte)),
                        Text(a.texte, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.petit12.copyWith(color: c.texte)),
                      ]),
                    ),
                  ]),
                ),
                const SizedBox(height: 6),
              ],
              GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: _commentaires,
                child: SizedBox(
                  height: 44,
                  child: Align(alignment: Alignment.centerLeft, child: Text('Voir tous les commentaires', style: BrainetText.medium13.copyWith(color: c.texte))),
                ),
              ),
            ]),
          ),
      ];

  List<Widget> _combine(BrainetColors c, PublicationVue q) {
    final n = parties.length;
    return [
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text(q.surtitre, style: BrainetText.onglet11.copyWith(color: c.texteSecondaire)),
          const SizedBox(height: 6),
          Text(q.titre, style: BrainetText.titre23.copyWith(color: c.texte)),
          const SizedBox(height: 6),
          if (n > 0) ...[
            Text('Partie 1 sur $n', style: BrainetText.petit12.copyWith(color: c.texteSecondaire)),
            const SizedBox(height: 6),
            Row(children: [
              for (var i = 0; i < n; i++) ...[
                if (i > 0) const SizedBox(width: 4),
                Expanded(child: Container(height: 2, color: i == 0 ? c.texte : c.bordure)),
              ],
            ]),
          ],
        ]),
      ),
      for (var i = 0; i < n; i++) ...[
        if (i > 0) const SizedBox(height: 10),
        Semantics(
          button: true,
          label: 'Lire la partie ${i + 1}',
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: LectureCombineEnDirect(parties: parties, depart: i, titre: q.titre.isEmpty ? 'Combiné' : q.titre)))),
            child: _partie(c, i + 1, parties[i]),
          ),
        ),
      ],
      _actions(q),
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Text('${q.jaime} J’aime · ${q.commentaires} commentaires', style: BrainetText.medium13.copyWith(color: c.texte)),
      ),
      const SizedBox(height: 16),
    ];
  }

  Widget _partie(BrainetColors c, int rang, PartieCombine p) {
    final num = rang.toString().padLeft(2, '0');
    if (p.type == 'Mémo') {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text('$num · Mémo', style: BrainetText.onglet11.copyWith(color: c.texteSecondaire)),
          const SizedBox(height: 5),
          if (p.titre.isNotEmpty) ...[Text(p.titre, style: BrainetText.titre16.copyWith(color: c.texte)), const SizedBox(height: 5)],
          Text(p.texte, style: BrainetText.regular13.copyWith(color: c.texte)),
        ]),
      );
    }
    if (p.compacte) {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(
            width: 72,
            height: 64,
            decoration: BoxDecoration(color: c.surface, image: p.image == null ? null : DecorationImage(image: p.image!, fit: BoxFit.cover)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(top: 3),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('$num · ${p.type}', style: BrainetText.onglet11.copyWith(color: c.texteSecondaire)),
                const SizedBox(height: 4),
                Text(p.titre, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.semi14.copyWith(color: c.texte)),
                if (p.texte.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(p.texte, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.onglet11.copyWith(color: c.texteSecondaire)),
                ],
              ]),
            ),
          ),
        ]),
      );
    }
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Text(p.titre.isEmpty ? '$num · ${p.type}' : '$num · ${p.type} — ${p.titre}', maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.medium13.copyWith(color: c.texte)),
      ),
      const SizedBox(height: 6),
      Container(height: 154, decoration: BoxDecoration(color: c.surface, image: p.image == null ? null : DecorationImage(image: p.image!, fit: BoxFit.cover))),
    ]);
  }
}
