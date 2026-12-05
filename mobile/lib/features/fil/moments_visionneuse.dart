import 'package:cached_network_image/cached_network_image.dart';
import 'dart:convert';

import 'package:video_player/video_player.dart';

import '../../core/ntn.dart';
// Visionneuse des Moments (24 h) : barres de progression, pause en maintenant,
// avant/arrière en touchant les bords, et réponse privée à l'auteur comme sur
// Instagram (champ + réactions rapides) ; la réponse garde la miniature du Moment.
import 'dart:async';

import 'package:flutter/material.dart';

import '../messages/composeur.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import '../media.dart';

class MomentLu {
  const MomentLu({required this.id, required this.type, this.url, this.texte = '', required this.date});
  final String id, type, texte;
  final String? url;
  final DateTime date;
  bool get video => type == 'video' || RegExp(r'\.(mp4|mov|webm)(\?|$)', caseSensitive: false).hasMatch(url ?? '');
}

class HistoireMoments {
  HistoireMoments({required this.auteurId, required this.nom, this.avatar, this.initiales = '', this.moi = false, required this.moments});
  final String auteurId, nom, initiales;
  final ImageProvider? avatar;
  final bool moi;
  final List<MomentLu> moments;
}

/// Regroupe les Moments de l'API par auteur (le mien en premier), du plus ancien au plus récent.
List<HistoireMoments> histoiresDepuisApi(List<Map<String, dynamic>> rows, Session s, String Function(String) absolue) {
  final par = <String, HistoireMoments>{};
  for (final p in rows) {
    final a = p['author'] is Map ? Map<String, dynamic>.from(p['author']) : <String, dynamic>{};
    final id = '${a['id'] ?? p['author_id']}';
    final nom = [a['first_name'], a['last_name']].where((x) => x != null && '$x'.isNotEmpty).join(' ').trim();
    final avatar = '${a['avatar_url'] ?? ''}';
    final h = par.putIfAbsent(
      id,
      () => HistoireMoments(
        auteurId: id,
        nom: nom.isEmpty ? '${a['username'] ?? 'Membre'}' : nom,
        avatar: avatar.isEmpty ? null : CachedNetworkImageProvider(absolue(avatar)),
        initiales: nom.split(' ').where((w) => w.isNotEmpty).take(2).map((w) => w[0].toUpperCase()).join(),
        moi: id == '${s.id}' || id == '${s.user?['uid']}',
        moments: [],
      ),
    );
    // Un Moment peut porter plusieurs médias (site : tableau JSON) : un écran par média.
    final brut = '${p['media_url'] ?? ''}'.trim();
    var urls = <String>[];
    if (brut.startsWith('[') || brut.startsWith('{')) {
      try {
        final v = jsonDecode(brut);
        final l = v is List ? v : (v is Map && v['slides'] is List ? v['slides'] as List : const []);
        urls = [for (final e in l) if (e is String) e else if (e is Map && (e['mediaUrl'] ?? e['url']) != null) '${e['mediaUrl'] ?? e['url']}'];
      } catch (_) {}
    } else if (brut.isNotEmpty) {
      urls = [brut];
    }
    final texte = _texteMoment('${p['content'] ?? ''}');
    final date = DateTime.tryParse('${p['created_at']}')?.toLocal() ?? DateTime.now();
    final kind = p['extra'] is Map ? '${p['extra']['kind'] ?? ''}' : '';
    if (urls.isEmpty) {
      h.moments.add(MomentLu(id: '${p['id']}', type: kind, texte: texte, date: date));
    } else {
      for (final (i, u) in urls.indexed) {
        h.moments.add(MomentLu(id: '${p['id']}', type: kind, url: absolue(u), texte: i == 0 ? texte : '', date: date));
      }
    }
  }
  for (final h in par.values) {
    h.moments.sort((a, b) => a.date.compareTo(b.date));
  }
  final l = par.values.toList()..sort((a, b) => a.moi ? -1 : (b.moi ? 1 : 0));
  return l;
}

/// Anciens Moments du site : les outils de l'éditeur (« ✏️ Dessin »…) étaient écrits dans le texte.
String _texteMoment(String t) => t
    .split(' · ')
    .map((x) => x.trim())
    .where((x) => x.isNotEmpty && !RegExp(r'^(✏️ ?Dessin|☀️|♪ Son original|Lomé, Togo)$').hasMatch(x))
    .join(' · ');

class VisionneuseMoments extends StatefulWidget {
  const VisionneuseMoments({super.key, required this.histoires, this.depart = 0});
  final List<HistoireMoments> histoires;
  final int depart;

  static Future<void> ouvrir(BuildContext context, List<HistoireMoments> histoires, int depart) => Navigator.of(context).push(
        PageRouteBuilder<void>(
          opaque: true,
          pageBuilder: (_, _, _) => VisionneuseMoments(histoires: histoires, depart: depart),
          transitionsBuilder: (_, a, _, child) => FadeTransition(opacity: a, child: child),
        ),
      );

  @override
  State<VisionneuseMoments> createState() => _VisionneuseMomentsState();
}

class _VisionneuseMomentsState extends State<VisionneuseMoments> with SingleTickerProviderStateMixin {
  late int _h = widget.depart.clamp(0, widget.histoires.length - 1);
  int _m = 0;
  late final AnimationController _progression = AnimationController(vsync: this, duration: const Duration(seconds: 6))
    ..addStatusListener((s) {
      if (s == AnimationStatus.completed) _suivant();
    });
  final _reponse = TextEditingController();
  final _focus = FocusNode();
  bool _envoi = false;
  String? _avis;
  Timer? _avisMinuterie;

  HistoireMoments get _histoire => widget.histoires[_h];
  MomentLu get _moment => _histoire.moments[_m];

  @override
  void initState() {
    super.initState();
    _reponse.addListener(() {
      if (mounted) setState(() {});
    });
    _focus.addListener(() {
      _focus.hasFocus ? _arreter() : _reprendre();
      if (mounted) setState(() {});
    });
    WidgetsBinding.instance.addPostFrameCallback((_) => _demarrer());
  }

  // ── Lecture : pause manuelle, son, vidéo pilotée par sa durée réelle ──
  VideoPlayerController? _video;
  bool _pause = false, _muet = false;

  void _arreter() {
    _progression.stop();
    _video?.pause();
  }

  void _reprendre() {
    if (_pause || _focus.hasFocus || !mounted) return;
    final v = _video;
    if (v != null) {
      if (v.value.isInitialized) v.play();
    } else if (!_moment.video || _moment.url == null) {
      _progression.forward();
    }
  }

  void _basculerPause() {
    setState(() => _pause = !_pause);
    _pause ? _arreter() : _reprendre();
  }

  void _basculerSon() {
    setState(() => _muet = !_muet);
    _video?.setVolume(_muet ? 0 : 1);
  }

  void _demarrer() {
    if (!mounted) return;
    _progression.stop();
    _progression.value = 0;
    _chargerVideo();
    if (!_moment.video || _moment.url == null) {
      if (!_pause && !_focus.hasFocus) _progression.forward(from: 0);
    }
  }

  Future<void> _chargerVideo() async {
    final ancien = _video;
    _video = null;
    ancien?.removeListener(_suiviVideo);
    ancien?.dispose();
    final m = _moment;
    if (!m.video || m.url == null) return;
    final c = VideoPlayerController.networkUrl(Uri.parse(Ntn.instance.video(SessionScope.of(context).api, m.url!)));
    _video = c;
    if (mounted) setState(() {});
    try {
      await c.initialize().timeout(const Duration(seconds: 25));
    } catch (_) {
      if (!mounted || _video != c) return;
      // Vidéo illisible : on passe au minuteur photo pour ne pas bloquer la visionneuse.
      setState(() => _video = null);
      c.dispose();
      if (!_pause) _progression.forward(from: 0);
      return;
    }
    if (!mounted || _video != c) return;
    await c.setVolume(_muet ? 0 : 1);
    c.addListener(_suiviVideo);
    setState(() {});
    _reprendre();
  }

  void _suiviVideo() {
    final c = _video;
    if (c == null) return;
    final d = c.value.duration.inMilliseconds;
    if (d <= 0) return;
    final p = c.value.position.inMilliseconds / d;
    _progression.value = p.clamp(0.0, .999);
    if (p >= .995 && !c.value.isPlaying) {
      c.removeListener(_suiviVideo);
      Future.microtask(_suivant);
    }
  }

  @override
  void dispose() {
    _video?.removeListener(_suiviVideo);
    _video?.dispose();
    _avisMinuterie?.cancel();
    _progression.dispose();
    _reponse.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _aller(int d) {
    var m = _m + d, h = _h;
    if (m < 0) {
      if (h == 0) {
        _demarrer();
        return;
      }
      h--;
      m = widget.histoires[h].moments.length - 1;
    } else if (m >= _histoire.moments.length) {
      if (h >= widget.histoires.length - 1) {
        Navigator.of(context).maybePop();
        return;
      }
      h++;
      m = 0;
    }
    setState(() {
      _h = h;
      _m = m;
      _reponse.clear();
    });
    _demarrer();
  }

  void _suivant() => _aller(1);

  Future<void> _supprimer() async {
    _arreter();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Supprimer ce Moment ?'),
        content: const Text('Il disparaîtra pour tout le monde. Cette action est définitive.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Annuler')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Supprimer', style: TextStyle(color: Color(0xFFED4956)))),
        ],
      ),
    );
    if (ok != true || !mounted) {
      _reprendre();
      return;
    }
    final s = SessionScope.of(context);
    final id = _moment.id;
    try {
      await s.api.request('DELETE', '/api/social/posts/$id', query: s.identity, body: s.identity);
      if (!mounted) return;
      _histoire.moments.removeWhere((x) => x.id == id);
      if (_histoire.moments.isEmpty) {
        Navigator.of(context).maybePop();
        return;
      }
      setState(() => _m = _m.clamp(0, _histoire.moments.length - 1));
      _demarrer();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.maybeOf(context)?.showSnackBar(const SnackBar(content: Text('Le Moment n’a pas pu être supprimé. Réessayez.')));
        _reprendre();
      }
    }
  }

  Future<void> _repondre(String texte) async {
    final t = texte.trim();
    if (t.isEmpty || _envoi) return;
    final s = SessionScope.of(context);
    setState(() => _envoi = true);
    try {
      final r = await s.api.post('/api/messages/conversations/init', {'userId1': s.id, 'type1': s.role, 'userId2': _histoire.auteurId, 'type2': 'student'});
      await s.api.post('/api/messages/messages', {
        'conversationId': '${r['conversationId'] ?? r['id']}',
        'senderId': s.id,
        'senderType': s.role,
        'content': t,
        'mediaType': 'text',
        'replyToMomentId': _moment.id,
      });
      _reponse.clear();
      _focus.unfocus();
      _montrer('Réponse envoyée à ${_histoire.nom}');
    } on ApiException catch (e) {
      _montrer(e.message);
    } catch (_) {
      _montrer('Réponse non envoyée. Réessayez.');
    } finally {
      if (mounted) setState(() => _envoi = false);
    }
  }

  void _montrer(String t) {
    if (!mounted) return;
    _avisMinuterie?.cancel();
    setState(() => _avis = t);
    _avisMinuterie = Timer(const Duration(seconds: 3), () => mounted ? setState(() => _avis = null) : null);
  }

  String _depuis(DateTime d) {
    final e = DateTime.now().difference(d);
    if (e.inMinutes < 1) return 'à l’instant';
    if (e.inHours < 1) return '${e.inMinutes} min';
    return '${e.inHours} h';
  }

  @override
  Widget build(BuildContext context) {
    final m = _moment;
    final haut = MediaQuery.paddingOf(context).top;
    final clavier = MediaQuery.viewInsetsOf(context).bottom;
    const blanc = Colors.white;
    return Scaffold(
      backgroundColor: Colors.black,
      resizeToAvoidBottomInset: false,
      body: GestureDetector(
        onLongPressStart: (_) => _arreter(),
        onLongPressEnd: (_) => _reprendre(),
        onVerticalDragEnd: (d) {
          if ((d.primaryVelocity ?? 0) > 300) Navigator.of(context).maybePop();
        },
        child: Stack(children: [
          Positioned.fill(
            child: m.url == null
                ? ColoredBox(
                    color: const Color(0xFF111111),
                    child: Center(
                      child: Padding(
                        padding: const EdgeInsets.all(32),
                        child: Text(m.texte, textAlign: TextAlign.center, style: YannText.titre20.copyWith(color: blanc, height: 1.35)),
                      ),
                    ),
                  )
                : m.video
                    ? (_video != null && _video!.value.isInitialized
                        ? ClipRect(
                            child: FittedBox(
                              fit: BoxFit.contain,
                              child: SizedBox(width: _video!.value.size.width, height: _video!.value.size.height, child: VideoPlayer(_video!)),
                            ),
                          )
                        : const Center(child: SizedBox(width: 28, height: 28, child: CircularProgressIndicator(strokeWidth: 2.4, color: Colors.white))))
                    : MediaView(key: ValueKey(m.id), source: m.url, type: 'image', active: true),
          ),
          const Positioned.fill(
            child: IgnorePointer(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, stops: [0, .18, .7, 1], colors: [Color(0x99000000), Color(0x00000000), Color(0x00000000), Color(0xAA000000)]),
                ),
              ),
            ),
          ),
          // Bords tactiles : précédent / suivant.
          Positioned(left: 0, top: haut + 80, bottom: 120, width: 110, child: GestureDetector(behavior: HitTestBehavior.translucent, onTap: () => _aller(-1))),
          Positioned(right: 0, top: haut + 80, bottom: 120, width: 160, child: GestureDetector(behavior: HitTestBehavior.translucent, onTap: _suivant)),
          Positioned(
            top: haut + 8,
            left: 8,
            right: 8,
            child: Column(children: [
              AnimatedBuilder(
                animation: _progression,
                builder: (_, _) => Row(children: [
                  for (var k = 0; k < _histoire.moments.length; k++)
                    Expanded(
                      child: Container(
                        height: 2.5,
                        margin: const EdgeInsets.symmetric(horizontal: 2),
                        decoration: BoxDecoration(color: blanc.withValues(alpha: .35), borderRadius: BorderRadius.circular(2)),
                        alignment: Alignment.centerLeft,
                        child: FractionallySizedBox(
                          widthFactor: k < _m ? 1 : (k == _m ? _progression.value : 0),
                          child: Container(decoration: BoxDecoration(color: blanc, borderRadius: BorderRadius.circular(2))),
                        ),
                      ),
                    ),
                ]),
              ),
              const SizedBox(height: 10),
              Row(children: [
                const SizedBox(width: 4),
                AvatarYann(taille: 34, image: _histoire.avatar, initiales: _histoire.initiales, styleInitiales: YannText.semi13.copyWith(color: blanc)),
                const SizedBox(width: 10),
                Flexible(child: Text(_histoire.moi ? 'Votre Moment' : _histoire.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.semi14.copyWith(color: blanc))),
                const SizedBox(width: 8),
                Text(_depuis(m.date), style: YannText.regular13.copyWith(color: blanc.withValues(alpha: .8))),
                const Spacer(),
                Touche(libelle: _pause ? 'Lire' : 'Pause', onTap: _basculerPause, child: YannIcon(_pause ? YannIcons.lecture : YannIcons.pause, taille: 22, couleur: blanc)),
                if (m.video)
                  Touche(libelle: _muet ? 'Activer le son' : 'Couper le son', onTap: _basculerSon, child: YannIcon(_muet ? YannIcons.volumeCoupe : YannIcons.volume, taille: 22, couleur: blanc)),
                if (_histoire.moi)
                  Touche(libelle: 'Supprimer ce Moment', onTap: _supprimer, child: const YannIcon(YannIcons.poubelle, taille: 22, couleur: blanc)),
                Touche(libelle: 'Fermer', onTap: () => Navigator.of(context).maybePop(), child: const YannIcon(YannIcons.fermer, taille: 24, couleur: blanc)),
              ]),
            ]),
          ),
          if (m.url != null && m.texte.trim().isNotEmpty)
            Positioned(
              left: 16,
              right: 16,
              bottom: 96 + clavier,
              child: Text(m.texte, textAlign: TextAlign.center, maxLines: 4, overflow: TextOverflow.ellipsis, style: YannText.regular15.copyWith(color: blanc, shadows: const [Shadow(blurRadius: 8)])),
            ),
          if (_avis != null)
            Positioned(
              left: 0,
              right: 0,
              bottom: 150 + clavier,
              child: Center(
                child: Semantics(
                  liveRegion: true,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                    decoration: BoxDecoration(color: Colors.black.withValues(alpha: .7), borderRadius: BorderRadius.circular(999)),
                    child: Text(_avis!, style: YannText.semi13.copyWith(color: blanc)),
                  ),
                ),
              ),
            ),
          if (!_histoire.moi)
            Positioned(
              left: 12,
              right: 12,
              bottom: MediaQuery.paddingOf(context).bottom + 12 + clavier,
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                if (_focus.hasFocus && _reponse.text.isEmpty)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Row(mainAxisAlignment: MainAxisAlignment.spaceAround, children: [
                      for (final r in const ['❤️', '😂', '😮', '😢', '👏', '🔥'])
                        Semantics(
                          button: true,
                          label: 'Réagir $r',
                          child: GestureDetector(onTap: () => _repondre(r), child: Padding(padding: const EdgeInsets.all(6), child: Text(r, style: const TextStyle(fontSize: 30)))),
                        ),
                    ]),
                  ),
                // Même barre que les messages (émojis), sans vocal ni pièce jointe.
                ComposeurMessage(
                  controleur: _reponse,
                  focus: _focus,
                  simple: true,
                  sombre: true,
                  occupe: _envoi,
                  indication: 'Répondre à ${_histoire.nom}…',
                  onActif: (actif) => actif ? _arreter() : _reprendre(),
                  onAction: (_) => _repondre(_reponse.text),
                ),
              ]),
            ),
        ]),
      ),
    );
  }
}
