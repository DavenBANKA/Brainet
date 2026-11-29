// Lives façon TikTok : liste (onglet « Live » des Reels), studio de
// l'animateur et salle du spectateur (vidéo plein cadre, commentaires et cœurs
// en direct, compteur de spectateurs, Suivre).
import 'dart:async';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart' as rtc;

import '../../core/session.dart';
import '../../core/temps_reel.dart';
import 'appels.dart' show Visage;
import 'rtc.dart';

const _rose = Color(0xFFFE2C55);

Widget badgeLive() => Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(color: _rose, borderRadius: BorderRadius.circular(5)),
      child: const Text('LIVE', style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: .8)),
    );

Widget pastille(IconData i, String t) => Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(color: const Color(0x73000000), borderRadius: BorderRadius.circular(99)),
      child: Row(mainAxisSize: MainAxisSize.min, children: [Icon(i, size: 13, color: Colors.white), const SizedBox(width: 4), Text(t, style: const TextStyle(color: Colors.white, fontSize: 12))]),
    );

String _depuis(String iso) {
  final d = DateTime.tryParse(iso);
  if (d == null) return '';
  final m = DateTime.now().difference(d).inMinutes;
  return m < 60 ? '$m min' : '${m ~/ 60} h ${m % 60}';
}

/// Liste des lives en cours.
class LivesEnDirect extends StatefulWidget {
  const LivesEnDirect({super.key});
  @override
  State<LivesEnDirect> createState() => _LivesEnDirectState();
}

class _LivesEnDirectState extends State<LivesEnDirect> {
  late final Session _s = SessionScope.of(context);
  List<Map<String, dynamic>>? _lives;
  bool _erreur = false;
  StreamSubscription<EvenementTempsReel>? _ecoute;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_ecoute != null) return;
    _ecoute = _s.tempsReel.ecouter(['live:'], (e) {
      if (['live:list', 'live:ended', 'live:started'].contains(e.type)) _charger();
    });
    _charger();
  }

  Future<void> _charger() async {
    try {
      final r = await _s.api.get('/api/rtc/lives');
      if (mounted) setState(() { _lives = [for (final l in r as List) Map<String, dynamic>.from(l as Map)]; _erreur = false; });
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  @override
  void dispose() {
    _ecoute?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l = _lives;
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(backgroundColor: Colors.black, foregroundColor: Colors.white, title: Row(children: [badgeLive(), const SizedBox(width: 8), const Text('Lives')])),
      body: RefreshIndicator(
        onRefresh: _charger,
        child: CustomScrollView(slivers: [
          SliverToBoxAdapter(
            child: Container(
              margin: const EdgeInsets.fromLTRB(16, 8, 16, 16),
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(20),
                gradient: const LinearGradient(colors: [Color(0xFF3A0F1C), Color(0xFF121214), Color(0xFF0D2B2B)]),
                border: Border.all(color: const Color(0x14FFFFFF)),
              ),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Text('Partagez ce moment, maintenant.', style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w700)),
                const SizedBox(height: 6),
                const Text('Vos abonnés sont prévenus et peuvent commenter et réagir en direct.', style: TextStyle(color: Colors.white70, fontSize: 14)),
                const SizedBox(height: 14),
                FilledButton.icon(
                  style: FilledButton.styleFrom(backgroundColor: _rose, minimumSize: const Size(0, 46), shape: const StadiumBorder()),
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(fullscreenDialog: true, builder: (_) => const LiveStudio())),
                  icon: const Icon(Icons.sensors),
                  label: const Text('Lancer un live', style: TextStyle(fontWeight: FontWeight.w700)),
                ),
              ]),
            ),
          ),
          if (l == null && !_erreur)
            const SliverFillRemaining(child: Center(child: CircularProgressIndicator(color: _rose)))
          else if (_erreur || l!.isEmpty)
            SliverFillRemaining(
              hasScrollBody: false,
              child: Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
                const Icon(Icons.sensors, color: Colors.white54, size: 40),
                const SizedBox(height: 10),
                Text(_erreur ? 'Les lives n’ont pas pu être chargés' : 'Aucun live en ce moment', style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w600)),
                const SizedBox(height: 4),
                const Text('Revenez plus tard, ou lancez le vôtre.', style: TextStyle(color: Colors.white60)),
                const SizedBox(height: 12),
                OutlinedButton(onPressed: _charger, style: OutlinedButton.styleFrom(foregroundColor: Colors.white, shape: const StadiumBorder()), child: const Text('Actualiser')),
              ])),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
              sliver: SliverGrid.count(
                crossAxisCount: 2,
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                childAspectRatio: 9 / 14,
                children: [for (final v in l) _carte(v)],
              ),
            ),
        ]),
      ),
    );
  }

  Widget _carte(Map<String, dynamic> v) {
    final h = Map<String, dynamic>.from(v['host'] as Map? ?? {});
    return Semantics(
      button: true,
      label: 'Live de ${h['name']} : ${v['title']}, ${v['viewers']} spectateurs',
      child: GestureDetector(
        onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(fullscreenDialog: true, builder: (_) => LiveSpectateur(liveId: '${v['id']}'))),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(16),
          child: Stack(fit: StackFit.expand, children: [
            const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF2A2A30), Color(0xFF0E0E10)]))),
            Center(child: Container(
              padding: const EdgeInsets.all(3),
              decoration: const BoxDecoration(color: _rose, shape: BoxShape.circle),
              child: Visage(session: _s, nom: '${h['name'] ?? ''}', avatar: h['avatar_url'] as String?, taille: 78),
            )),
            Positioned(top: 10, left: 10, right: 10, child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [badgeLive(), pastille(Icons.visibility_outlined, '${v['viewers'] ?? 0}')])),
            Positioned(
              left: 0, right: 0, bottom: 0,
              child: Container(
                padding: const EdgeInsets.fromLTRB(12, 28, 12, 12),
                decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0xD9000000)])),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('${v['title'] ?? ''}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
                  Text('${h['name'] ?? ''} · ${_depuis('${v['startedAt'] ?? ''}')}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white70, fontSize: 12)),
                ]),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}

class _Coeur {
  _Coeur(this.emoji) : x = Random().nextDouble() * 40 - 20, debut = DateTime.now();
  final String emoji;
  final double x;
  final DateTime debut;
}

/// Commentaires, saisie et cœurs, communs au studio et à la salle.
mixin _Salle<T extends StatefulWidget> on State<T> {
  final commentaires = <Map<String, dynamic>>[];
  final coeurs = <_Coeur>[];
  final champ = TextEditingController();
  int likes = 0, spectateurs = 0;
  Timer? _anim;

  void coeur([String e = '❤️']) {
    coeurs.add(_Coeur(e));
    _anim ??= Timer.periodic(const Duration(milliseconds: 40), (_) {
      coeurs.removeWhere((c) => DateTime.now().difference(c.debut).inMilliseconds > 2200);
      if (coeurs.isEmpty) {
        _anim?.cancel();
        _anim = null;
      }
      if (mounted) setState(() {});
    });
  }

  void finSalle() {
    _anim?.cancel();
    champ.dispose();
  }

  Widget vueCoeurs() => Positioned(
        right: 18,
        bottom: 80,
        width: 50,
        height: 340,
        child: IgnorePointer(
          child: Stack(children: [
            for (final c in coeurs)
              Builder(builder: (_) {
                final t = (DateTime.now().difference(c.debut).inMilliseconds / 2200).clamp(0.0, 1.0);
                return Positioned(left: 10 + c.x * t, bottom: 320 * t, child: Opacity(opacity: t < .15 ? t / .15 : 1 - t, child: Text(c.emoji, style: const TextStyle(fontSize: 26))));
              }),
          ]),
        ),
      );

  Widget vueChat(Session s, String liveId, {required VoidCallback onLike}) {
    final liste = commentaires.length > 30 ? commentaires.sublist(commentaires.length - 30) : commentaires;
    return Positioned(
      left: 12,
      right: 12,
      bottom: 12 + MediaQuery.paddingOf(context).bottom,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        ConstrainedBox(
          constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * .32),
          child: ShaderMask(
            shaderCallback: (r) => const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.transparent, Colors.black], stops: [0, .25]).createShader(r),
            blendMode: BlendMode.dstIn,
            child: ListView(reverse: true, shrinkWrap: true, padding: const EdgeInsets.only(right: 60), children: [
              for (final c in liste.reversed)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Visage(session: s, nom: '${(c['author'] as Map?)?['name'] ?? ''}', avatar: (c['author'] as Map?)?['avatar_url'] as String?, taille: 26),
                    const SizedBox(width: 8),
                    Flexible(child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      decoration: BoxDecoration(color: const Color(0x59000000), borderRadius: BorderRadius.circular(14)),
                      child: Text.rich(TextSpan(children: [
                        TextSpan(text: '${(c['author'] as Map?)?['name'] ?? ''}  ', style: const TextStyle(color: Colors.white70, fontWeight: FontWeight.w600)),
                        TextSpan(text: '${c['text'] ?? ''}', style: const TextStyle(color: Colors.white)),
                      ]), style: const TextStyle(fontSize: 14)),
                    )),
                  ]),
                ),
            ]),
          ),
        ),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(
            child: TextField(
              controller: champ,
              maxLength: 300,
              style: const TextStyle(color: Colors.white),
              textInputAction: TextInputAction.send,
              onSubmitted: (_) => _envoyer(s, liveId),
              decoration: InputDecoration(
                counterText: '',
                hintText: 'Ajouter un commentaire…',
                hintStyle: const TextStyle(color: Colors.white70),
                filled: true,
                fillColor: const Color(0x29FFFFFF),
                contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(99), borderSide: BorderSide.none),
                suffixIcon: IconButton(tooltip: 'Envoyer', icon: const Icon(Icons.send, color: Colors.white), onPressed: () => _envoyer(s, liveId)),
              ),
            ),
          ),
          const SizedBox(width: 8),
          Semantics(
            button: true,
            label: 'J’aime ($likes)',
            child: Material(color: Colors.white, shape: const CircleBorder(), child: InkWell(customBorder: const CircleBorder(), onTap: onLike, child: const SizedBox(width: 46, height: 46, child: Icon(Icons.favorite, color: _rose)))),
          ),
        ]),
      ]),
    );
  }

  Future<void> _envoyer(Session s, String liveId) async {
    final t = champ.text.trim();
    if (t.isEmpty) return;
    champ.clear();
    try {
      await s.api.post('/api/rtc/lives/$liveId/comment', {'text': t});
    } catch (_) {}
  }

  /// Événements communs ; renvoie vrai s'il a été traité.
  bool evenementSalle(EvenementTempsReel e) {
    final d = e.donnees;
    switch (e.type) {
      case 'live:comment':
        commentaires.add(Map<String, dynamic>.from(d['comment'] as Map? ?? {}));
      case 'live:count':
        spectateurs = (d['viewers'] as num?)?.toInt() ?? 0;
      case 'live:react':
        likes = (d['likes'] as num?)?.toInt() ?? likes;
        coeur('${d['emoji'] ?? '❤️'}');
      default:
        return false;
    }
    if (mounted) setState(() {});
    return true;
  }
}

Widget _ombre() => const IgnorePointer(child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x73000000), Color(0x00000000), Color(0x00000000), Color(0xB3000000)], stops: [0, .18, .55, 1]))));

Widget _fin(BuildContext context, {required String titre, String? texte, List<(String, String)> chiffres = const [], required String action, Widget? visage}) => Positioned.fill(
      child: Container(
        color: const Color(0xC7000000),
        padding: const EdgeInsets.all(24),
        child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          ?visage,
          const SizedBox(height: 12),
          Semantics(liveRegion: true, child: Text(titre, textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w700))),
          if (texte != null) Padding(padding: const EdgeInsets.only(top: 6), child: Text(texte, style: const TextStyle(color: Colors.white70))),
          if (chiffres.isNotEmpty) ...[
            const SizedBox(height: 18),
            Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              for (final c in chiffres)
                Padding(padding: const EdgeInsets.symmetric(horizontal: 14), child: Column(children: [
                  Text(c.$1, style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w700)),
                  Text(c.$2, style: const TextStyle(color: Colors.white60, fontSize: 12)),
                ])),
            ]),
          ],
          const SizedBox(height: 20),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Colors.white, foregroundColor: Colors.black, minimumSize: const Size(200, 46), shape: const StadiumBorder()),
            onPressed: () => Navigator.of(context).maybePop(),
            child: Text(action, style: const TextStyle(fontWeight: FontWeight.w700)),
          ),
        ]),
      ),
    );

/// Salle du spectateur.
class LiveSpectateur extends StatefulWidget {
  const LiveSpectateur({super.key, required this.liveId});
  final String liveId;
  @override
  State<LiveSpectateur> createState() => _LiveSpectateurState();
}

class _LiveSpectateurState extends State<LiveSpectateur> with _Salle {
  late final Session _s = SessionScope.of(context);
  Map<String, dynamic>? _live;
  Maillage? _m;
  final _rendu = rtc.RTCVideoRenderer();
  bool _video = false, _suivi = false;
  String? _termine;
  StreamSubscription<EvenementTempsReel>? _ecoute;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_ecoute != null) return;
    _rendu.initialize();
    _ecoute = _s.tempsReel.ecouter(['live:'], (e) {
      final d = e.donnees;
      if ('${d['liveId']}' != widget.liveId) return;
      if (e.type == 'live:signal') {
        _m?.traiter('${d['from']}', Map<String, dynamic>.from(d['data'] as Map? ?? {}), reception: true);
      } else if (e.type == 'live:ended') {
        setState(() => _termine = 'Le live est terminé.');
        _m?.fermer();
      } else {
        evenementSalle(e);
      }
    });
    _rejoindre();
  }

  Future<void> _rejoindre() async {
    try {
      final r = await _s.api.post('/api/rtc/lives/${widget.liveId}/join', {}) as Map;
      final l = Map<String, dynamic>.from(r['live'] as Map);
      final m = _m = Maillage(_s.api, liveId: widget.liveId, ice: r['iceServers'] as List? ?? const []);
      m.onChange = () {
        final flux = m.distants.values.isEmpty ? null : m.distants.values.first;
        _rendu.srcObject = flux;
        if (mounted) setState(() => _video = flux != null);
      };
      await m.hautParleur(true);
      setState(() {
        _live = l;
        spectateurs = (l['viewers'] as num?)?.toInt() ?? 0;
        likes = (l['likes'] as num?)?.toInt() ?? 0;
        _suivi = l['following'] == true;
      });
    } catch (e) {
      if (mounted) setState(() => _termine = 'Ce live n’est plus disponible.');
    }
  }

  @override
  void dispose() {
    _ecoute?.cancel();
    _s.api.post('/api/rtc/lives/${widget.liveId}/leave', {}).catchError((_) => null);
    _m?.fermer();
    _rendu.dispose();
    finSalle();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final h = Map<String, dynamic>.from(_live?['host'] as Map? ?? {});
    final nom = '${h['name'] ?? ''}';
    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(fit: StackFit.expand, children: [
        if (_video)
          rtc.RTCVideoView(_rendu, objectFit: rtc.RTCVideoViewObjectFit.RTCVideoViewObjectFitCover)
        else
          Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
            Visage(session: _s, nom: nom, avatar: h['avatar_url'] as String?, taille: 96),
            const SizedBox(height: 12),
            const Text('Connexion au live…', style: TextStyle(color: Colors.white70)),
          ])),
        _ombre(),
        SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Row(children: [
              Flexible(
                child: Container(
                  padding: const EdgeInsets.fromLTRB(4, 4, 6, 4),
                  decoration: BoxDecoration(color: const Color(0x59000000), borderRadius: BorderRadius.circular(99)),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    Visage(session: _s, nom: nom, avatar: h['avatar_url'] as String?, taille: 34),
                    const SizedBox(width: 8),
                    Flexible(child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                      Text(nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w600)),
                      Text('${_live?['title'] ?? ''}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white70, fontSize: 11)),
                    ])),
                    if (_live != null && !_suivi) ...[
                      const SizedBox(width: 8),
                      FilledButton(
                        style: FilledButton.styleFrom(backgroundColor: _rose, minimumSize: const Size(0, 30), padding: const EdgeInsets.symmetric(horizontal: 12), shape: const StadiumBorder()),
                        onPressed: () async {
                          try {
                            await _s.api.post('/api/social/follow', {'followerId': _s.id, 'followerType': _s.identity['userType'], 'followingId': '${h['id']}', 'followingType': 'student'});
                            if (mounted) setState(() => _suivi = true);
                          } catch (_) {}
                        },
                        child: const Text('Suivre', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                      ),
                    ],
                  ]),
                ),
              ),
              const Spacer(),
              badgeLive(),
              const SizedBox(width: 6),
              pastille(Icons.visibility_outlined, '$spectateurs'),
              IconButton(tooltip: 'Quitter le live', onPressed: () => Navigator.of(context).maybePop(), icon: const Icon(Icons.close, color: Colors.white)),
            ]),
          ),
        ),
        vueCoeurs(),
        if (_live != null && _termine == null)
          vueChat(_s, widget.liveId, onLike: () {
            coeur();
            _s.api.post('/api/rtc/lives/${widget.liveId}/react', {'emoji': '❤️'}).catchError((_) => null);
          }),
        if (_termine != null)
          _fin(context, titre: _termine!, texte: nom.isEmpty ? null : 'Merci d’avoir suivi $nom.', action: 'Voir d’autres lives', visage: nom.isEmpty ? null : Visage(session: _s, nom: nom, avatar: h['avatar_url'] as String?, taille: 88)),
      ]),
    );
  }
}

/// Studio de l'animateur : aperçu caméra, titre, passage en direct, bilan.
class LiveStudio extends StatefulWidget {
  const LiveStudio({super.key});
  @override
  State<LiveStudio> createState() => _LiveStudioState();
}

class _LiveStudioState extends State<LiveStudio> with _Salle {
  late final Session _s = SessionScope.of(context);
  final _titre = TextEditingController();
  final _rendu = rtc.RTCVideoRenderer();
  Maillage? _m;
  Map<String, dynamic>? _live;
  bool _pret = false, _micro = true, _camera = true;
  String? _erreur;
  (int, int, int)? _bilan;
  int _pic = 0;
  Timer? _ping;
  StreamSubscription<EvenementTempsReel>? _ecoute;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_m != null) return;
    final m = _m = Maillage(_s.api);
    _rendu.initialize().then((_) => m.demarrerLocal(video: true)).then((local) {
      _rendu.srcObject = local;
      if (mounted) setState(() => _pret = true);
    }).catchError((Object _) {
      if (mounted) setState(() => _erreur = 'Autorisez la caméra et le micro pour lancer un live.');
    });
  }

  Future<void> _direct() async {
    try {
      final r = await _s.api.post('/api/rtc/lives', {'title': _titre.text.trim()}) as Map;
      final l = Map<String, dynamic>.from(r['live'] as Map);
      final ancien = _m!;
      final m = _m = Maillage(_s.api, liveId: '${l['id']}', ice: r['iceServers'] as List? ?? const [])..local = ancien.local;
      m.onChange = () {};
      _ping = Timer.periodic(const Duration(seconds: 20), (_) => _s.api.post('/api/rtc/lives/${l['id']}/ping', {}).catchError((_) => null));
      _ecoute = _s.tempsReel.ecouter(['live:'], (e) {
        final d = e.donnees;
        if ('${d['liveId']}' != '${l['id']}') return;
        switch (e.type) {
          case 'live:viewer':
            m.appeler('${(d['viewer'] as Map?)?['id']}');
          case 'live:left':
            m.retirer('${d['viewerId']}');
          case 'live:signal':
            m.traiter('${d['from']}', Map<String, dynamic>.from(d['data'] as Map? ?? {}));
          default:
            evenementSalle(e);
            _pic = max(_pic, spectateurs);
        }
      });
      setState(() => _live = l);
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }

  Future<void> _terminer() async {
    final l = _live;
    if (l == null) {
      await Navigator.of(context).maybePop();
      return;
    }
    final debut = DateTime.tryParse('${l['startedAt']}') ?? DateTime.now();
    _ping?.cancel();
    _ecoute?.cancel();
    await _s.api.post('/api/rtc/lives/${l['id']}/end', {}).catchError((_) => null);
    await _m?.fermer();
    setState(() {
      _live = null;
      _bilan = (max(1, DateTime.now().difference(debut).inMinutes), _pic, likes);
    });
  }

  @override
  void dispose() {
    _ping?.cancel();
    _ecoute?.cancel();
    final l = _live;
    if (l != null) _s.api.post('/api/rtc/lives/${l['id']}/end', {}).catchError((_) => null);
    _m?.fermer();
    _rendu.dispose();
    _titre.dispose();
    finSalle();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l = _live;
    final b = _bilan;
    return Scaffold(
      backgroundColor: Colors.black,
      resizeToAvoidBottomInset: true,
      body: Stack(fit: StackFit.expand, children: [
        if (_pret && _camera) rtc.RTCVideoView(_rendu, mirror: true, objectFit: rtc.RTCVideoViewObjectFit.RTCVideoViewObjectFitCover),
        _ombre(),
        if (b != null)
          _fin(context, titre: 'Live terminé', chiffres: [('${b.$1} min', 'Durée'), ('${b.$2}', 'Spectateurs max.'), ('${b.$3}', 'J’aime')], action: 'Terminer')
        else if (l != null) ...[
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Row(children: [
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('${l['title']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
                  const Text('En direct', style: TextStyle(color: Colors.white70, fontSize: 12)),
                ])),
                badgeLive(),
                const SizedBox(width: 6),
                pastille(Icons.visibility_outlined, '$spectateurs'),
                const SizedBox(width: 8),
                FilledButton(
                  style: FilledButton.styleFrom(backgroundColor: Colors.white, foregroundColor: Colors.black, minimumSize: const Size(0, 34), shape: const StadiumBorder()),
                  onPressed: _terminer,
                  child: const Text('Terminer', style: TextStyle(fontWeight: FontWeight.w700)),
                ),
              ]),
            ),
          ),
          Positioned(
            right: 12,
            top: MediaQuery.sizeOf(context).height * .3,
            child: Column(children: [
              for (final (i, lib, f) in [
                (_micro ? Icons.mic : Icons.mic_off, _micro ? 'Couper le micro' : 'Activer le micro', () { setState(() => _micro = !_micro); _m?.micro(_micro); }),
                (_camera ? Icons.videocam : Icons.videocam_off, _camera ? 'Couper la caméra' : 'Activer la caméra', () { setState(() => _camera = !_camera); _m?.camera(_camera); }),
                (Icons.cameraswitch_outlined, 'Retourner la caméra', () => _m?.retournerCamera()),
              ])
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Material(color: const Color(0x66000000), shape: const CircleBorder(), child: IconButton(tooltip: lib, onPressed: f, icon: Icon(i, color: Colors.white))),
                ),
            ]),
          ),
          vueCoeurs(),
          vueChat(_s, '${l['id']}', onLike: coeur),
        ] else
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(children: [
                Align(alignment: Alignment.topRight, child: IconButton(tooltip: 'Fermer le studio', onPressed: () => Navigator.of(context).maybePop(), icon: const Icon(Icons.close, color: Colors.white))),
                const Spacer(),
                Container(
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(color: const Color(0xD1121214), borderRadius: BorderRadius.circular(20)),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    Row(children: [badgeLive(), const SizedBox(width: 8), const Text('Studio', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700))]),
                    const SizedBox(height: 14),
                    TextField(
                      controller: _titre,
                      maxLength: 120,
                      style: const TextStyle(color: Colors.white),
                      decoration: InputDecoration(
                        labelText: 'Titre du live',
                        labelStyle: const TextStyle(color: Colors.white70),
                        hintText: 'Ex. : Questions-réponses du soir',
                        hintStyle: const TextStyle(color: Colors.white38),
                        counterStyle: const TextStyle(color: Colors.white38),
                        filled: true,
                        fillColor: const Color(0x0FFFFFFF),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                    ),
                    Text(_erreur ?? 'Vos abonnés seront prévenus dès le début du live.', style: TextStyle(color: _erreur == null ? Colors.white60 : const Color(0xFFFF6B81), fontSize: 13)),
                    const SizedBox(height: 14),
                    FilledButton.icon(
                      style: FilledButton.styleFrom(backgroundColor: _rose, minimumSize: const Size(0, 48), shape: const StadiumBorder()),
                      onPressed: _pret ? _direct : null,
                      icon: const Icon(Icons.sensors),
                      label: const Text('Passer en direct', style: TextStyle(fontWeight: FontWeight.w700)),
                    ),
                  ]),
                ),
              ]),
            ),
          ),
      ]),
    );
  }
}
