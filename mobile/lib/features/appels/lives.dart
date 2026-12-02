// Lives façon TikTok : liste (onglet « Live » des Reels), studio de
// l'animateur et salle du spectateur (vidéo plein cadre, commentaires et cœurs
// en direct, compteur de spectateurs, Suivre).
import 'dart:async';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart' as rtc;
import 'package:share_plus/share_plus.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../core/suivis.dart';
import '../../core/temps_reel.dart';
import 'appels.dart' show Visage;
import 'live_ui.dart';
import 'rtc.dart';

const _rose = rose;

Widget badgeLive() => Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(color: _rose, borderRadius: BorderRadius.circular(5)),
      child: const Text('LIVE', style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: .8)),
    );

Widget pastille(IconData i, String t) => Container(
      height: 28,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      decoration: BoxDecoration(color: const Color(0x4D000000), borderRadius: BorderRadius.circular(14)),
      child: Row(mainAxisSize: MainAxisSize.min, children: [Icon(i, size: 15, color: Colors.white), const SizedBox(width: 4), Text(t, style: const TextStyle(color: Colors.white, fontSize: 12.5, fontWeight: FontWeight.w600))]),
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

/// Commentaires, cœurs, saisie et colonne d'actions, communs au studio et à la salle.
mixin _Salle<T extends StatefulWidget> on State<T> {
  final commentaires = <Map<String, dynamic>>[];
  final flottants = <Map<String, dynamic>>[];
  final coeurs = Coeurs();
  final majCommentaires = ValueNotifier<int>(0);
  final champ = TextEditingController();
  int likes = 0, spectateurs = 0;
  DateTime _dernierJaime = DateTime(0);

  void ajouterCommentaire(Map<String, dynamic> c) {
    if (c.isEmpty || commentaires.any((x) => x['id'] == c['id'])) return;
    commentaires.add(c);
    if (commentaires.length > 200) commentaires.removeAt(0);
    flottants.add(c);
    if (flottants.length > 6) flottants.removeAt(0);
    majCommentaires.value++;
  }

  void finSalle() {
    champ.dispose();
    majCommentaires.dispose();
  }

  /// J'aime : éclat à l'endroit touché (double tap) ou cœur qui monte (bouton).
  void jaime(Session s, String? liveId, [Offset? a]) {
    coeurs.eclat(a);
    if (liveId == null) return;
    final now = DateTime.now();
    if (now.difference(_dernierJaime).inMilliseconds < 250) return;
    _dernierJaime = now;
    s.api.post('/api/rtc/lives/$liveId/react', {'emoji': '❤️'}).catchError((_) => null);
  }

  Widget vueFlottants(Session s) => CommentairesFlottants(session: s, items: [...flottants], fin: (c) {
        if (!mounted) return;
        setState(() => flottants.remove(c));
      });

  void voirCommentaires(Session s, String? liveId) => ouvrirCommentaires(context, s, () => commentaires, majCommentaires,
      onEnvoyer: liveId == null ? null : (t) => s.api.post('/api/rtc/lives/$liveId/comment', {'text': t}).then((_) {}, onError: (_) {}));

  /// Barre du bas façon TikTok Live : pilule « Ajouter un commentaire… » (sans cadre),
  /// partage puis cœur rose ; les autres commandes sont dans la colonne de droite.
  Widget barre(Session s, String liveId, List<Widget> droite) => Positioned.fill(
        child: Stack(children: [
          ColonneLive(boutons: droite),
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(10, 6, 8, 8),
                child: Row(children: [
                  Expanded(
                    child: Container(
                      height: 40,
                      decoration: BoxDecoration(color: const Color(0x59000000), borderRadius: BorderRadius.circular(20)),
                      padding: const EdgeInsets.only(left: 14, right: 4),
                      child: ValueListenableBuilder<TextEditingValue>(
                        valueListenable: champ,
                        builder: (_, v, _) => Row(children: [
                          Expanded(
                            child: TextField(
                              controller: champ,
                              maxLength: 300,
                              style: const TextStyle(color: Colors.white, fontSize: 14),
                              cursorColor: Colors.white,
                              textInputAction: TextInputAction.send,
                              onSubmitted: (_) => _envoyer(s, liveId),
                              decoration: const InputDecoration(
                                counterText: '',
                                isCollapsed: true,
                                hintText: 'Ajouter un commentaire…',
                                hintStyle: TextStyle(color: Color(0xB3FFFFFF), fontSize: 14),
                                border: InputBorder.none,
                                enabledBorder: InputBorder.none,
                                focusedBorder: InputBorder.none,
                                filled: false,
                              ),
                            ),
                          ),
                          if (v.text.trim().isNotEmpty)
                            GestureDetector(
                              onTap: () => _envoyer(s, liveId),
                              child: Container(
                                width: 32,
                                height: 32,
                                decoration: const BoxDecoration(color: Color(0xFFFE2C55), shape: BoxShape.circle),
                                child: const Icon(Icons.arrow_upward_rounded, size: 19, color: Colors.white),
                              ),
                            )
                          else
                            const Padding(padding: EdgeInsets.only(right: 8), child: Icon(Icons.sentiment_satisfied_alt_rounded, size: 21, color: Color(0xCCFFFFFF))),
                        ]),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Semantics(
                    button: true,
                    label: 'Partager le live',
                    excludeSemantics: true,
                    child: GestureDetector(
                      onTap: () => SharePlus.instance.share(ShareParams(text: 'Rejoignez ce live sur Yann : https://yann.horyzonshq.tech/lives/$liveId')),
                      child: const SizedBox(width: 36, height: 40, child: Icon(Icons.reply_rounded, size: 28, color: Colors.white, textDirection: TextDirection.rtl)),
                    ),
                  ),
                  const SizedBox(width: 6),
                  BoutonJaimeLive(libelle: 'J’aime (${compte(likes)})', onTap: (o) => jaime(s, liveId, o)),
                ]),
              ),
            ),
          ),
        ]),
      );

  RondLive boutonCommentaires(Session s, String? liveId) =>
      RondLive(icone: Icons.chat_bubble_outline_rounded, libelle: 'Commentaires (${commentaires.length})', legende: compte(commentaires.length), taille: 44, onTap: () => voirCommentaires(s, liveId));

  /// Caméra avant / arrière : l'icône, la légende et la rotation suivent la face active.
  bool avant = true;
  double toursCamera = 0;
  Future<void> Function()? get retourner;
  RondLive boutonRetourner() => RondLive(
        icone: avant ? Icons.camera_front_rounded : Icons.camera_rear_rounded,
        libelle: avant ? 'Passer à la caméra arrière' : 'Passer à la caméra avant',
        legende: avant ? 'Avant' : 'Arrière',
        taille: 44,
        tours: toursCamera,
        onTap: () async {
          final f = retourner;
          if (f == null) return;
          setState(() {
            avant = !avant;
            toursCamera += .5;
          });
          try {
            await f();
          } catch (_) {
            if (mounted) setState(() => avant = !avant);
          }
        },
      );


  Future<void> _envoyer(Session s, String liveId) async {
    final t = champ.text.trim();
    if (t.isEmpty) return;
    champ.clear();
    try {
      await s.api.post('/api/rtc/lives/$liveId/comment', {'text': t});
    } catch (_) {}
  }

  void info(String t) => ScaffoldMessenger.maybeOf(context)?.showSnackBar(SnackBar(content: Text(t), behavior: SnackBarBehavior.floating, duration: const Duration(seconds: 2)));

  /// Événements communs ; renvoie vrai s'il a été traité.
  bool evenementSalle(EvenementTempsReel e) {
    final d = e.donnees;
    switch (e.type) {
      case 'live:comment':
        ajouterCommentaire(Map<String, dynamic>.from(d['comment'] as Map? ?? {}));
      case 'live:count':
        spectateurs = (d['viewers'] as num?)?.toInt() ?? 0;
      case 'live:react':
        likes = (d['likes'] as num?)?.toInt() ?? likes;
        coeurs.monter();
      default:
        return false;
    }
    if (mounted) setState(() {});
    return true;
  }
}

List<Map<String, dynamic>> _profils(Object? l) => [for (final p in (l as List? ?? const [])) Map<String, dynamic>.from(p as Map)];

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

/// Salle du spectateur (et de l'invité monté sur le live).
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
  @override
  Future<void> Function()? get retourner => _m == null ? null : () => _m!.retournerCamera();
  List<dynamic> _ice = const [];
  String _moi = '';
  final _rendus = Rendus();
  final _rendLocal = rtc.RTCVideoRenderer();
  var _invites = <Map<String, dynamic>>[];
  bool _suivi = false, _scene = false, _demande = false, _micro = true, _camera = true;
  String? _termine;
  StreamSubscription<EvenementTempsReel>? _ecoute;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_ecoute != null) return;
    _rendLocal.initialize();
    _ecoute = _s.tempsReel.ecouter(['live:'], _evenement);
    _rejoindre();
  }

  Maillage _nouveau() {
    final m = _m = Maillage(_s.api, liveId: widget.liveId, ice: _ice);
    m.onChange = () => _rendus.synchroniser(m.distants, () {
          if (mounted) setState(() {});
        });
    return m;
  }

  void _evenement(EvenementTempsReel e) {
    final d = e.donnees;
    if ('${d['liveId']}' != widget.liveId) return;
    final m = _m;
    switch (e.type) {
      case 'live:signal':
        m?.traiter('${d['from']}', Map<String, dynamic>.from(d['data'] as Map? ?? {}), reception: !_scene);
      case 'live:ended':
        setState(() => _termine = 'Le live est terminé.');
        m?.fermer();
      case 'live:guest':
        setState(() => _invites = _profils(d['guests']));
        if ('${(d['member'] as Map?)?['id']}' == _moi) _monter([for (final x in (d['members'] as List? ?? const [])) '$x']);
      case 'live:guest-left':
        setState(() => _invites = _profils(d['guests']));
        final x = '${d['memberId']}';
        if (x == _moi) {
          if (_scene) {
            _descendre(prevenir: false);
            info('Vous êtes redescendu(e) parmi les spectateurs.');
          }
        } else if (_scene) {
          m?.appeler(x, reset: true);
        } else {
          m?.retirer(x);
        }
      case 'live:viewer':
        if (_scene) m?.appeler('${(d['viewer'] as Map?)?['id']}');
      case 'live:left':
        if (_scene) m?.retirer('${d['viewerId']}');
      case 'live:request-declined':
        setState(() => _demande = false);
        info('L’animateur n’a pas accepté votre demande pour le moment.');
      default:
        evenementSalle(e);
    }
  }

  Future<void> _rejoindre() async {
    try {
      final r = await _s.api.post('/api/rtc/lives/${widget.liveId}/join', {}) as Map;
      final l = Map<String, dynamic>.from(r['live'] as Map);
      _ice = r['iceServers'] as List? ?? const [];
      _moi = '${r['me'] ?? _s.id}';
      final m = _nouveau();
      await m.hautParleur(true);
      for (final c in _profils(r['comments'])) {
        commentaires.add(c);
      }
      setState(() {
        _live = l;
        spectateurs = (l['viewers'] as num?)?.toInt() ?? 0;
        likes = (l['likes'] as num?)?.toInt() ?? 0;
        _suivi = l['following'] == true || Suivis.instance.suit('${(l['host'] is Map ? l['host']['id'] : '') ?? ''}');
        _invites = _profils(l['guests']);
      });
    } catch (e) {
      if (mounted) setState(() => _termine = 'Ce live n’est plus disponible.');
    }
  }

  /// Accepté par l'animateur : connexions neuves, j'envoie mon image et ma voix à tous.
  Future<void> _monter(List<String> membres) async {
    await _m?.fermer();
    final m = _nouveau();
    try {
      _rendLocal.srcObject = await m.demarrerLocal(video: true);
    } catch (_) {
      info('Autorisez la caméra et le micro pour participer.');
      _s.api.post('/api/rtc/lives/${widget.liveId}/guests/$_moi/leave', {}).catchError((_) => null);
      _nouveau();
      return;
    }
    await m.hautParleur(true);
    if (!mounted) return;
    setState(() {
      _scene = true;
      _demande = false;
      _micro = true;
      _camera = true;
    });
    for (final x in membres) {
      if (x != _moi) m.appeler(x, reset: true);
    }
  }

  Future<void> _descendre({bool prevenir = true}) async {
    if (prevenir) _s.api.post('/api/rtc/lives/${widget.liveId}/guests/$_moi/leave', {}).catchError((_) => null);
    await _m?.fermer();
    _rendLocal.srcObject = null;
    _nouveau();
    if (mounted) setState(() => _scene = false);
  }

  Future<void> _demander() async {
    try {
      await _s.api.post('/api/rtc/lives/${widget.liveId}/request', {});
      setState(() => _demande = true);
      info('Demande envoyée à l’animateur');
    } catch (e) {
      info(e is ApiException ? e.message : 'Demande impossible.');
    }
  }

  @override
  void dispose() {
    _ecoute?.cancel();
    _s.api.post('/api/rtc/lives/${widget.liveId}/leave', {}).catchError((_) => null);
    _m?.fermer();
    _rendus.liberer();
    _rendLocal.dispose();
    finSalle();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final h = Map<String, dynamic>.from(_live?['host'] as Map? ?? {});
    final nom = '${h['name'] ?? ''}';
    final tuiles = [
      Tuile(id: '${h['id']}', nom: nom, avatar: h['avatar_url'] as String?, rendu: _rendus.map['${h['id']}'] ?? (_invites.isEmpty && _rendus.map.length == 1 ? _rendus.map.values.first : null), hote: true),
      for (final g in _invites)
        '${g['id']}' == _moi
            ? Tuile(id: _moi, nom: 'Vous', rendu: _camera ? _rendLocal : null, miroir: avant)
            : Tuile(id: '${g['id']}', nom: '${g['name'] ?? ''}', avatar: g['avatar_url'] as String?, rendu: _rendus.map['${g['id']}']),
    ];
    return Scaffold(
      backgroundColor: Colors.black,
      resizeToAvoidBottomInset: false,
      body: GestureDetector(
        onDoubleTapDown: (t) => jaime(_s, widget.liveId, t.localPosition),
        onDoubleTap: () {},
        child: Stack(fit: StackFit.expand, children: [
          ScenePartagee(session: _s, tuiles: tuiles),
          _ombre(),
          // En-tête façon TikTok Live : capsule de l'animateur (avatar, nom, j'aime, +),
          // à droite le nombre de spectateurs et la fermeture.
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(10, 8, 6, 0),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Flexible(
                    child: Container(
                      height: 40,
                      padding: const EdgeInsets.fromLTRB(3, 3, 4, 3),
                      decoration: BoxDecoration(color: const Color(0x4D000000), borderRadius: BorderRadius.circular(20)),
                      child: Row(mainAxisSize: MainAxisSize.min, children: [
                        Visage(session: _s, nom: nom, avatar: h['avatar_url'] as String?, taille: 34),
                        const SizedBox(width: 7),
                        Flexible(
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [
                            Text(nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700, height: 1.15)),
                            Text('${compte(likes)} j’aime', maxLines: 1, style: const TextStyle(color: Color(0xCCFFFFFF), fontSize: 10.5, height: 1.2)),
                          ]),
                        ),
                        const SizedBox(width: 8),
                        if (_live != null && !_suivi && !Suivis.estMoi(_s, '${h['id']}'))
                          Semantics(
                            button: true,
                            label: 'Suivre $nom',
                            excludeSemantics: true,
                            child: GestureDetector(
                              onTap: () async {
                                try {
                                  var suivi = await Suivis.instance.basculer(_s, '${h['id']}');
                                  if (!suivi) suivi = await Suivis.instance.basculer(_s, '${h['id']}');
                                  if (mounted) setState(() => _suivi = suivi);
                                } catch (_) {}
                              },
                              child: Container(
                                height: 30,
                                padding: const EdgeInsets.symmetric(horizontal: 12),
                                alignment: Alignment.center,
                                decoration: BoxDecoration(color: _rose, borderRadius: BorderRadius.circular(15)),
                                child: const Text('Suivre', style: TextStyle(color: Colors.white, fontSize: 12.5, fontWeight: FontWeight.w700)),
                              ),
                            ),
                          )
                        else
                          const SizedBox(width: 4),
                      ]),
                    ),
                  ),
                  const Spacer(),
                  pastille(Icons.person_outline_rounded, compte(spectateurs)),
                  IconButton(tooltip: 'Quitter le live', onPressed: () => Navigator.of(context).maybePop(), icon: const Icon(Icons.close_rounded, color: Colors.white, size: 26)),
                ]),
                const SizedBox(height: 8),
                Row(children: [
                  badgeLive(),
                  const SizedBox(width: 6),
                  if ('${_live?['title'] ?? ''}'.isNotEmpty)
                    Flexible(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(color: const Color(0x4D000000), borderRadius: BorderRadius.circular(10)),
                        child: Text('${_live?['title']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w500)),
                      ),
                    ),
                ]),
              ]),
            ),
          ),
          CoucheCoeurs(coeurs: coeurs),
          if (_live != null && _termine == null) ...[
            vueFlottants(_s),
            barre(_s, widget.liveId, [
              boutonCommentaires(_s, widget.liveId),
              if (_scene) ...[
                RondLive(icone: _micro ? Icons.mic_rounded : Icons.mic_off_rounded, libelle: _micro ? 'Couper le micro' : 'Activer le micro', legende: _micro ? 'Micro' : 'Coupé', taille: 44, actif: !_micro, onTap: () {
                  setState(() => _micro = !_micro);
                  _m?.micro(_micro);
                }),
                RondLive(icone: _camera ? Icons.videocam_rounded : Icons.videocam_off_rounded, libelle: _camera ? 'Couper la caméra' : 'Activer la caméra', legende: _camera ? 'Caméra' : 'Coupée', taille: 44, actif: !_camera, onTap: () {
                  setState(() => _camera = !_camera);
                  _m?.camera(_camera);
                }),
                if (_camera) boutonRetourner(),
                RondLive(icone: Icons.call_end_rounded, libelle: 'Quitter la scène', legende: 'Quitter', taille: 44, danger: true, onTap: _descendre),
              ] else
                RondLive(icone: _demande ? Icons.hourglass_top_rounded : Icons.group_add_outlined, libelle: _demande ? 'Demande envoyée' : 'Demander à participer', legende: _demande ? 'Envoyée' : 'Participer', taille: 44, actif: _demande, onTap: _demande ? null : _demander),
            ]),
          ],
          if (_termine != null)
            _fin(context, titre: _termine!, texte: nom.isEmpty ? null : 'Merci d’avoir suivi $nom.', action: 'Voir d’autres lives', visage: nom.isEmpty ? null : Visage(session: _s, nom: nom, avatar: h['avatar_url'] as String?, taille: 88)),
        ]),
      ),
    );
  }
}

/// Studio de l'animateur : aperçu caméra, titre, passage en direct, invités, bilan.
class LiveStudio extends StatefulWidget {
  const LiveStudio({super.key});
  @override
  State<LiveStudio> createState() => _LiveStudioState();
}

class _LiveStudioState extends State<LiveStudio> with _Salle {
  late final Session _s = SessionScope.of(context);
  final _titre = TextEditingController();
  final _rendu = rtc.RTCVideoRenderer();
  final _rendus = Rendus();
  Maillage? _m;
  @override
  Future<void> Function()? get retourner => _m == null ? null : () => _m!.retournerCamera();
  Map<String, dynamic>? _live;
  var _invites = <Map<String, dynamic>>[];
  var _demandes = <Map<String, dynamic>>[];
  final _majInvites = ValueNotifier<int>(0);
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

  void _majListes(Map<String, dynamic> d) {
    if (d['guests'] is List) _invites = _profils(d['guests']);
    if (d['requests'] is List) _demandes = _profils(d['requests']);
    _majInvites.value++;
    if (mounted) setState(() {});
  }

  Future<void> _direct() async {
    try {
      final r = await _s.api.post('/api/rtc/lives', {'title': _titre.text.trim()}) as Map;
      final l = Map<String, dynamic>.from(r['live'] as Map);
      final ancien = _m!;
      final m = _m = Maillage(_s.api, liveId: '${l['id']}', ice: r['iceServers'] as List? ?? const [])..local = ancien.local;
      m.onChange = () => _rendus.synchroniser(m.distants, () {
            if (mounted) setState(() {});
          });
      _ping = Timer.periodic(const Duration(seconds: 20), (_) => _s.api.post('/api/rtc/lives/${l['id']}/ping', {}).catchError((_) => null));
      _ecoute = _s.tempsReel.ecouter(['live:'], (e) {
        final d = e.donnees;
        if ('${d['liveId']}' != '${l['id']}') return;
        switch (e.type) {
          case 'live:viewer':
            m.appeler('${(d['viewer'] as Map?)?['id']}');
          case 'live:left':
            m.retirer('${d['viewerId']}');
            _demandes.removeWhere((x) => '${x['id']}' == '${d['viewerId']}');
            _majListes(const {});
          case 'live:signal':
            m.traiter('${d['from']}', Map<String, dynamic>.from(d['data'] as Map? ?? {}));
          case 'live:request':
            _majListes(d);
            info('${(d['member'] as Map?)?['name'] ?? 'Un spectateur'} demande à participer');
          case 'live:guest':
            _majListes(d);
          case 'live:guest-left':
            _majListes(d);
            m.appeler('${d['memberId']}', reset: true);
          default:
            evenementSalle(e);
            _pic = max(_pic, spectateurs);
        }
      });
      setState(() => _live = l);
    } catch (e) {
      if (mounted) info(e is ApiException ? e.message : 'Impossible de lancer le live.');
    }
  }

  Future<void> _repondre(Map<String, dynamic> p, bool accepter) async {
    final l = _live;
    if (l == null) return;
    try {
      final r = await _s.api.post('/api/rtc/lives/${l['id']}/guests/${p['id']}', {'accept': accepter}) as Map;
      _majListes(Map<String, dynamic>.from(r));
    } catch (e) {
      info(e is ApiException ? e.message : 'Action impossible.');
    }
  }

  void _retirer(Map<String, dynamic> p) {
    final l = _live;
    if (l != null) _s.api.post('/api/rtc/lives/${l['id']}/guests/${p['id']}/leave', {}).catchError((_) => null);
  }

  Future<void> _feuilleInvites() => showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        backgroundColor: const Color(0xF5141416),
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
        builder: (ctx) => SizedBox(
          height: MediaQuery.sizeOf(context).height * .55,
          child: ValueListenableBuilder<int>(
            valueListenable: _majInvites,
            builder: (_, _, _) => Column(children: [
              const SizedBox(height: 8),
              Container(width: 36, height: 4, decoration: BoxDecoration(color: Colors.white30, borderRadius: BorderRadius.circular(2))),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 8, 4),
                child: Row(children: [
                  const Text('Invités', style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w600)),
                  const SizedBox(width: 6),
                  Text('${_invites.length} / 3 sur scène', style: const TextStyle(color: Colors.white60)),
                  const Spacer(),
                  IconButton(tooltip: 'Fermer', onPressed: () => Navigator.of(ctx).pop(), icon: const Icon(Icons.close, color: Colors.white)),
                ]),
              ),
              Expanded(
                child: _invites.isEmpty && _demandes.isEmpty
                    ? const Center(child: Padding(padding: EdgeInsets.all(24), child: Text('Aucune demande pour l’instant.\nLes spectateurs peuvent demander à participer.', textAlign: TextAlign.center, style: TextStyle(color: Colors.white60))))
                    : ListView(padding: const EdgeInsets.symmetric(horizontal: 8), children: [
                        for (final g in _invites)
                          ListTile(
                            leading: Visage(session: _s, nom: '${g['name'] ?? ''}', avatar: g['avatar_url'] as String?, taille: 40),
                            title: Text('${g['name'] ?? ''}', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
                            subtitle: const Text('Sur scène', style: TextStyle(color: Colors.white60)),
                            trailing: TextButton(onPressed: () => _retirer(g), child: const Text('Retirer', style: TextStyle(color: Colors.white))),
                          ),
                        for (final p in _demandes)
                          ListTile(
                            leading: Visage(session: _s, nom: '${p['name'] ?? ''}', avatar: p['avatar_url'] as String?, taille: 40),
                            title: Text('${p['name'] ?? ''}', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
                            subtitle: const Text('Demande à participer', style: TextStyle(color: Colors.white60)),
                            trailing: Row(mainAxisSize: MainAxisSize.min, children: [
                              IconButton(tooltip: 'Refuser ${p['name'] ?? ''}', onPressed: () => _repondre(p, false), icon: const Icon(Icons.close, color: Colors.white70)),
                              FilledButton(
                                style: FilledButton.styleFrom(backgroundColor: _rose, shape: const StadiumBorder()),
                                onPressed: _invites.length >= 3 ? null : () => _repondre(p, true),
                                child: const Text('Accepter'),
                              ),
                            ]),
                          ),
                      ]),
              ),
            ]),
          ),
        ),
      );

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
    _rendus.liberer();
    _titre.dispose();
    _majInvites.dispose();
    finSalle();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l = _live;
    final b = _bilan;
    final tuiles = [
      Tuile(id: 'moi', nom: 'Vous', rendu: _pret && _camera ? _rendu : null, miroir: avant, hote: true),
      if (l != null)
        for (final g in _invites) Tuile(id: '${g['id']}', nom: '${g['name'] ?? ''}', avatar: g['avatar_url'] as String?, rendu: _rendus.map['${g['id']}'], retirer: () => _retirer(g)),
    ];
    return Scaffold(
      backgroundColor: Colors.black,
      resizeToAvoidBottomInset: l == null,
      body: GestureDetector(
        onDoubleTapDown: l == null ? null : (t) => jaime(_s, null, t.localPosition),
        onDoubleTap: l == null ? null : () {},
        child: Stack(fit: StackFit.expand, children: [
          if (_pret) ScenePartagee(session: _s, tuiles: tuiles),
          _ombre(),
          if (b != null)
            _fin(context, titre: 'Live terminé', chiffres: [('${b.$1} min', 'Durée'), ('${b.$2}', 'Spectateurs max.'), ('${b.$3}', 'J’aime')], action: 'Terminer')
          else if (l != null) ...[
            SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(10, 8, 6, 0),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Row(children: [
                    Flexible(
                      child: Container(
                        height: 40,
                        padding: const EdgeInsets.fromLTRB(3, 3, 12, 3),
                        decoration: BoxDecoration(color: const Color(0x4D000000), borderRadius: BorderRadius.circular(20)),
                        child: Row(mainAxisSize: MainAxisSize.min, children: [
                          Visage(session: _s, nom: _s.name, avatar: _s.user?['avatar_url'] as String?, taille: 34),
                          const SizedBox(width: 7),
                          Flexible(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [
                              Text('${l['title']}'.isEmpty ? _s.name : '${l['title']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700, height: 1.15)),
                              Text('${compte(likes)} j’aime', maxLines: 1, style: const TextStyle(color: Color(0xCCFFFFFF), fontSize: 10.5, height: 1.2)),
                            ]),
                          ),
                        ]),
                      ),
                    ),
                    const Spacer(),
                    pastille(Icons.person_outline_rounded, compte(spectateurs)),
                    IconButton(tooltip: 'Terminer le live', onPressed: _terminer, icon: const Icon(Icons.power_settings_new_rounded, color: Colors.white, size: 25)),
                  ]),
                  const SizedBox(height: 8),
                  badgeLive(),
                ]),
              ),
            ),
            CoucheCoeurs(coeurs: coeurs),
            vueFlottants(_s),
            barre(_s, '${l['id']}', [
              boutonCommentaires(_s, '${l['id']}'),
              RondLive(icone: Icons.group_add_outlined, libelle: 'Invités et demandes (${_demandes.length})', legende: 'Invités', taille: 44, pastille: _demandes.length, onTap: _feuilleInvites),
              RondLive(icone: _micro ? Icons.mic_rounded : Icons.mic_off_rounded, libelle: _micro ? 'Couper le micro' : 'Activer le micro', legende: _micro ? 'Micro' : 'Coupé', taille: 44, actif: !_micro, onTap: () {
                setState(() => _micro = !_micro);
                _m?.micro(_micro);
              }),
              RondLive(icone: _camera ? Icons.videocam_rounded : Icons.videocam_off_rounded, libelle: _camera ? 'Couper la caméra' : 'Activer la caméra', legende: _camera ? 'Caméra' : 'Coupée', taille: 44, actif: !_camera, onTap: () {
                setState(() => _camera = !_camera);
                _m?.camera(_camera);
              }),
              if (_camera) boutonRetourner(),
            ]),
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
      ),
    );
  }
}
