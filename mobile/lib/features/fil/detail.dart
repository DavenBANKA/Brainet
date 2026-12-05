// 03A — section 17 : détail de publication (photo, Combiné, indisponible).
import 'package:cached_network_image/cached_network_image.dart';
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
  const PartieCombine({required this.type, this.titre = '', this.texte = '', this.image, this.video, this.compacte = false});
  /// « Post », « Mémo », « Vidéo ».
  final String type;
  final String titre, texte;
  final ImageProvider? image;
  /// Adresse de la vidéo d'une partie « Vidéo » (lue dans le lecteur).
  final String? video;
  /// Ligne compacte (vignette 72 × 64) plutôt qu'image pleine largeur.
  final bool compacte;
}

/// Parties d'un Combiné. Deux formes existent :
/// - `extra.parts` (site) : `{kind: text|image|video, text, url}` ;
/// - `parts` (API /api/social/combined) : `{type: memo|text|image|video, content, mediaUrl}`.
List<PartieCombine> partiesDepuisApi(Object? source, String Function(String) absolue) {
  if (source is! Map) return const [];
  List? liste = source['parts'] is List ? source['parts'] as List : null;
  if (liste == null) {
    var x = source['extra'];
    try {
      if (x is String) x = jsonDecode(x);
    } catch (_) {
      x = null;
    }
    if (x is Map && x['parts'] is List) liste = x['parts'] as List;
  }
  if (liste == null) return const [];
  var images = 0;
  final out = <PartieCombine>[];
  for (final p in liste.whereType<Map>()) {
    final genre = '${p['kind'] ?? p['type'] ?? ''}';
    final texte = '${p['text'] ?? p['content'] ?? ''}'.trim();
    final url = '${p['url'] ?? p['mediaUrl'] ?? p['media_url'] ?? ''}'.trim();
    if (genre == 'text' || genre == 'memo' || url.isEmpty) {
      if (texte.isEmpty) continue;
      final i = texte.indexOf('\n');
      out.add(PartieCombine(type: 'Mémo', titre: i > 0 ? texte.substring(0, i).trim() : '', texte: i > 0 ? texte.substring(i + 1).trim() : texte));
      continue;
    }
    final video = genre == 'video';
    final vignette = '${p['thumbnailUrl'] ?? p['thumbnail_url'] ?? ''}'.trim();
    out.add(PartieCombine(
      type: video ? 'Vidéo' : 'Post',
      titre: texte,
      image: video ? (vignette.isEmpty ? null : CachedNetworkImageProvider(absolue(vignette))) : CachedNetworkImageProvider(absolue(url)),
      video: video ? absolue(url) : null,
      compacte: images++ > 0,
    ));
  }
  return out;
}

/// Parties d'un Combiné, chargées depuis l'API quand la publication ne les contient pas.
Future<List<PartieCombine>> chargerParties(Session s, Object? source, String id) async {
  final locales = partiesDepuisApi(source, s.api.mediaUrl);
  if (locales.isNotEmpty || id.isEmpty) return locales;
  try {
    return partiesDepuisApi(await s.api.get('/api/social/combined/$id'), s.api.mediaUrl);
  } catch (_) {
    return const [];
  }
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
          if (parties.isEmpty && n.format == FormatPublication.combine) {
            final l = await chargerParties(_s, r, widget.id);
            if (mounted && l.isNotEmpty) setState(() => parties = l);
          }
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
    final c = YannColors.of(context);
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
              child: YannIcon(YannIcons.retour, taille: 22, epaisseur: 1.7, couleur: c.texte),
            ),
            Expanded(child: Semantics(header: true, child: Text(combine ? 'Combiné' : 'Publication', style: YannText.semi15.copyWith(color: c.texte)))),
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
                          child: EtatContenu(icone: YannIcons.fichierBarre, titre: 'Publication indisponible', texte: 'Elle a été supprimée ou vous n’y avez plus accès.'),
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

  List<Widget> _photo(YannColors c, PublicationVue q) => [
        if (q.media != null)
          Container(height: 210, decoration: BoxDecoration(color: c.surface, image: DecorationImage(image: q.media!, fit: BoxFit.cover))),
        _actions(q),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 2, 16, 12),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text('${q.jaime} J’aime', style: YannText.medium13.copyWith(color: c.texte)),
            if (q.texte.isNotEmpty) ...[
              const SizedBox(height: 6),
              Text.rich(
                TextSpan(children: [TextSpan(text: q.pseudo, style: YannText.semi13), TextSpan(text: ' ${q.texte}')]),
                style: YannText.regular13.copyWith(color: c.texte),
              ),
            ],
            const SizedBox(height: 6),
            GestureDetector(
              onTap: _commentaires,
              child: Text(q.commentaires == 0 ? 'Aucun commentaire' : 'Voir les ${q.commentaires} commentaires', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
            ),
            const SizedBox(height: 6),
            Text([q.dateLongue, if (q.traduisible) 'Voir la traduction'].where((e) => e.isNotEmpty).join(' · '), style: YannText.moment10.copyWith(color: c.texteSecondaire)),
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
                    AvatarYann(taille: 28, image: a.avatar, initiales: a.initiales, styleInitiales: YannText.initiales10),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('@${a.pseudo}', maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.onglet11Actif.copyWith(color: c.texte)),
                        Text(a.texte, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.petit12.copyWith(color: c.texte)),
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
                  child: Align(alignment: Alignment.centerLeft, child: Text('Voir tous les commentaires', style: YannText.medium13.copyWith(color: c.texte))),
                ),
              ),
            ]),
          ),
      ];

  List<Widget> _combine(YannColors c, PublicationVue q) {
    final n = parties.length;
    return [
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text(q.surtitre, style: YannText.onglet11.copyWith(color: c.texteSecondaire)),
          const SizedBox(height: 6),
          Text(q.titre, style: YannText.titre23.copyWith(color: c.texte)),
          const SizedBox(height: 6),
          if (n > 0) ...[
            Text('Partie 1 sur $n', style: YannText.petit12.copyWith(color: c.texteSecondaire)),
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
        child: Text('${q.jaime} J’aime · ${q.commentaires} commentaires', style: YannText.medium13.copyWith(color: c.texte)),
      ),
      const SizedBox(height: 16),
    ];
  }

  Widget _partie(YannColors c, int rang, PartieCombine p) {
    final num = rang.toString().padLeft(2, '0');
    if (p.type == 'Mémo') {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text('$num · Mémo', style: YannText.onglet11.copyWith(color: c.texteSecondaire)),
          const SizedBox(height: 5),
          if (p.titre.isNotEmpty) ...[Text(p.titre, style: YannText.titre16.copyWith(color: c.texte)), const SizedBox(height: 5)],
          Text(p.texte, style: YannText.regular13.copyWith(color: c.texte)),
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
                Text('$num · ${p.type}', style: YannText.onglet11.copyWith(color: c.texteSecondaire)),
                const SizedBox(height: 4),
                Text(p.titre, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.semi14.copyWith(color: c.texte)),
                if (p.texte.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(p.texte, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.onglet11.copyWith(color: c.texteSecondaire)),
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
        child: Text(p.titre.isEmpty ? '$num · ${p.type}' : '$num · ${p.type} — ${p.titre}', maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.medium13.copyWith(color: c.texte)),
      ),
      const SizedBox(height: 6),
      Container(height: 154, decoration: BoxDecoration(color: c.surface, image: p.image == null ? null : DecorationImage(image: p.image!, fit: BoxFit.cover))),
    ]);
  }
}
