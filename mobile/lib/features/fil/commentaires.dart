// 03A — section 18 : panneau « Commentaires » (partiel, développé, clavier, envoi, échec, vide).
import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/pictos.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';

/// Un commentaire tel qu'affiché.
class CommentaireVue {
  const CommentaireVue({
    required this.id,
    required this.pseudo,
    required this.texte,
    this.moment = '',
    this.initiales = '',
    this.avatar,
    this.jaime = 0,
    this.aime = false,
    this.envoi = false,
    this.parent,
  });
  final String id, pseudo, texte, moment, initiales;
  final ImageProvider? avatar;
  final int jaime;
  final bool aime;
  /// Envoi en cours (« Envoi en cours… » à la place des infos).
  final bool envoi;
  final String? parent;

  CommentaireVue copie({int? jaime, bool? aime, bool? envoi, String? id}) => CommentaireVue(
        id: id ?? this.id,
        pseudo: pseudo,
        texte: texte,
        moment: moment,
        initiales: initiales,
        avatar: avatar,
        jaime: jaime ?? this.jaime,
        aime: aime ?? this.aime,
        envoi: envoi ?? this.envoi,
        parent: parent,
      );
}

/// « 2 h », « 48 min », « 3 j » (méta des commentaires).
String momentCourt(DateTime d, [DateTime? maintenant]) {
  final s = (maintenant ?? DateTime.now()).difference(d).inSeconds;
  if (s < 60) return 'À l’instant';
  if (s < 3600) return '${s ~/ 60} min';
  if (s < 86400) return '${s ~/ 3600} h';
  if (s < 86400 * 7) return '${s ~/ 86400} j';
  return '${s ~/ (86400 * 7)} sem.';
}

CommentaireVue? commentaireDepuisApi(Object? brut, String Function(String) absolue) {
  if (brut is! Map) return null;
  final c = Map<String, dynamic>.from(brut);
  final a = c['author'] is Map ? Map<String, dynamic>.from(c['author']) : <String, dynamic>{};
  final nom = '${a['displayName'] ?? a['name'] ?? [a['first_name'], a['last_name']].where((e) => e != null && '$e'.isNotEmpty).join(' ')}'.trim();
  final pseudo = '${a['username'] ?? (nom.isEmpty ? 'membre' : nom.toLowerCase().replaceAll(RegExp(r'[^a-z0-9]+'), '.'))}';
  final av = a['avatar_url'] ?? a['avatarUrl'];
  final n = c['likes_count'];
  return CommentaireVue(
    id: '${c['id']}',
    pseudo: pseudo,
    texte: '${c['content'] ?? ''}',
    moment: momentCourt(DateTime.tryParse('${c['created_at'] ?? ''}')?.toLocal() ?? DateTime.now()),
    initiales: initialesDe(nom.isEmpty ? pseudo : nom),
    avatar: av is String && av.isNotEmpty ? NetworkImage(absolue(av)) : null,
    jaime: n is num ? n.toInt() : int.tryParse('${n ?? 0}') ?? 0,
    aime: c['is_liked'] == true,
    parent: c['parent_id'] == null ? null : '${c['parent_id']}',
  );
}

enum EtatCommentaires { charge, chargement, vide, erreur }

/// Panneau « Commentaires » : poignée, titre + compteur, liste, rédaction fixe.
class PanneauCommentaires extends StatefulWidget {
  const PanneauCommentaires({
    super.key,
    this.opaciteVoile = 0.65,
    required this.postId,
    this.total,
    this.commentaires,
    this.etat,
    this.developpe = false,
    this.brouillon = '',
    this.echec = false,
    this.initiales = '',
    this.avatar,
    this.onRepondre,
    this.parent,
    this.repondreA,
  });
  /// Opacité du voile (Reels : 55 %).
  final double opaciteVoile;
  final String postId;
  final int? total;
  /// Captures : liste et état imposés (pas d'appel serveur).
  final List<CommentaireVue>? commentaires;
  final EtatCommentaires? etat;
  final bool developpe;
  final String brouillon;
  final bool echec;
  final String initiales;
  final ImageProvider? avatar;
  final void Function(CommentaireVue c)? onRepondre;
  /// Mode « Réponses » : commentaire parent en tête, réponses en retrait.
  final CommentaireVue? parent;
  /// Pseudo visé par la réponse en cours (ligne « Réponse à @… · Annuler »).
  final String? repondreA;

  /// Ouvre le panneau au-dessus de l'écran courant (voile noir 65 %).
  static Future<int?> ouvrir(BuildContext context, {required String postId, int? total, CommentaireVue? parent}) {
    final s = SessionScope.of(context);
    return Navigator.of(context).push<int>(PageRouteBuilder(
      opaque: false,
      barrierDismissible: true,
      barrierColor: Colors.transparent,
      barrierLabel: parent == null ? 'Fermer les commentaires' : 'Fermer les réponses',
      pageBuilder: (context, __, ___) => PanneauCommentaires(
        postId: postId,
        total: total,
        parent: parent,
        repondreA: parent?.pseudo,
        initiales: initialesDe(s.name),
        onRepondre: null,
      ),
      transitionsBuilder: (_, a, __, child) => SlideTransition(
        position: Tween(begin: const Offset(0, 1), end: Offset.zero).animate(CurvedAnimation(parent: a, curve: Curves.easeOutCubic)),
        child: child,
      ),
    ));
  }

  @override
  State<PanneauCommentaires> createState() => PanneauCommentairesState();
}

class PanneauCommentairesState extends State<PanneauCommentaires> {
  late List<CommentaireVue> liste = widget.commentaires ?? const [];
  late EtatCommentaires etat = widget.etat ?? (widget.commentaires == null ? EtatCommentaires.chargement : (liste.isEmpty ? EtatCommentaires.vide : EtatCommentaires.charge));
  late bool developpe = widget.developpe;
  late bool echec = widget.echec;
  late final saisie = TextEditingController(text: widget.brouillon)..addListener(() => setState(() {}));
  final focus = FocusNode();
  late int total = widget.total ?? liste.length;
  late String? repondreA = widget.repondreA;
  bool replie = false;
  /// Instagram : réponses rangées sous leur commentaire racine, dépliées à la demande.
  Map<String, List<CommentaireVue>> reps = {};
  final ouverts = <String>{};
  /// Commentaire racine auquel la saisie répond (fil principal).
  String? cible;
  bool get reponses => widget.parent != null;
  bool get envoiEnCours => liste.any((c) => c.envoi);

  @override
  void initState() {
    super.initState();
    focus.addListener(() => setState(() {}));
    if (widget.commentaires == null) WidgetsBinding.instance.addPostFrameCallback((_) => charger());
  }

  @override
  void dispose() {
    saisie.dispose();
    focus.dispose();
    super.dispose();
  }

  Session get _s => SessionScope.of(context);

  Future<void> charger() async {
    setState(() => etat = EtatCommentaires.chargement);
    try {
      final r = await _s.api.get('/api/social/posts/${widget.postId}/comments', _s.identity);
      final lignes = r is List ? r : (r is Map && r['comments'] is List ? r['comments'] as List : const []);
      final tous = [for (final c in lignes) commentaireDepuisApi(c, _s.api.mediaUrl)].whereType<CommentaireVue>().toList();
      final l = tous.where((c) => reponses ? c.parent == widget.parent!.id : c.parent == null).toList();
      final parents = {for (final c in tous) c.id: c.parent};
      String racine(String id) {
        var k = id;
        for (var n = 0; n < 20 && parents[k] != null; n++) {
          k = parents[k]!;
        }
        return k;
      }
      final rangs = <String, List<CommentaireVue>>{};
      if (!reponses) {
        for (final c in tous.where((c) => c.parent != null)) {
          rangs.putIfAbsent(racine(c.id), () => []).add(c);
        }
      }
      if (!mounted) return;
      setState(() {
        reps = rangs;
        liste = l;
        total = widget.total ?? (reponses ? l.length : lignes.length);
        etat = l.isEmpty ? EtatCommentaires.vide : EtatCommentaires.charge;
      });
    } catch (_) {
      if (mounted) setState(() => etat = EtatCommentaires.erreur);
    }
  }

  Future<void> envoyer() async {
    final texte = saisie.text.trim();
    if (texte.isEmpty || envoiEnCours) return;
    final dest = reponses ? null : cible;
    final provisoire = CommentaireVue(id: 'envoi', pseudo: _s.username, texte: texte, initiales: widget.initiales, avatar: widget.avatar, envoi: true, parent: dest);
    setState(() {
      echec = false;
      if (dest != null) {
        reps = {...reps, dest: [...?reps[dest], provisoire]};
        ouverts.add(dest);
      } else {
        liste = [...liste, provisoire];
      }
      etat = EtatCommentaires.charge;
    });
    try {
      final r = await _s.api.post('/api/social/posts/${widget.postId}/comments', {
        'authorId': _s.id,
        'authorType': _s.identity['userType'],
        'content': texte,
        if (widget.parent != null) 'parentId': widget.parent!.id else if (dest != null) 'parentId': dest,
      });
      final c = commentaireDepuisApi(r, _s.api.mediaUrl) ?? provisoire.copie(envoi: false);
      if (!mounted) return;
      saisie.clear();
      setState(() {
        if (dest != null) {
          reps = {...reps, dest: [for (final e in reps[dest]!) e.id == 'envoi' ? c.copie(envoi: false) : e]};
          cible = null;
          repondreA = widget.repondreA;
        } else {
          liste = [for (final e in liste) e.id == 'envoi' ? c.copie(envoi: false) : e];
        }
        total++;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        if (dest != null) reps = {...reps, dest: reps[dest]!.where((e) => e.id != 'envoi').toList()};
        liste = liste.where((e) => e.id != 'envoi').toList();
        etat = liste.isEmpty ? EtatCommentaires.vide : EtatCommentaires.charge;
        echec = true;
      });
    }
  }

  /// « Répondre » : la saisie s'ouvre avec « @pseudo » (Instagram), rattachée au commentaire racine.
  void repondre(CommentaireVue k, String racine) {
    setState(() {
      repondreA = k.pseudo;
      cible = racine;
    });
    final t = '@${k.pseudo} ';
    saisie.value = TextEditingValue(text: t, selection: TextSelection.collapsed(offset: t.length));
    focus.requestFocus();
  }

  void annulerReponse() {
    focus.unfocus();
    final t = '@${repondreA ?? ''} ';
    if (saisie.text.trim() == t.trim()) saisie.clear();
    setState(() {
      repondreA = widget.repondreA;
      cible = null;
    });
  }

  Future<void> aimerReponse(String racine, int j) async {
    final c = reps[racine]![j];
    void maj(CommentaireVue n) => setState(() => reps = {...reps, racine: [...reps[racine]!]..[j] = n});
    maj(c.copie(aime: !c.aime, jaime: c.jaime + (c.aime ? -1 : 1)));
    try {
      await _s.api.post('/api/social/posts/${widget.postId}/comments/${c.id}/like', _s.identity);
    } catch (_) {
      if (mounted) maj(c);
    }
  }

  Future<void> aimer(int i) async {
    final c = liste[i];
    void maj(CommentaireVue n) => setState(() => liste = [...liste]..[i] = n);
    maj(c.copie(aime: !c.aime, jaime: c.jaime + (c.aime ? -1 : 1)));
    try {
      final r = await _s.api.post('/api/social/posts/${widget.postId}/comments/${c.id}/like', _s.identity);
      if (r is Map && mounted && i < liste.length) {
        final n = r['likes_count'];
        maj(liste[i].copie(aime: r['liked'] is bool ? r['liked'] as bool : null, jaime: n is num ? n.toInt() : null));
      }
    } catch (_) {
      if (mounted && i < liste.length) maj(c);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final mq = MediaQuery.of(context);
    final clavier = mq.viewInsets.bottom;
    final bas = clavier > 0 ? 0.0 : mq.padding.bottom;
    // Partiel : haut à 320 (276 sous la barre système) ; développé ou clavier : 90.
    // Réponses : haut à 140 (96).
    final haut = mq.padding.top + (developpe || clavier > 0 ? 46 : (reponses ? 96 : 276));
    final compteVisible = !reponses || (etat != EtatCommentaires.chargement && etat != EtatCommentaires.erreur);
    return Stack(children: [
      // Voile 65 % sous la barre système (celle-ci reste nette, comme dans le Figma).
      Positioned.fill(
        top: mq.padding.top,
        child: GestureDetector(
          onTap: () => Navigator.maybePop(context),
          child: ColoredBox(color: YannColors.mediaNoir.withValues(alpha: widget.opaciteVoile)),
        ),
      ),
      Positioned(
        left: 0,
        right: 0,
        top: haut,
        bottom: clavier,
        child: Material(
          type: MaterialType.transparency,
          child: Container(
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(color: c.surface, borderRadius: const BorderRadius.vertical(top: Radius.circular(20))),
            // Trait intérieur (Figma) : ne décale pas le contenu.
            foregroundDecoration: BoxDecoration(
              border: Border(top: BorderSide(color: c.bordure)),
              borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              GestureDetector(
                behavior: HitTestBehavior.opaque,
                onVerticalDragEnd: (d) {
                  final v = d.primaryVelocity ?? 0;
                  if (v < -200) setState(() => developpe = true);
                  if (v > 200) developpe && clavier == 0 ? setState(() => developpe = false) : Navigator.maybePop(context);
                },
                onTap: () => setState(() => developpe = !developpe),
                child: Semantics(
                  label: developpe ? 'Réduire le panneau' : 'Agrandir le panneau',
                  button: true,
                  child: SizedBox(
                    height: 24,
                    child: Center(child: Container(width: 36, height: 4, decoration: BoxDecoration(color: c.texteSecondaire, borderRadius: BorderRadius.circular(2)))),
                  ),
                ),
              ),
              SizedBox(
                height: 44,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Row(children: [
                    Semantics(header: true, child: Text(reponses ? 'Réponses' : 'Commentaires', style: YannText.titre17.copyWith(color: c.texte))),
                    if (compteVisible) ...[
                      const SizedBox(width: 8),
                      Text('$total', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
                    ],
                  ]),
                ),
              ),
              Container(height: 1, color: c.bordure),
              Expanded(child: reponses ? _reponses(c) : _liste(c)),
              _redaction(c, bas),
            ]),
          ),
        ),
      ),
    ]);
  }

  /// Mode « Réponses » : parent, « Voir les réponses (n) », filet, réponses ou état, « Masquer les réponses ».
  Widget _reponses(YannColors c) {
    final p = widget.parent!;
    Widget lien(String t, VoidCallback onTap) => _Lien(
          t,
          onTap,
          SizedBox(height: 44, child: Padding(padding: const EdgeInsets.only(left: 60), child: Align(alignment: Alignment.centerLeft, child: Text(t, style: YannText.semi12.copyWith(color: c.texte))))),
        );
    return ListView(padding: EdgeInsets.zero, children: [
      LigneCommentaire(p, onJaime: null, onRepondre: () => setState(() => repondreA = p.pseudo)),
      lien('Voir les réponses (${etat == EtatCommentaires.vide ? 0 : total})', () => setState(() => replie = false)),
      Container(height: 1, color: c.bordure),
      if (!replie)
        ...switch (etat) {
          EtatCommentaires.chargement => [
              Padding(
                padding: const EdgeInsets.all(24),
                child: Semantics(
                  liveRegion: true,
                  child: Column(children: [
                    const SizedBox.square(dimension: 44, child: Center(child: Pictogramme(picChargementVideo))),
                    const SizedBox(height: 14),
                    Text('Chargement des réponses…', textAlign: TextAlign.center, style: YannText.regular13.copyWith(color: c.texteSecondaire)),
                    for (var i = 0; i < 2; i++) ...[
                      const SizedBox(height: 14),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 28),
                        child: Container(height: 48, decoration: BoxDecoration(color: c.bordure, borderRadius: BorderRadius.circular(8))),
                      ),
                    ],
                  ]),
                ),
              ),
            ],
          EtatCommentaires.vide => [
              EtatContenu(icone: YannIcons.bulle, titre: 'Aucune réponse', texte: 'Répondez à ${_prenom(p)} pour poursuivre l’échange.'),
            ],
          EtatCommentaires.erreur => [
              Padding(
                padding: const EdgeInsets.all(20),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  _Alerte('Les réponses n’ont pas pu être chargées.'),
                  const SizedBox(height: 12),
                  BoutonPlein('Réessayer', onTap: charger),
                ]),
              ),
            ],
          EtatCommentaires.charge => [
              for (var i = 0; i < liste.length; i++) LigneCommentaire(liste[i], reponse: true, onJaime: () => aimer(i), onRepondre: () => setState(() => repondreA = liste[i].pseudo)),
              lien('Masquer les réponses', () => setState(() => replie = true)),
            ],
        },
    ]);
  }

  /// « Claire » depuis « claire.photo » (texte de l'état vide).
  static String _prenom(CommentaireVue p) {
    final m = p.pseudo.split(RegExp(r'[._\-]')).first;
    return m.isEmpty ? '@${p.pseudo}' : '${m[0].toUpperCase()}${m.substring(1)}';
  }

  Widget _liste(YannColors c) => switch (etat) {
        EtatCommentaires.chargement => const Center(child: SizedBox.square(dimension: 23, child: Pictogramme(picChargementVideo))),
        EtatCommentaires.vide => Align(
            alignment: Alignment.topCenter,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 92 + 24, 24, 24),
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                YannIcon(YannIcons.bulle, taille: 36, epaisseur: 1.6 * 36 / 24, couleur: c.texte),
                const SizedBox(height: 16),
                Text('Lancez la conversation.', textAlign: TextAlign.center, style: YannText.titre20.copyWith(color: c.texte)),
                const SizedBox(height: 16),
                Text('Soyez la première personne à commenter.', textAlign: TextAlign.center, style: YannText.menu14.copyWith(color: c.texteSecondaire)),
              ]),
            ),
          ),
        EtatCommentaires.erreur => EtatContenu(
            icone: YannIcons.alerte,
            titre: 'Commentaires indisponibles',
            texte: 'Vérifiez votre connexion puis réessayez.',
            action: 'Réessayer',
            onAction: charger,
          ),
        EtatCommentaires.charge => ListView(
            padding: EdgeInsets.zero,
            children: [
              for (var i = 0; i < liste.length; i++) ...[
                LigneCommentaire(liste[i], onJaime: () => aimer(i), onRepondre: () => widget.onRepondre != null ? widget.onRepondre!(liste[i]) : repondre(liste[i], liste[i].id)),
                if ((reps[liste[i].id] ?? const []).isNotEmpty) ...[
                  if (ouverts.contains(liste[i].id))
                    for (var j = 0; j < reps[liste[i].id]!.length; j++)
                      LigneCommentaire(reps[liste[i].id]![j], reponse: true, onJaime: () => aimerReponse(liste[i].id, j), onRepondre: () => repondre(reps[liste[i].id]![j], liste[i].id)),
                  _VoirReponses(
                    ouvert: ouverts.contains(liste[i].id),
                    nombre: reps[liste[i].id]!.length,
                    onTap: () => setState(() => ouverts.contains(liste[i].id) ? ouverts.remove(liste[i].id) : ouverts.add(liste[i].id)),
                  ),
                ],
              ],
              if (echec)
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
                  child: Semantics(
                    liveRegion: true,
                    child: _Alerte('Votre commentaire n’a pas pu être envoyé.'),
                  ),
                ),
            ],
          ),
      };

  Widget _redaction(YannColors c, double bas) {
    final actif = saisie.text.trim().isNotEmpty && !envoiEnCours;
    return Container(
      padding: EdgeInsets.fromLTRB(12, 10, 12, 10 + bas),
      decoration: BoxDecoration(color: c.surface),
      foregroundDecoration: BoxDecoration(border: Border(top: BorderSide(color: c.bordure))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisSize: MainAxisSize.min, children: [
        if (repondreA != null && (cible != null || focus.hasFocus || MediaQuery.viewInsetsOf(context).bottom > 0)) ...[
          SizedBox(
            height: 30,
            child: Row(children: [
              Expanded(child: Text('Réponse à @$repondreA', maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.petit12.copyWith(color: c.texteSecondaire))),
              _Lien('Annuler la réponse', annulerReponse, Icon(Icons.close, size: 16, color: c.texteSecondaire)),
            ]),
          ),
          const SizedBox(height: 6),
        ],
        SizedBox(
          height: 52,
          child: Row(children: [
            AvatarYann(taille: 28, image: widget.avatar, initiales: widget.initiales, styleInitiales: YannText.initiales10),
            const SizedBox(width: 8),
            Expanded(
              child: Container(
                height: 52,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                alignment: Alignment.centerLeft,
                decoration: BoxDecoration(color: c.surfaceSecondaire, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
                // Hors saisie, un texte long se termine par « … » comme dans le Figma.
                child: Stack(alignment: Alignment.centerLeft, children: [
                  if (!focus.hasFocus && saisie.text.isNotEmpty)
                    ExcludeSemantics(child: Text(saisie.text, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.regular15.copyWith(color: c.texteSecondaire))),
                  TextField(
                  focusNode: focus,
                  controller: saisie,
                  maxLines: 1,
                  textInputAction: TextInputAction.send,
                  onSubmitted: (_) => envoyer(),
                  style: YannText.regular15.copyWith(color: !focus.hasFocus && saisie.text.isNotEmpty ? Colors.transparent : c.texteSecondaire),
                  cursorColor: c.texte,
                  decoration: InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none, disabledBorder: InputBorder.none, 
                    hintText: 'Ajouter un commentaire…',
                    hintStyle: YannText.regular15.copyWith(color: c.texteSecondaire),
                  ).copyWith(isDense: true, filled: false),
                ),
                ]),
              ),
            ),
            const SizedBox(width: 8),
            SizedBox(
              width: 96,
              child: Opacity(
                opacity: actif || envoiEnCours ? 1 : 0.32,
                child: BoutonPlein(envoiEnCours ? 'Envoi…' : 'Envoyer', onTap: actif ? envoyer : null),
              ),
            ),
          ]),
        ),
        if (echec) ...[
          const SizedBox(height: 6),
          SizedBox(
            height: 17,
            child: Row(children: [
              Expanded(child: Text('Échec d’envoi. Texte conservé.', style: YannText.onglet11.copyWith(color: c.texteSecondaire))),
              _Lien('Réessayer l’envoi', envoyer, Text('Réessayer', style: YannText.semi12.copyWith(color: c.texte))),
            ]),
          ),
        ],
      ]),
    );
  }
}

/// « Commentaire » (Instagram) : avatar · pseudo + moment · texte · « N J'aime · Répondre » · cœur et compte à droite.
class LigneCommentaire extends StatelessWidget {
  const LigneCommentaire(this.k, {super.key, this.onJaime, this.onRepondre, this.reponse = false});
  final CommentaireVue k;
  /// Réponse : retrait de 52, avatar 26.
  final bool reponse;
  final VoidCallback? onJaime, onRepondre;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final gris = YannText.onglet11.copyWith(color: c.texteSecondaire);
    return Padding(
      padding: EdgeInsets.fromLTRB(reponse ? 60 : 16, 10, 8, 6),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        reponse
            ? AvatarYann(taille: 26, image: k.avatar, initiales: k.initiales, styleInitiales: YannText.initiales10)
            : AvatarYann(taille: 34, image: k.avatar, initiales: k.initiales, styleInitiales: YannText.medium13),
        const SizedBox(width: 10),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text.rich(TextSpan(children: [
              TextSpan(text: k.pseudo, style: YannText.semi12.copyWith(color: c.texte)),
              if (k.moment.isNotEmpty && !k.envoi) TextSpan(text: '  ${k.moment}', style: gris),
            ])),
            const SizedBox(height: 3),
            _TexteMentions(k.texte, style: YannText.regular13.copyWith(color: c.texte)),
            const SizedBox(height: 6),
            if (k.envoi)
              Text('Envoi en cours…', style: gris)
            else
              Row(children: [
                if (k.jaime > 0) ...[Text(k.jaime == 1 ? '1 J’aime' : '${k.jaime} J’aime', style: gris.copyWith(fontWeight: FontWeight.w600)), const SizedBox(width: 16)],
                _Lien('Répondre à @${k.pseudo}', onRepondre, Text('Répondre', style: gris.copyWith(fontWeight: FontWeight.w600))),
              ]),
          ]),
        ),
        Touche(
          libelle: k.aime ? 'Retirer le j’aime' : 'Aimer le commentaire',
          onTap: k.envoi ? null : onJaime,
          child: SizedBox(
            width: 40,
            height: 44,
            child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
              Pictogramme(k.aime ? picJaimeActif : picJaime, taille: const Size(14, 14)),
              if (k.jaime > 0) Padding(padding: const EdgeInsets.only(top: 2), child: Text('${k.jaime}', style: gris.copyWith(fontSize: 10))),
            ]),
          ),
        ),
      ]),
    );
  }
}

/// Texte d'un commentaire : les « @pseudo » ressortent (Instagram).
class _TexteMentions extends StatelessWidget {
  const _TexteMentions(this.texte, {required this.style});
  final String texte;
  final TextStyle style;
  @override
  Widget build(BuildContext context) {
    final morceaux = <TextSpan>[];
    final re = RegExp(r'@[\w.\-]+');
    var i = 0;
    for (final m in re.allMatches(texte)) {
      if (m.start > i) morceaux.add(TextSpan(text: texte.substring(i, m.start)));
      morceaux.add(TextSpan(text: m.group(0), style: const TextStyle(color: Color(0xFF4F8EF7), fontWeight: FontWeight.w600)));
      i = m.end;
    }
    if (i < texte.length) morceaux.add(TextSpan(text: texte.substring(i)));
    return Text.rich(TextSpan(style: style, children: morceaux));
  }
}

/// « ─── Voir les 3 réponses » / « ─── Masquer les réponses ».
class _VoirReponses extends StatelessWidget {
  const _VoirReponses({required this.ouvert, required this.nombre, required this.onTap});
  final bool ouvert;
  final int nombre;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(60, 4, 16, 8),
        child: Row(children: [
          Container(width: 24, height: 1, color: c.texteSecondaire.withValues(alpha: 0.5)),
          const SizedBox(width: 12),
          Text(
            ouvert ? 'Masquer les réponses' : (nombre == 1 ? 'Voir 1 réponse' : 'Voir les $nombre réponses'),
            style: YannText.onglet11.copyWith(color: c.texteSecondaire, fontWeight: FontWeight.w600),
          ),
        ]),
      ),
    );
  }
}

/// Lien texte (pas de boîte de 44 : la ligne garde la hauteur du Figma).
class _Lien extends StatelessWidget {
  const _Lien(this.libelle, this.onTap, this.child);
  final String libelle;
  final VoidCallback? onTap;
  final Widget child;
  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: libelle,
        excludeSemantics: true,
        child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: onTap, child: child),
      );
}

/// Carte d'alerte (rayon 12, bord, icône 18, texte 13 secondaire).
class _Alerte extends StatelessWidget {
  const _Alerte(this.texte);
  final String texte;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          YannIcon(YannIcons.alerte, taille: 18, epaisseur: 1.5, couleur: c.texteSecondaire),
          const SizedBox(width: 12),
          Expanded(child: Text(texte, style: YannText.regular13.copyWith(color: c.texteSecondaire))),
        ]),
      ),
    );
  }
}
