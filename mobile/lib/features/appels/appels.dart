// Appels audio/vidéo (tête-à-tête, groupes, communautés) façon WhatsApp :
// écran d'appel sortant, appel entrant plein écran, grille vidéo, image dans
// l'image, micro, caméra, haut-parleur, retournement de caméra, durée.
import 'package:cached_network_image/cached_network_image.dart';
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart' as rtc;
import 'package:just_audio/just_audio.dart';

import '../../core/api.dart';
import '../../core/notifications_tel.dart';
import '../../core/session.dart';
import '../../core/systeme.dart';
import '../../core/temps_reel.dart';
import 'rtc.dart';

const _vert = Color(0xFF25D366);
const _rouge = Color(0xFFFF3B30);
const _fond = Color(0xFF0B141A);

String _initiales(String n) => n.trim().split(RegExp(r'\s+')).take(2).map((w) => w.isEmpty ? '' : w[0].toUpperCase()).join();

class Visage extends StatelessWidget {
  const Visage({super.key, required this.session, required this.nom, this.avatar, this.taille = 96});
  final Session session;
  final String nom;
  final String? avatar;
  final double taille;
  @override
  Widget build(BuildContext context) {
    final u = (avatar ?? '').trim();
    return CircleAvatar(
      radius: taille / 2,
      backgroundColor: const Color(0xFF2A3942),
      backgroundImage: u.isEmpty ? null : CachedNetworkImageProvider(session.api.mediaUrl(u)),
      child: u.isEmpty ? Text(_initiales(nom), style: TextStyle(color: Colors.white, fontSize: taille / 2.6, fontWeight: FontWeight.w600)) : null,
    );
  }
}

/// Écoute les appels entrants et ouvre l'écran d'appel (installé au démarrage).
class CentreAppels {
  CentreAppels._();
  static StreamSubscription<EvenementTempsReel>? _abonnement;
  static bool enAppel = false;
  /// Écran d'appel entrant ouvert : boutons de la notification (Répondre / Refuser).
  static VoidCallback? repondreCourant, refuserCourant;

  static void installer(Session s, GlobalKey<NavigatorState> nav) {
    _abonnement?.cancel();
    _abonnement = s.tempsReel.ecouter(['call:incoming'], (e) {
      final appel = Map<String, dynamic>.from(e.donnees['call'] as Map? ?? {});
      if (enAppel || appel.isEmpty) return;
      if (e.donnees['invitedBy'] is Map) appel['invitedBy'] = e.donnees['invitedBy'];
      nav.currentState?.push(MaterialPageRoute<void>(fullscreenDialog: true, builder: (_) => AppelScreen(session: s, entrant: appel)));
    });
  }

  /// Lance un appel depuis une conversation ou un espace (groupe, communauté).
  static Future<void> lancer(BuildContext context, {String? conversationId, String? groupeId, required bool video, required String nom, String? avatar}) async {
    if (enAppel) return;
    final s = SessionScope.of(context);
    await Navigator.of(context).push(MaterialPageRoute<void>(
      fullscreenDialog: true,
      builder: (_) => AppelScreen(session: s, conversationId: conversationId, groupeId: groupeId, video: video, nom: nom, avatar: avatar),
    ));
  }
}

class AppelScreen extends StatefulWidget {
  const AppelScreen({super.key, required this.session, this.entrant, this.repondre = false, this.conversationId, this.groupeId, this.video = false, this.nom = '', this.avatar});
  final Session session;
  final Map<String, dynamic>? entrant;
  /// Ouvert par « Répondre » dans la notification : décroche tout de suite.
  final bool repondre;
  final String? conversationId, groupeId, avatar;
  final bool video;
  final String nom;
  @override
  State<AppelScreen> createState() => _AppelScreenState();
}

enum _Phase { sonnerie, entrant, connexion, enCours, fin }

class _AppelScreenState extends State<AppelScreen> {
  Session get _s => widget.session;
  Maillage? _m;
  String? _id;
  late final bool _video = widget.entrant?['kind'] == 'video' || widget.video;
  late _Phase _phase = widget.entrant != null ? _Phase.entrant : _Phase.sonnerie;
  String _fin = '';
  bool _micro = true, _camera = true, _hp = false;
  /// Caméra ouverte en plein appel vocal.
  rtc.MediaStreamTrack? _camAudio;
  final _membres = <String, String>{};
  final _rendus = <String, rtc.RTCVideoRenderer>{};
  final _rendLocal = rtc.RTCVideoRenderer();
  StreamSubscription<EvenementTempsReel>? _ecoute;
  Timer? _chrono;
  DateTime? _debut;
  Duration _duree = Duration.zero;

  String get _titre {
    final e = widget.entrant;
    if (e == null) return widget.nom;
    final g = e['group'] as Map?;
    return '${g?['name'] ?? (e['from'] as Map?)?['name'] ?? 'Appel'}';
  }

  String? get _avatar {
    final e = widget.entrant;
    if (e == null) return widget.avatar;
    final g = e['group'] as Map?;
    return '${g?['avatar_url'] ?? (e['from'] as Map?)?['avatar_url'] ?? ''}';
  }

  bool get _groupe => widget.groupeId != null || widget.entrant?['group'] != null;

  @override
  void initState() {
    super.initState();
    CentreAppels.enAppel = true;
    _rendLocal.initialize();
    _ecoute = _s.tempsReel.ecouter(['call:'], _evenement);
    if (widget.entrant == null) _sortant();
    if (widget.entrant != null) {
      CentreAppels.repondreCourant = () {
        if (_phase == _Phase.entrant) _accepter();
      };
      CentreAppels.refuserCourant = () {
        if (_phase == _Phase.entrant) _raccrocher();
      };
      if (widget.repondre) {
        unawaited(NotificationsTelephone.finAppel('${widget.entrant!['id']}'));
        WidgetsBinding.instance.addPostFrameCallback((_) => _accepter());
      } else {
        // Sonnerie du téléphone (notification d'appel), arrêtée dès la réponse ou la fin.
        final de = widget.entrant!['from'] as Map?;
        unawaited(NotificationsTelephone.appelEntrant(id: '${widget.entrant!['id']}', nom: _titre, video: _video, destinataire: _s.id, avatar: '${de?['avatar_url'] ?? ''}'));
      }
    }
  }

  Future<void> _preparer(List<dynamic> ice) async {
    final m = _m = Maillage(_s.api, appelId: _id, ice: ice, emplacementVideo: true);
    m.onChange = _rafraichir;
    try {
      await m.demarrerLocal(video: _video);
      _rendLocal.srcObject = m.local;
      await m.hautParleur(_video);
      _hp = _video;
    } catch (_) {
      _terminer('Micro ou caméra non autorisés.');
    }
  }

  /// Tonalité de retour d'appel (« ça sonne chez l'autre ») tant que personne n'a décroché.
  AudioPlayer? _tonalite;

  Future<void> _sonner() async {
    try {
      final p = _tonalite ??= AudioPlayer();
      await p.setAsset('assets/sons/tonalite_appel.wav');
      await p.setLoopMode(LoopMode.one);
      await p.setVolume(.8);
      if (mounted && _phase == _Phase.sonnerie) unawaited(p.play());
    } catch (_) {}
  }

  void _taire() {
    final p = _tonalite;
    _tonalite = null;
    if (p != null) unawaited(p.dispose());
  }

  Future<void> _sortant() async {
    unawaited(_sonner());
    try {
      final r = await _s.api.post('/api/rtc/calls', {
        if (widget.conversationId != null) 'conversationId': widget.conversationId,
        if (widget.groupeId != null) 'groupId': widget.groupeId,
        'kind': _video ? 'video' : 'audio',
      }) as Map;
      _id = '${(r['call'] as Map)['id']}';
      await _preparer(r['iceServers'] as List? ?? const []);
      if (r['existing'] == true) await _rejoindre();
    } catch (e) {
      _terminer(e is ApiException ? e.message : 'L’appel n’a pas pu démarrer.');
    }
  }

  Future<void> _accepter() async {
    _id = '${widget.entrant!['id']}';
    unawaited(NotificationsTelephone.finAppel(_id!));
    setState(() => _phase = _Phase.connexion);
    final r = await _s.api.post('/api/rtc/calls/$_id/accept', {}).catchError((_) => null);
    if (r is! Map) return _terminer('Cet appel est terminé.');
    await _preparer(r['iceServers'] as List? ?? const []);
    for (final p in (r['peers'] as List? ?? const [])) {
      final id = '${(p as Map)['id']}';
      _membres[id] = '${p['name'] ?? 'Membre'}';
      await _m?.appeler(id);
    }
    _connecte();
  }

  Future<void> _rejoindre() async {
    final r = await _s.api.post('/api/rtc/calls/$_id/accept', {}).catchError((_) => null);
    if (r is! Map) return;
    for (final p in (r['peers'] as List? ?? const [])) {
      final id = '${(p as Map)['id']}';
      _membres[id] = '${p['name'] ?? 'Membre'}';
      await _m?.appeler(id);
    }
    _connecte();
  }

  void _connecte() {
    _taire();
    if (!mounted || _debut != null) return;
    _debut = DateTime.now();
    _chrono = Timer.periodic(const Duration(seconds: 1), (_) => setState(() => _duree = DateTime.now().difference(_debut!)));
    setState(() => _phase = _Phase.enCours);
  }

  void _evenement(EvenementTempsReel e) {
    final d = e.donnees;
    if (_id == null && widget.entrant != null) {
      if (e.type == 'call:ended' && '${d['callId']}' == '${widget.entrant!['id']}') _terminer('Appel manqué');
      return;
    }
    if ('${d['callId']}' != _id) return;
    switch (e.type) {
      case 'call:signal':
        _m?.traiter('${d['from']}', Map<String, dynamic>.from(d['data'] as Map? ?? {}));
      case 'call:joined':
        final mb = d['member'] as Map? ?? {};
        _invites.remove('${mb['id']}');
        if ('${mb['id']}' != _s.id) _membres['${mb['id']}'] = '${mb['name'] ?? 'Membre'}';
        _connecte();
      case 'call:left':
        final nom = _membres.remove('${d['memberId']}');
        _m?.retirer('${d['memberId']}');
        if (nom != null && _membres.isNotEmpty) _info('$nom a quitté l’appel');
      case 'call:declined':
        final nom = _invites.remove('${d['memberId']}');
        if (nom != null) _info('$nom n’a pas répondu à l’invitation');
      case 'call:invited':
        final mb = d['member'] as Map? ?? {};
        _invites['${mb['id']}'] = '${mb['name'] ?? 'Membre'}';
        _info('Sonnerie chez ${mb['name'] ?? 'ce membre'}…');
      case 'call:invite-expired':
        final nom = _invites.remove('${d['memberId']}');
        if (nom != null) _info('$nom n’a pas répondu');
      case 'call:ended':
        _terminer(d['reason'] == 'no-answer' ? 'Pas de réponse' : 'Appel terminé');
    }
    _rafraichir();
  }

  final _invites = <String, String>{};

  void _info(String t) {
    if (!mounted) return;
    ScaffoldMessenger.maybeOf(context)?.showSnackBar(SnackBar(content: Text(t), duration: const Duration(seconds: 2), behavior: SnackBarBehavior.floating));
  }

  bool get _maCamera => _video ? _camera : _camAudio != null;

  /// Partage d'écran (Android) : service au premier plan, capture, puis la piste remplace la caméra.
  rtc.MediaStreamTrack? _ecran;
  Future<void> _basculerEcran() async {
    final m = _m;
    if (m == null) return;
    final e = _ecran;
    if (e != null) {
      _ecran = null;
      await e.stop();
      await Systeme.ecranFin();
      rtc.MediaStreamTrack? cam;
      if (_video && _camera) {
        try {
          final flux = await rtc.navigator.mediaDevices.getUserMedia({'audio': false, 'video': {'facingMode': 'user'}});
          cam = flux.getVideoTracks().first;
        } catch (_) {}
      }
      await m.definirEcran(cam ?? _camAudio);
      _rendLocal.srcObject = m.local;
      if (mounted) setState(() {});
      return;
    }
    try {
      await Systeme.ecranDebut();
      final flux = await rtc.navigator.mediaDevices.getDisplayMedia({'video': true, 'audio': false});
      final piste = flux.getVideoTracks().first;
      _ecran = piste;
      piste.onEnded = () {
        if (_ecran == piste) unawaited(_basculerEcran());
      };
      await m.definirEcran(piste);
      _rendLocal.srcObject = m.local;
      if (mounted) setState(() {});
      _info('Votre écran est partagé.');
    } catch (_) {
      await Systeme.ecranFin();
      _info('Partage d’écran annulé.');
    }
  }

  /// Appel vocal : j'ouvre ma caméra (l'autre peut rester en audio).
  Future<void> _basculerCamera() async {
    final m = _m;
    if (m == null) return;
    if (_video) {
      setState(() => _camera = !_camera);
      m.camera(_camera);
      return;
    }
    final t = _camAudio;
    if (t != null) {
      _camAudio = null;
      await m.definirVideo(null);
      await t.stop();
      _rendLocal.srcObject = m.local;
      if (mounted) setState(() {});
      return;
    }
    try {
      final flux = await rtc.navigator.mediaDevices.getUserMedia({'audio': false, 'video': {'facingMode': 'user', 'width': {'ideal': 1280}, 'height': {'ideal': 720}}});
      final piste = flux.getVideoTracks().first;
      _camAudio = piste;
      await m.definirVideo(piste);
      _rendLocal.srcObject = m.local;
      if (!_hp) {
        _hp = true;
        await m.hautParleur(true);
      }
      if (mounted) setState(() {});
    } catch (_) {
      _info('Autorisez la caméra pour l’ouvrir pendant l’appel.');
    }
  }

  Future<void> _inviter() async {
    final id = _id;
    if (id == null) return;
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF1F2C34),
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (_) => InviterFeuille(session: _s, appelId: id, dejaLa: {..._membres.keys, ..._invites.keys}),
    );
  }

  void _rafraichir() {
    final m = _m;
    if (m == null || !mounted) return;
    for (final id in m.distants.keys) {
      if (!_rendus.containsKey(id)) {
        final r = _rendus[id] = rtc.RTCVideoRenderer();
        r.initialize().then((_) {
          r.srcObject = m.distants[id];
          if (mounted) setState(() {});
        });
      }
    }
    for (final id in [..._rendus.keys]) {
      if (!m.distants.containsKey(id)) _rendus.remove(id)?.dispose();
    }
    if (m.distants.isNotEmpty) _connecte();
    setState(() {});
  }

  Future<void> _raccrocher() async {
    final id = _id ?? (widget.entrant?['id'] as String?);
    if (id != null) {
      final voie = _phase == _Phase.entrant ? 'decline' : 'leave';
      _s.api.post('/api/rtc/calls/$id/$voie', {}).catchError((_) => null);
    }
    _terminer('Appel terminé');
  }

  void _terminer(String raison) {
    _taire();
    final e = widget.entrant?['id'];
    if (e != null) unawaited(NotificationsTelephone.finAppel('$e'));
    if (_phase == _Phase.fin || !mounted) return;
    _chrono?.cancel();
    setState(() {
      _phase = _Phase.fin;
      _fin = raison;
    });
    _m?.fermer();
    Future<void>.delayed(const Duration(milliseconds: 1400), () {
      if (mounted) Navigator.of(context).maybePop();
    });
  }

  @override
  void dispose() {
    _taire();
    if (_ecran != null) {
      unawaited(_ecran!.stop());
      unawaited(Systeme.ecranFin());
    }
    CentreAppels.enAppel = false;
    CentreAppels.repondreCourant = null;
    CentreAppels.refuserCourant = null;
    final e = widget.entrant?['id'];
    if (e != null) unawaited(NotificationsTelephone.finAppel('$e'));
    _ecoute?.cancel();
    _chrono?.cancel();
    if (_phase != _Phase.fin && _id != null) _s.api.post('/api/rtc/calls/$_id/leave', {}).catchError((_) => null);
    _m?.fermer();
    _rendLocal.dispose();
    for (final r in _rendus.values) {
      r.dispose();
    }
    super.dispose();
  }

  String get _statut => switch (_phase) {
        _Phase.sonnerie => 'Sonnerie…',
        _Phase.entrant => widget.entrant?['invitedBy'] is Map
            ? '${(widget.entrant!['invitedBy'] as Map)['name']} vous invite à rejoindre l’appel'
            : _video ? 'Appel vidéo entrant' : 'Appel vocal entrant',
        _Phase.connexion => 'Connexion…',
        _Phase.enCours => _format(_duree),
        _Phase.fin => _fin,
      };

  static String _format(Duration d) {
    String p(int v) => v.toString().padLeft(2, '0');
    final h = d.inHours;
    return h > 0 ? '$h:${p(d.inMinutes % 60)}:${p(d.inSeconds % 60)}' : '${p(d.inMinutes)}:${p(d.inSeconds % 60)}';
  }

  Widget _rond(IconData i, String libelle, VoidCallback f, {Color fond = const Color(0x33FFFFFF), Color couleur = Colors.white, bool actif = false, double taille = 54}) => Semantics(
        button: true,
        label: libelle,
        toggled: actif,
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Material(
            color: actif ? Colors.white : fond,
            shape: const CircleBorder(),
            child: InkWell(
              customBorder: const CircleBorder(),
              onTap: f,
              child: SizedBox(width: taille, height: taille, child: Icon(i, color: actif ? Colors.black : couleur, size: taille * .45)),
            ),
          ),
          const SizedBox(height: 8),
          ExcludeSemantics(child: Text(libelle, style: const TextStyle(color: Colors.white70, fontSize: 12))),
        ]),
      );

  Widget _grille() {
    final vues = _rendus.entries.toList();
    if (vues.isEmpty) return const SizedBox.shrink();
    Widget tuile(MapEntry<String, rtc.RTCVideoRenderer> v) => (_m?.aVideo(v.key) ?? false)
        ? rtc.RTCVideoView(v.value, objectFit: rtc.RTCVideoViewObjectFit.RTCVideoViewObjectFitCover)
        : ColoredBox(color: const Color(0xFF1F2C34), child: Center(child: Visage(session: _s, nom: _membres[v.key] ?? '?', taille: 88)));
    if (vues.length == 1) return tuile(vues.first);
    final colonnes = vues.length <= 2 ? 1 : 2;
    return GridView.count(
      crossAxisCount: colonnes,
      childAspectRatio: colonnes == 1 ? MediaQuery.sizeOf(context).width / (MediaQuery.sizeOf(context).height / 2) : .75,
      padding: EdgeInsets.zero,
      physics: const NeverScrollableScrollPhysics(),
      children: [
        for (final v in vues)
          Stack(fit: StackFit.expand, children: [
            tuile(v),
            Positioned(left: 10, bottom: 10, child: Text(_membres[v.key] ?? '', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600, shadows: [Shadow(blurRadius: 6)]))),
          ]),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final m = _m;
    final videoDistante = m != null && _rendus.keys.any(m.aVideo);
    final videoActive = _rendus.isNotEmpty && _phase == _Phase.enCours && (_video || videoDistante || _camAudio != null || _rendus.length > 1);
    return PopScope(
      canPop: _phase == _Phase.fin,
      child: Scaffold(
        backgroundColor: _fond,
        body: Stack(fit: StackFit.expand, children: [
          if (videoActive)
            _grille()
          else if (_video && _m?.local != null && _camera)
            Opacity(opacity: .55, child: rtc.RTCVideoView(_rendLocal, mirror: true, objectFit: rtc.RTCVideoViewObjectFit.RTCVideoViewObjectFitCover))
          else
            const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF1F2C34), _fond]))),
          const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x99000000), Color(0x00000000), Color(0x00000000), Color(0xB3000000)], stops: [0, .25, .6, 1]))),
          SafeArea(
            child: Column(children: [
              const SizedBox(height: 12),
              Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                const Icon(Icons.lock, size: 13, color: Colors.white60),
                const SizedBox(width: 6),
                Text(_groupe ? 'Appel de groupe Yann' : 'Appel Yann', style: const TextStyle(color: Colors.white60, fontSize: 13)),
              ]),
              const SizedBox(height: 24),
              if (!videoActive) ...[
                Visage(session: _s, nom: _titre, avatar: _avatar, taille: 116),
                const SizedBox(height: 20),
              ],
              Semantics(header: true, child: Text(_titre, textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w600))),
              const SizedBox(height: 6),
              Semantics(liveRegion: true, child: Text(_statut, style: TextStyle(color: _phase == _Phase.fin ? _rouge : Colors.white70, fontSize: 15, fontFeatures: const [FontFeature.tabularFigures()]))),
              if (_groupe && _membres.isNotEmpty && !videoActive) ...[
                const SizedBox(height: 10),
                Text(_membres.values.join(', '), maxLines: 2, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: const TextStyle(color: Colors.white54, fontSize: 13)),
              ],
              const Spacer(),
              if (_phase == _Phase.entrant)
                Padding(
                  padding: const EdgeInsets.fromLTRB(40, 0, 40, 36),
                  child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                    _rond(Icons.call_end, 'Refuser', _raccrocher, fond: _rouge, taille: 70),
                    _rond(_video ? Icons.videocam : Icons.call, 'Accepter', _accepter, fond: _vert, taille: 70),
                  ]),
                )
              else if (_phase != _Phase.fin)
                Container(
                  margin: const EdgeInsets.fromLTRB(16, 0, 16, 20),
                  padding: const EdgeInsets.symmetric(vertical: 18, horizontal: 8),
                  decoration: BoxDecoration(color: const Color(0xCC1F2C34), borderRadius: BorderRadius.circular(28)),
                  // Jusqu'à 6 boutons : la rangée se réduit si l'écran est étroit.
                  child: LayoutBuilder(builder: (_, cs) => FittedBox(fit: BoxFit.scaleDown, child: SizedBox(width: cs.maxWidth < 400 ? 400 : cs.maxWidth, child: Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
                    if (_video)
                      _rond(Icons.cameraswitch_outlined, 'Retourner', () => _m?.retournerCamera())
                    else
                      _rond(_hp ? Icons.volume_up : Icons.volume_up_outlined, 'Haut-parleur', () {
                        setState(() => _hp = !_hp);
                        _m?.hautParleur(_hp);
                      }, actif: _hp),
                    _rond(_maCamera ? Icons.videocam : Icons.videocam_off, 'Caméra', _basculerCamera, actif: _maCamera != _video),
                    _rond(_micro ? Icons.mic : Icons.mic_off, 'Micro', () {
                      setState(() => _micro = !_micro);
                      _m?.micro(_micro);
                    }, actif: !_micro),
                    if (_phase == _Phase.enCours) _rond(_ecran != null ? Icons.stop_screen_share_outlined : Icons.screen_share_outlined, _ecran != null ? 'Arrêter le partage' : 'Écran', _basculerEcran, actif: _ecran != null),
                    if (_phase == _Phase.enCours) _rond(Icons.person_add_alt_1, 'Inviter', _inviter),
                    _rond(Icons.call_end, 'Raccrocher', _raccrocher, fond: _rouge),
                  ])))),
                ),
            ]),
          ),
          if (videoActive && _maCamera)
            Positioned(
              right: 16,
              top: MediaQuery.paddingOf(context).top + 120,
              width: 110,
              height: 160,
              child: ClipRRect(borderRadius: BorderRadius.circular(14), child: rtc.RTCVideoView(_rendLocal, mirror: true, objectFit: rtc.RTCVideoViewObjectFit.RTCVideoViewObjectFitCover)),
            ),
        ]),
      ),
    );
  }
}

/// Feuille « Inviter » : mes abonnés mutuels ; un appui fait sonner la personne.
class InviterFeuille extends StatefulWidget {
  const InviterFeuille({super.key, required this.session, required this.appelId, required this.dejaLa});
  final Session session;
  final String appelId;
  final Set<String> dejaLa;
  @override
  State<InviterFeuille> createState() => _InviterFeuilleState();
}

class _InviterFeuilleState extends State<InviterFeuille> {
  List<Map<String, dynamic>>? _liste;
  String? _erreur;
  String _q = '';
  final _envoyes = <String>{};

  @override
  void initState() {
    super.initState();
    widget.session.api.get('/api/rtc/mutuals').then((r) {
      if (mounted) setState(() => _liste = [for (final p in (r as List? ?? const [])) Map<String, dynamic>.from(p as Map)]);
    }).catchError((Object e) {
      if (mounted) setState(() => _erreur = e is ApiException ? e.message : 'Liste indisponible.');
    });
  }

  Future<void> _inviter(Map<String, dynamic> p) async {
    final id = '${p['id']}';
    setState(() => _envoyes.add(id));
    try {
      await widget.session.api.post('/api/rtc/calls/${widget.appelId}/invite', {'memberId': id});
    } catch (e) {
      if (!mounted) return;
      setState(() => _envoyes.remove(id));
      ScaffoldMessenger.maybeOf(context)?.showSnackBar(SnackBar(content: Text(e is ApiException ? e.message : 'Invitation impossible.')));
    }
  }

  @override
  Widget build(BuildContext context) {
    final q = _q.trim().toLowerCase();
    final liste = (_liste ?? const <Map<String, dynamic>>[]).where((p) => q.isEmpty || '${p['name']} ${p['username'] ?? ''}'.toLowerCase().contains(q)).toList();
    return SafeArea(
      child: SizedBox(
        height: MediaQuery.sizeOf(context).height * .62,
        child: Column(children: [
          const SizedBox(height: 8),
          Container(width: 36, height: 4, decoration: BoxDecoration(color: Colors.white30, borderRadius: BorderRadius.circular(2))),
          const Padding(
            padding: EdgeInsets.fromLTRB(16, 14, 16, 4),
            child: Align(alignment: Alignment.centerLeft, child: Text('Ajouter à l’appel', style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w600))),
          ),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 16),
            child: Align(alignment: Alignment.centerLeft, child: Text('Vos abonnés mutuels', style: TextStyle(color: Colors.white60, fontSize: 13))),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
            child: TextField(
              onChanged: (v) => setState(() => _q = v),
              style: const TextStyle(color: Colors.white),
              decoration: InputDecoration(
                hintText: 'Rechercher',
                hintStyle: const TextStyle(color: Colors.white54),
                prefixIcon: const Icon(Icons.search, color: Colors.white54),
                filled: true,
                fillColor: const Color(0x1AFFFFFF),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
                isDense: true,
              ),
            ),
          ),
          Expanded(
            child: _liste == null
                ? Center(child: _erreur != null ? Text(_erreur!, style: const TextStyle(color: Colors.white70)) : const CircularProgressIndicator(color: _vert))
                : liste.isEmpty
                    ? const Center(child: Padding(padding: EdgeInsets.all(24), child: Text('Aucun abonné mutuel à inviter.', textAlign: TextAlign.center, style: TextStyle(color: Colors.white70))))
                    : ListView.builder(
                        itemCount: liste.length,
                        itemBuilder: (_, i) {
                          final p = liste[i];
                          final id = '${p['id']}';
                          final present = widget.dejaLa.contains(id);
                          final envoye = _envoyes.contains(id);
                          return ListTile(
                            leading: Visage(session: widget.session, nom: '${p['name'] ?? ''}', avatar: p['avatar_url'] as String?, taille: 44),
                            title: Text('${p['name'] ?? ''}', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
                            subtitle: p['username'] != null ? Text('@${p['username']}', style: const TextStyle(color: Colors.white54)) : null,
                            trailing: FilledButton(
                              style: FilledButton.styleFrom(backgroundColor: _vert, foregroundColor: Colors.black, disabledBackgroundColor: const Color(0x33FFFFFF), disabledForegroundColor: Colors.white70),
                              onPressed: present || envoye ? null : () => _inviter(p),
                              child: Text(present ? 'Dans l’appel' : envoye ? 'Sonnerie…' : 'Inviter'),
                            ),
                          );
                        },
                      ),
          ),
        ]),
      ),
    );
  }
}
