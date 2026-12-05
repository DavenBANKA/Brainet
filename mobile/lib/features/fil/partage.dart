// 03A — section 20 : panneau « Partager » (destinataires, recherche, envoi, lien, accès limité).
import 'package:cached_network_image/cached_network_image.dart';
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'fil_screen.dart' show siteYannFil;

class DestinataireVue {
  const DestinataireVue({required this.id, required this.nom, required this.pseudo, this.initiales = '', this.avatar});
  final String id, nom, pseudo, initiales;
  final ImageProvider? avatar;
}

enum EtatPartage { saisie, envoi, envoye, echec, lienCopie }

DestinataireVue? destinataireDepuisApi(Object? brut, String Function(String) absolue) {
  if (brut is! Map) return null;
  final a = Map<String, dynamic>.from(brut);
  final id = a['id'] ?? a['uid'];
  if (id == null) return null;
  final nom = '${a['displayName'] ?? a['name'] ?? [a['first_name'], a['last_name']].where((e) => e != null && '$e'.isNotEmpty).join(' ')}'.trim();
  final pseudo = '${a['username'] ?? ''}';
  final av = a['avatar_url'] ?? a['avatarUrl'];
  return DestinataireVue(
    id: '$id',
    nom: nom.isEmpty ? (pseudo.isEmpty ? 'Membre Yann' : pseudo) : nom,
    pseudo: pseudo,
    initiales: initialesDe(nom.isEmpty ? pseudo : nom),
    avatar: av is String && av.isNotEmpty ? CachedNetworkImageProvider(absolue(av)) : null,
  );
}

/// « Partager » : recherche, destinataires (récents ou résultats), message, envoi, autres modes.
class PanneauPartage extends StatefulWidget {
  const PanneauPartage({
    super.key,
    this.opaciteVoile = 0.65,
    required this.postId,
    this.titrePublication = '',
    this.recents,
    this.resultats,
    this.recherche = '',
    this.selection = const {},
    this.message = '',
    this.etat = EtatPartage.saisie,
    this.accesLimite = false,
  });
  /// Opacité du voile (Reels : 55 %).
  final double opaciteVoile;
  final String postId;
  final String titrePublication;
  /// Captures : destinataires imposés (sinon conversations récentes du serveur).
  final List<DestinataireVue>? recents;
  final List<DestinataireVue>? resultats;
  final String recherche;
  final Set<String> selection;
  final String message;
  final EtatPartage etat;
  /// Publication restreinte : avertissement au-dessus du message.
  final bool accesLimite;

  static Future<void> ouvrir(BuildContext context, {required String postId, String titre = '', bool accesLimite = false}) => Navigator.of(context).push(PageRouteBuilder(
        opaque: false,
        barrierDismissible: true,
        barrierColor: Colors.transparent,
        barrierLabel: 'Fermer le partage',
        pageBuilder: (_, __, ___) => PanneauPartage(postId: postId, titrePublication: titre, accesLimite: accesLimite),
        transitionsBuilder: (_, a, __, child) => SlideTransition(
          position: Tween(begin: const Offset(0, 1), end: Offset.zero).animate(CurvedAnimation(parent: a, curve: Curves.easeOutCubic)),
          child: child,
        ),
      ));

  @override
  State<PanneauPartage> createState() => _PanneauPartageState();
}

class _PanneauPartageState extends State<PanneauPartage> {
  late List<DestinataireVue> recents = widget.recents ?? const [];
  late List<DestinataireVue>? resultats = widget.resultats;
  late final recherche = TextEditingController(text: widget.recherche);
  late final message = TextEditingController(text: widget.message);
  late Set<String> selection = {...widget.selection};
  late EtatPartage etat = widget.etat;
  final _choisis = <String, DestinataireVue>{};
  Timer? _attente;

  @override
  void initState() {
    super.initState();
    for (final d in [...recents, ...?resultats]) {
      if (selection.contains(d.id)) _choisis[d.id] = d;
    }
    recherche.addListener(_chercherBientot);
    message.addListener(() => setState(() {}));
    if (widget.recents == null) WidgetsBinding.instance.addPostFrameCallback((_) => _recents());
  }

  @override
  void dispose() {
    _attente?.cancel();
    recherche.dispose();
    message.dispose();
    super.dispose();
  }

  Session get _s => SessionScope.of(context);

  Future<void> _recents() async {
    try {
      final r = await _s.api.get('/api/messages/conversations/${_s.id}');
      final l = [
        for (final c in (r is List ? r : const []))
          if (c is Map) destinataireDepuisApi(c['otherParticipant'], _s.api.mediaUrl),
      ].whereType<DestinataireVue>().where((d) => d.id != _s.id).take(8).toList();
      if (mounted) setState(() => recents = l);
    } catch (_) {}
  }

  void _chercherBientot() {
    _attente?.cancel();
    final t = recherche.text.trim();
    if (t.length < 2) {
      if (resultats != null) setState(() => resultats = null);
      return;
    }
    _attente = Timer(const Duration(milliseconds: 300), () async {
      try {
        final r = await _s.api.get('/api/social/search/users', {'q': t, 'limit': 30});
        final l = [
          for (final a in (r is List ? r : const []))
            if (a is! Map || (a['type'] ?? 'student') != 'community') destinataireDepuisApi(a, _s.api.mediaUrl),
        ].whereType<DestinataireVue>().where((d) => d.id != _s.id).toList();
        if (mounted && recherche.text.trim() == t) setState(() => resultats = l);
      } catch (_) {
        if (mounted) setState(() => resultats = const []);
      }
    });
  }

  void _basculer(DestinataireVue d) => setState(() {
        if (etat == EtatPartage.envoye || etat == EtatPartage.lienCopie) etat = EtatPartage.saisie;
        if (!selection.remove(d.id)) {
          selection.add(d.id);
          _choisis[d.id] = d;
        }
      });

  String get _lien => '$siteYannFil/publication/${widget.postId}';

  Future<void> _envoyer() async {
    if (selection.isEmpty || etat == EtatPartage.envoi) return;
    setState(() => etat = EtatPartage.envoi);
    final note = message.text.trim();
    final echecs = <String>{};
    for (final id in selection) {
      try {
        final r = await _s.api.post('/api/messages/conversations/init', {'userId1': _s.id, 'type1': _s.identity['userType'], 'userId2': id, 'type2': 'student'});
        final conv = r is Map ? r['conversationId'] : null;
        if (conv == null) throw StateError('conversation');
        await _s.api.post('/api/messages/messages', {
          'conversationId': conv,
          'senderId': _s.id,
          'senderType': _s.identity['userType'],
          'content': '${note.isEmpty ? '' : '$note\n'}$_lien',
          'mediaType': 'text',
          'mediaUrl': null,
        });
      } catch (_) {
        echecs.add(id);
      }
    }
    if (!mounted) return;
    setState(() {
      if (echecs.isEmpty) {
        etat = EtatPartage.envoye;
      } else {
        selection = echecs;
        etat = EtatPartage.echec;
      }
    });
  }

  Future<void> _copier() async {
    await Clipboard.setData(ClipboardData(text: _lien));
    if (mounted) setState(() => etat = EtatPartage.lienCopie);
  }

  Future<void> _systeme() => SharePlus.instance.share(ShareParams(text: _lien, subject: widget.titrePublication.isEmpty ? null : widget.titrePublication));

  String _noms() {
    final n = [for (final id in selection) _choisis[id]?.nom.split(' ').first ?? ''].where((e) => e.isNotEmpty).toList();
    if (n.isEmpty) return '';
    if (n.length == 1) return n.first;
    return '${n.sublist(0, n.length - 1).join(', ')} et ${n.last}';
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final mq = MediaQuery.of(context);
    final clavier = mq.viewInsets.bottom;
    final avis = etat == EtatPartage.envoye || etat == EtatPartage.echec || etat == EtatPartage.lienCopie || widget.accesLimite;
    // Haut à 180 (136 sous la barre système) ; 140 avec un avis au-dessus du message.
    final haut = mq.padding.top + (clavier > 0 ? 46 : (avis ? 96 : 136));
    final n = selection.length;
    final liste = resultats ?? recents;
    final enRecherche = resultats != null;
    return Stack(children: [
      Positioned.fill(
        top: mq.padding.top,
        child: GestureDetector(onTap: () => Navigator.maybePop(context), child: ColoredBox(color: YannColors.mediaNoir.withValues(alpha: widget.opaciteVoile))),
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
            foregroundDecoration: BoxDecoration(border: Border(top: BorderSide(color: c.bordure)), borderRadius: const BorderRadius.vertical(top: Radius.circular(20))),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              GestureDetector(
                behavior: HitTestBehavior.opaque,
                onVerticalDragEnd: (d) {
                  if ((d.primaryVelocity ?? 0) > 200) Navigator.maybePop(context);
                },
                child: SizedBox(
                  height: 24,
                  child: Center(child: Container(width: 36, height: 4, decoration: BoxDecoration(color: c.texteSecondaire, borderRadius: BorderRadius.circular(2)))),
                ),
              ),
              SizedBox(
                height: 44,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Row(children: [
                    Semantics(header: true, child: Text('Partager', style: YannText.titre17.copyWith(color: c.texte))),
                    if (n > 0) ...[
                      const SizedBox(width: 8),
                      Text(n == 1 ? '1 sélectionné' : '$n sélectionnés', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
                    ],
                  ]),
                ),
              ),
              Container(height: 1, color: c.bordure),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
                child: _Champ(controleur: recherche, indication: 'Rechercher un destinataire', libelle: 'Rechercher un destinataire', action: TextInputAction.search),
              ),
              Expanded(
                child: enRecherche && liste.isEmpty
                    ? Align(
                        alignment: Alignment.topCenter,
                        child: EtatContenu(icone: YannIcons.recherche, titre: 'Aucun résultat', texte: 'Essayez un autre nom ou pseudo.'),
                      )
                    : ListView(padding: EdgeInsets.zero, children: [
                        SizedBox(
                          height: 26,
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            child: Align(
                              alignment: Alignment.centerLeft,
                              child: Text(enRecherche ? 'Résultats' : 'Destinataires récents', style: YannText.onglet11.copyWith(color: c.texteSecondaire)),
                            ),
                          ),
                        ),
                        for (final d in liste) _Ligne(d, choisi: selection.contains(d.id), onTap: () => _basculer(d)),
                      ]),
              ),
              Container(
                padding: EdgeInsets.fromLTRB(16, 10, 16, 4 + (clavier > 0 ? 0 : mq.padding.bottom)),
                decoration: BoxDecoration(color: c.surface),
                foregroundDecoration: BoxDecoration(border: Border(top: BorderSide(color: c.bordure))),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisSize: MainAxisSize.min, children: [
                  if (etat == EtatPartage.envoye) ...[_Avis(YannIcons.info, 'Publication envoyée à ${_noms()}.', hauteur: 52), const SizedBox(height: 10)],
                  if (etat == EtatPartage.lienCopie) ...[_Avis(YannIcons.info, 'Lien copié', hauteur: 52), const SizedBox(height: 10)],
                  if (etat == EtatPartage.echec) ...[_Avis(YannIcons.alerte, 'Le partage n’a pas pu être envoyé.', hauteur: 50), const SizedBox(height: 10)],
                  if (widget.accesLimite && !avisEtat) ...[
                    Text('Seules les personnes autorisées pourront voir cette publication.', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
                    const SizedBox(height: 10),
                  ],
                  _Champ(controleur: message, indication: 'Ajouter un message…', libelle: 'Message facultatif'),
                  const SizedBox(height: 10),
                  Opacity(
                    opacity: etat == EtatPartage.envoi || etat == EtatPartage.echec || (n > 0 && etat != EtatPartage.envoye) ? 1 : 0.32,
                    child: BoutonPlein(
                      switch (etat) {
                        EtatPartage.envoi => 'Envoi en cours…',
                        EtatPartage.echec => 'Réessayer',
                        _ => n > 1 ? 'Envoyer à $n personnes' : 'Envoyer',
                      },
                      onTap: n > 0 && etat != EtatPartage.envoi && etat != EtatPartage.envoye ? _envoyer : null,
                    ),
                  ),
                  const SizedBox(height: 10),
                  _Mode(YannIcons.lien, 'Copier le lien', _copier),
                  _Mode(YannIcons.partagerSysteme, 'Partager via…', _systeme),
                ]),
              ),
            ]),
          ),
        ),
      ),
    ]);
  }

  bool get avisEtat => etat == EtatPartage.envoye || etat == EtatPartage.echec || etat == EtatPartage.lienCopie;
}

class _Champ extends StatelessWidget {
  const _Champ({required this.controleur, required this.indication, required this.libelle, this.action});
  final TextEditingController controleur;
  final String indication, libelle;
  final TextInputAction? action;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Container(
      height: 52,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      alignment: Alignment.centerLeft,
      decoration: BoxDecoration(color: c.surfaceSecondaire, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
      child: Semantics(
        label: libelle,
        textField: true,
        child: TextField(
          controller: controleur,
          maxLines: 1,
          textInputAction: action,
          style: YannText.regular15.copyWith(color: c.texteSecondaire),
          cursorColor: c.texte,
          decoration: InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none, disabledBorder: InputBorder.none, hintText: indication, hintStyle: YannText.regular15.copyWith(color: c.texteSecondaire)).copyWith(isDense: true, filled: false),
        ),
      ),
    );
  }
}

/// « Destinataire » (60) : avatar 40 · prénom 14 Semi · pseudo 12 · sélection 22.
class _Ligne extends StatelessWidget {
  const _Ligne(this.d, {required this.choisi, this.onTap});
  final DestinataireVue d;
  final bool choisi;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      checked: choisi,
      button: true,
      label: '${d.nom}, @${d.pseudo}',
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: SizedBox(
          height: 60,
          child: Padding(
            padding: const EdgeInsets.only(left: 16, right: 16),
            child: Row(children: [
              AvatarYann(taille: 40, image: d.avatar, initiales: d.initiales, styleInitiales: YannText.medium13),
              const SizedBox(width: 12),
              Expanded(
                child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(d.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.semi14.copyWith(color: c.texte)),
                  const SizedBox(height: 2),
                  Text('@${d.pseudo}', maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.petit12.copyWith(color: c.texteSecondaire)),
                ]),
              ),
              SizedBox.square(
                dimension: 44,
                child: Center(
                  child: Container(
                    width: 22,
                    height: 22,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: choisi ? c.texte : c.surface,
                      border: Border.all(color: choisi ? c.texte : c.bordure, width: 1.4),
                    ),
                    child: choisi ? Text('✓', style: YannText.semi14.copyWith(fontSize: 14, height: 16.9 / 14, color: c.fond, fontVariations: const [FontVariation.weight(700)])) : null,
                  ),
                ),
              ),
            ]),
          ),
        ),
      ),
    );
  }
}

class _Avis extends StatelessWidget {
  const _Avis(this.icone, this.texte, {required this.hauteur});
  final YannIconData icone;
  final String texte;
  final double hauteur;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      liveRegion: true,
      child: Container(
        height: hauteur,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
        child: Row(children: [
          YannIcon(icone, taille: 18, epaisseur: 1.6, couleur: c.texte),
          const SizedBox(width: 12),
          Expanded(child: Text(texte, maxLines: 2, overflow: TextOverflow.ellipsis, style: YannText.regular13.copyWith(color: c.texteSecondaire))),
        ]),
      ),
    );
  }
}

class _Mode extends StatelessWidget {
  const _Mode(this.icone, this.libelle, this.onTap);
  final YannIconData icone;
  final String libelle;
  final VoidCallback onTap;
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
        child: SizedBox(
          height: 44,
          child: Row(children: [
            YannIcon(icone, taille: 20, couleur: c.texte),
            const SizedBox(width: 12),
            Text(libelle, style: YannText.menu14.copyWith(color: c.texte)),
          ]),
        ),
      ),
    );
  }
}
