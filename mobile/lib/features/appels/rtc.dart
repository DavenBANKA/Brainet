// Moteur WebRTC du mobile (appels et lives), même protocole que le site :
// une connexion par participant, signalisation par /api/rtc/signal et le flux
// temps réel (call:signal, live:signal). Celui qui arrive envoie les offres.
import 'dart:async';

import 'package:flutter_webrtc/flutter_webrtc.dart' as rtc;

import '../../core/api.dart';

class Maillage {
  Maillage(this.api, {this.appelId, this.liveId, this.ice = const [], this.emplacementVideo = false});
  final YannApi api;
  final String? appelId, liveId;
  /// Appels : chaque connexion garde une place pour la vidéo, pour pouvoir
  /// ouvrir sa caméra en plein appel vocal sans renégocier.
  final bool emplacementVideo;
  /// Ce que chaque participant envoie (caméra, écran), annoncé par « state ».
  final etats = <String, ({bool cam, bool ecran})>{};
  bool camLocale = false;
  /// Mon écran est partagé (les autres l'affichent en entier, sans miroir).
  bool ecranLocal = false;
  List<dynamic> ice;
  final pairs = <String, rtc.RTCPeerConnection>{};
  final distants = <String, rtc.MediaStream>{};
  rtc.MediaStream? local;
  void Function() onChange = () {};
  final _attente = <String, List<rtc.RTCIceCandidate>>{};
  final _reconnexions = <String, Timer>{};
  final _relances = <String>{};
  bool _ferme = false;

  Future<rtc.MediaStream> demarrerLocal({required bool video}) async {
    local = await rtc.navigator.mediaDevices.getUserMedia({
      'audio': {'echoCancellation': true, 'noiseSuppression': true, 'autoGainControl': true},
      'video': video ? {'facingMode': 'user', 'width': {'ideal': 1280}, 'height': {'ideal': 720}, 'frameRate': {'ideal': 24, 'max': 30}} : false,
    });
    camLocale = video;
    onChange();
    return local!;
  }

  Future<void> _envoyer(String a, Map<String, dynamic> data) async {
    try {
      await api.post('/api/rtc/signal', {if (appelId != null) 'callId': appelId, if (liveId != null) 'liveId': liveId, 'to': a, 'data': data});
    } catch (_) {}
  }

  void _annulerRelance(String id) {
    _reconnexions.remove(id)?.cancel();
  }

  void _planifierIceRestart(String id, rtc.RTCPeerConnection pc) {
    if (_ferme || _reconnexions.containsKey(id) || _relances.contains(id)) return;
    _reconnexions[id] = Timer(const Duration(milliseconds: 2500), () async {
      _reconnexions.remove(id);
      if (_ferme || pairs[id] != pc) return;
      _relances.add(id);
      try {
        final offre = await pc.createOffer({'iceRestart': true});
        await pc.setLocalDescription(offre);
        await _envoyer(id, {'type': 'offer', 'sdp': offre.sdp});
      } catch (_) {
        retirer(id);
      }
    });
  }

  Future<rtc.RTCPeerConnection> _pair(String id, {bool reception = false}) async {
    final existe = pairs[id];
    if (existe != null) return existe;
    final pc = await rtc.createPeerConnection({
      'iceServers': ice,
      'sdpSemantics': 'unified-plan',
      'iceCandidatePoolSize': 4,
      'bundlePolicy': 'max-bundle',
      'rtcpMuxPolicy': 'require',
    });
    pairs[id] = pc;
    final l = local;
    if (l != null) {
      for (final t in l.getTracks()) {
        await pc.addTrack(t, l);
      }
    } else if (reception) {
      for (final k in [rtc.RTCRtpMediaType.RTCRtpMediaTypeVideo, rtc.RTCRtpMediaType.RTCRtpMediaTypeAudio]) {
        await pc.addTransceiver(kind: k, init: rtc.RTCRtpTransceiverInit(direction: rtc.TransceiverDirection.RecvOnly));
      }
    }
    pc.onIceCandidate = (c) {
      if (c.candidate == null) return;
      _envoyer(id, {'type': 'candidate', 'candidate': {'candidate': c.candidate, 'sdpMid': c.sdpMid, 'sdpMLineIndex': c.sdpMLineIndex}});
    };
    pc.onTrack = (e) {
      if (e.streams.isNotEmpty) distants[id] = e.streams.first;
      onChange();
    };
    pc.onConnectionState = (s) {
      if (s == rtc.RTCPeerConnectionState.RTCPeerConnectionStateConnected) {
        _annulerRelance(id);
        _relances.remove(id);
      } else if (s == rtc.RTCPeerConnectionState.RTCPeerConnectionStateDisconnected) {
        _planifierIceRestart(id, pc);
      } else if (s == rtc.RTCPeerConnectionState.RTCPeerConnectionStateFailed) {
        if (!_relances.contains(id)) {
          _planifierIceRestart(id, pc);
        } else {
          retirer(id);
        }
      } else if (s == rtc.RTCPeerConnectionState.RTCPeerConnectionStateClosed) {
        retirer(id);
      }
      onChange();
    };
    return pc;
  }

  /// Arrivant : offre vers un participant déjà présent. `reset` repart d'une
  /// connexion neuve (invité qui monte sur un live, ou qui en redescend).
  Future<void> appeler(String id, {bool reset = false}) async {
    if (reset) retirer(id);
    final pc = await _pair(id);
    if (emplacementVideo && (local?.getVideoTracks().isEmpty ?? true)) {
      await pc.addTransceiver(kind: rtc.RTCRtpMediaType.RTCRtpMediaTypeVideo, init: rtc.RTCRtpTransceiverInit(direction: rtc.TransceiverDirection.SendRecv));
    }
    final offre = await pc.createOffer({});
    await pc.setLocalDescription(offre);
    await _envoyer(id, {'type': 'offer', 'sdp': offre.sdp, if (reset) 'reset': true});
  }

  Future<void> _annoncer([String? a]) async {
    final ids = a == null ? [...pairs.keys] : [a];
    for (final id in ids) {
      await _envoyer(id, {'type': 'state', 'cam': camLocale, 'screen': ecranLocal});
    }
  }

  /// Ce participant envoie-t-il une image ?
  bool aVideo(String id) {
    final e = etats[id];
    if (e != null) return e.cam || e.ecran;
    return distants[id]?.getVideoTracks().isNotEmpty ?? false;
  }

  /// Partage d'écran (piste de getDisplayMedia) ou retour à la caméra / à rien (null).
  Future<void> definirEcran(rtc.MediaStreamTrack? piste) async {
    ecranLocal = piste != null;
    await definirVideo(piste);
  }

  /// Ouvre (piste) ou ferme (null) sa caméra pendant l'appel, pour tout le monde.
  Future<void> definirVideo(rtc.MediaStreamTrack? piste) async {
    for (final pc in pairs.values) {
      for (final t in await pc.getTransceivers()) {
        if (t.receiver.track?.kind == 'video' || t.sender.track?.kind == 'video') {
          await t.sender.replaceTrack(piste);
          if (piste != null) await t.setDirection(rtc.TransceiverDirection.SendRecv);
        }
      }
    }
    final l = local;
    if (l != null) {
      for (final t in [...l.getVideoTracks()]) {
        await l.removeTrack(t);
        if (t != piste) await t.stop();
      }
      if (piste != null) await l.addTrack(piste);
    }
    camLocale = piste != null;
    await _annoncer();
    onChange();
  }

  Future<void> traiter(String de, Map<String, dynamic> s, {bool reception = false}) async {
    if (_ferme) return;
    if (s['type'] == 'offer' && s['reset'] == true) retirer(de);
    final pc = await _pair(de, reception: reception);
    switch (s['type']) {
      case 'state':
        etats[de] = (cam: s['cam'] == true, ecran: s['screen'] == true);
        onChange();
      case 'offer':
        await pc.setRemoteDescription(rtc.RTCSessionDescription('${s['sdp']}', 'offer'));
        if (emplacementVideo) {
          for (final t in await pc.getTransceivers()) {
            if (t.receiver.track?.kind == 'video') await t.setDirection(rtc.TransceiverDirection.SendRecv);
          }
        }
        final rep = await pc.createAnswer({});
        await pc.setLocalDescription(rep);
        await _envoyer(de, {'type': 'answer', 'sdp': rep.sdp});
        await _vider(de, pc);
        if (emplacementVideo) await _annoncer(de);
      case 'answer':
        await pc.setRemoteDescription(rtc.RTCSessionDescription('${s['sdp']}', 'answer'));
        await _vider(de, pc);
        if (emplacementVideo) await _annoncer(de);
      case 'candidate':
        final c = s['candidate'] as Map? ?? {};
        final cand = rtc.RTCIceCandidate('${c['candidate'] ?? ''}', c['sdpMid'] as String?, (c['sdpMLineIndex'] as num?)?.toInt());
        if (await pc.getRemoteDescription() != null) {
          await pc.addCandidate(cand).catchError((_) {});
        } else {
          (_attente[de] ??= []).add(cand);
        }
    }
  }

  Future<void> _vider(String de, rtc.RTCPeerConnection pc) async {
    for (final c in _attente.remove(de) ?? const <rtc.RTCIceCandidate>[]) {
      await pc.addCandidate(c).catchError((_) {});
    }
  }

  void retirer(String id) {
    _annulerRelance(id);
    _relances.remove(id);
    pairs.remove(id)?.close();
    distants.remove(id);
    etats.remove(id);
    _attente.remove(id);
    onChange();
  }

  void micro(bool actif) {
    for (final t in local?.getAudioTracks() ?? const <rtc.MediaStreamTrack>[]) {
      t.enabled = actif;
    }
  }

  void camera(bool actif) {
    for (final t in local?.getVideoTracks() ?? const <rtc.MediaStreamTrack>[]) {
      t.enabled = actif;
    }
  }

  Future<void> retournerCamera() async {
    final t = local?.getVideoTracks();
    if (t != null && t.isNotEmpty) await rtc.Helper.switchCamera(t.first);
  }

  Future<void> hautParleur(bool actif) async {
    try {
      await rtc.Helper.setSpeakerphoneOn(actif);
    } catch (_) {}
  }

  Future<void> fermer() async {
    _ferme = true;
    for (final id in [...pairs.keys]) {
      retirer(id);
    }
    for (final t in local?.getTracks() ?? const <rtc.MediaStreamTrack>[]) {
      await t.stop();
    }
    await local?.dispose();
    local = null;
  }
}
